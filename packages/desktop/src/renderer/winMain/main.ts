import fs from 'node:fs'
import path from 'node:path'

import { DEV_SERVER_PORTS } from '@any-listen/common/constants'
import { getPlatform, getOSVersion } from '@any-listen/nodejs/index'
import { BrowserWindow, Notification, app, dialog, session } from 'electron'

import { appState } from '@/app'
import { collectMusic, uncollectMusic } from '@/modules/player'
import { themeState } from '@/modules/theme'
import { encodePath } from '@/shared/electron'
import { openDevTools as handleOpenDevTools, throttle } from '@/shared/utils'

import { winMainEvent } from './event'
import { rendererIPC } from './rendererEvent'
import { winMainState } from './state'
import { createTaskBarButtons, getWindowSizeInfo } from './utils'

let browserWindow: Electron.BrowserWindow | null = null

interface CustomWindowBounds {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized?: boolean
}

const isCustomUI = () => (process.env.UI_TARGET || __UI_TARGET__) === 'custom'

const getCustomBoundsFile = () => path.join(app.getPath('userData'), 'custom-window-bounds.json')

const loadCustomWindowBounds = (): CustomWindowBounds => {
  try {
    const raw = fs.readFileSync(getCustomBoundsFile(), 'utf-8')
    const parsed = JSON.parse(raw) as Partial<CustomWindowBounds>
    if (typeof parsed.width === 'number' && typeof parsed.height === 'number') {
      return {
        x: typeof parsed.x === 'number' ? parsed.x : undefined,
        y: typeof parsed.y === 'number' ? parsed.y : undefined,
        width: Math.max(960, parsed.width),
        height: Math.max(640, parsed.height),
        isMaximized: Boolean(parsed.isMaximized),
      }
    }
  } catch {
    // ignore missing or malformed bounds file
  }
  return { width: 1280, height: 820 }
}

let saveBoundsTimer: ReturnType<typeof setTimeout> | null = null
const saveCustomWindowBounds = (immediate = false) => {
  if (!browserWindow || !isCustomUI() || winMainState.isFullScreen) return
  const write = () => {
    if (!browserWindow || browserWindow.isDestroyed()) return
    try {
      const isMaximized = browserWindow.isMaximized()
      const bounds = isMaximized ? browserWindow.getNormalBounds() : browserWindow.getBounds()
      const payload: CustomWindowBounds = {
        x: bounds.x,
        y: bounds.y,
        width: Math.max(960, bounds.width),
        height: Math.max(640, bounds.height),
        isMaximized,
      }
      fs.writeFileSync(getCustomBoundsFile(), JSON.stringify(payload, null, 2), 'utf-8')
    } catch {
      // ignore write errors
    }
  }
  if (saveBoundsTimer) clearTimeout(saveBoundsTimer)
  if (immediate) write()
  else saveBoundsTimer = setTimeout(write, 300)
}

const winEvent = () => {
  if (!browserWindow) return

  browserWindow.on('close', (event) => {
    if (appState.isSkipTrayQuit || !appState.appSetting['tray.enable']) {
      browserWindow!.setProgressBar(-1)
      winMainEvent.close()
      return
    }

    event.preventDefault()
    browserWindow!.hide()
  })

  browserWindow.on('closed', () => {
    browserWindow = null
  })

  // browserWindow.on('restore', () => {
  //   browserWindow.webContents.send('restore')
  // })
  browserWindow.on('focus', () => {
    winMainEvent.focus()
  })

  browserWindow.on('blur', () => {
    winMainEvent.blur()
  })

  browserWindow.on('enter-full-screen', () => {
    winMainState.isFullScreen = true
    winMainEvent.fullscreen(true)
  })
  browserWindow.on('leave-full-screen', () => {
    winMainState.isFullScreen = false
    winMainEvent.fullscreen(false)

    // 官方模式在 macOS 退出全屏后重新锁定缩放；定制模式保持可自由缩放
    if (import.meta.env.VITE_IS_MAC && !isCustomUI()) {
      if (browserWindow?.resizable) {
        browserWindow.setResizable(false)
      }
    }
  })

  if (isCustomUI()) {
    browserWindow.on('resize', () => saveCustomWindowBounds(false))
    browserWindow.on('move', () => saveCustomWindowBounds(false))
    browserWindow.on('close', () => saveCustomWindowBounds(true))
  }

  let showed = false
  const handlerReadyToShow = () => {
    if (import.meta.env.VITE_IS_LINUX) {
      if (showed) return
      showed = true
    }
    showWindow()
    setThumbarButtons()
    winMainEvent.ready_to_show()
  }

  // The `ready-to-show` event doesn't always fire on wayland.
  // Use the `did-finish-load` event on the web contents instead as that is similar enough
  // https://github.com/electron/electron/issues/48859
  // https://github.com/FreeTubeApp/FreeTube/pull/8294
  if (import.meta.env.VITE_IS_LINUX) {
    if (appState['electronParams.ozonePlatform'] == 'wayland') {
      browserWindow.webContents.once('did-finish-load', handlerReadyToShow)
    } else browserWindow.once('ready-to-show', handlerReadyToShow)
  } else {
    browserWindow.once('ready-to-show', handlerReadyToShow)
  }

  browserWindow.on('show', () => {
    winMainEvent.show()

    // 修复隐藏窗口后再显示时任务栏按钮丢失的问题
    setThumbarButtons()
  })
  browserWindow.on('hide', () => {
    winMainEvent.hide()
  })
}

export const createWindow = () => {
  closeWindow()
  const customMode = isCustomUI()
  const savedBounds = customMode ? loadCustomWindowBounds() : null
  const windowSizeInfo = getWindowSizeInfo(appState.appSetting['common.windowSizeId'])

  const theme = themeState
  const ses = session.fromPartition('persist:view-main')
  if (appState.proxy.host) {
    void ses.setProxy({
      proxyRules: `http://${appState.proxy.host}:${appState.proxy.port}`,
    })
  }

  // webPreferences.preload 是文件系统路径，不能做 URL 编码（file:// 的 winURL 才需要）
  const preloadUrl = path.join(__dirname, './view-main.preload.js')

  /**
   * Initial window options
   */
  const options: Electron.BrowserWindowConstructorOptions = {
    height: savedBounds ? savedBounds.height : windowSizeInfo.height,
    useContentSize: true,
    width: savedBounds ? savedBounds.width : windowSizeInfo.width,
    ...(savedBounds?.x !== undefined && savedBounds?.y !== undefined ? { x: savedBounds.x, y: savedBounds.y } : {}),
    ...(customMode ? { minWidth: 960, minHeight: 640 } : {}),
    frame: false,
    transparent: !appState.envParams.cmdParams.dt,
    hasShadow: appState.envParams.cmdParams.dt,
    roundedCorners: appState.envParams.cmdParams.dt,
    resizable: customMode,
    maximizable: customMode,
    fullscreenable: true,
    show: false,
    webPreferences: {
      preload: preloadUrl,
      session: ses,
      nodeIntegrationInWorker: true,
      contextIsolation: false,
      webSecurity: false,
      nodeIntegration: false,
      sandbox: false,
      enableWebSQL: false,
      webgl: false,
      spellcheck: false, // 禁用拼写检查器
    },
  }
  if (import.meta.env.VITE_IS_MAC) {
    options.frame = true
    if (customMode) {
      const winMode = process.env.CUSTOM_WIN_MODE || 'vibrancy-opaque'
      if (winMode === 'legacy') {
        options.titleBarStyle = 'hidden'
        options.trafficLightPosition = { x: 12, y: 8 }
      } else if (winMode === 'vibrancy-transparent') {
        options.titleBarStyle = 'hiddenInset'
        options.trafficLightPosition = { x: 16, y: 18 }
        options.transparent = true
        options.hasShadow = true
        options.roundedCorners = true
        options.vibrancy = 'sidebar'
        options.visualEffectState = 'followWindow'
      } else {
        // 默认组合（vibrancy-opaque）：transparent: false + 透明底色 + sidebar 真毛玻璃
        options.titleBarStyle = 'hiddenInset'
        options.trafficLightPosition = { x: 16, y: 18 }
        options.transparent = false
        options.backgroundColor = '#00000000'
        options.hasShadow = true
        options.roundedCorners = true
        options.vibrancy = 'sidebar'
        options.visualEffectState = 'followWindow'
      }
    } else {
      options.titleBarStyle = 'hidden'
      options.trafficLightPosition = { x: 12, y: 8 }
    }
  }
  if (appState.envParams.cmdParams.dt && !customMode) options.backgroundColor = theme.colors['--color-primary-light-1000']
  if (appState.appSetting['common.startInFullscreen']) {
    options.fullscreen = true
    winMainState.isFullScreen = true
    if (import.meta.env.VITE_IS_LINUX) options.resizable = true
  } else {
    // 窗口重建时上一个窗口可能是在全屏状态下关闭的，新窗口按创建参数复位状态，
    // 否则全屏切换的方向会反
    winMainState.isFullScreen = false
  }
  browserWindow = new BrowserWindow(options)
  if (customMode && savedBounds?.isMaximized) {
    browserWindow.once('ready-to-show', () => browserWindow?.maximize())
  }

  const viewName = customMode ? 'view-custom' : 'view-main'
  const winURL = import.meta.env.DEV
    ? `http://localhost:${DEV_SERVER_PORTS[viewName]}`
    : `file://${path.join(encodePath(__dirname), `../${viewName}/index.html`)}`
  if (import.meta.env.DEV) {
    void browserWindow.loadURL(
      `${winURL}?os=${getPlatform()}&osver=${encodeURIComponent(getOSVersion())}&dt=${appState.envParams.cmdParams.dt}`
    )
  } else {
    void browserWindow.loadURL(
      `${winURL}?os=${getPlatform()}&osver=${encodeURIComponent(getOSVersion())}&dt=${appState.envParams.cmdParams.dt}&t=${encodeURIComponent(JSON.stringify(theme.colors))}`
    )
  }

  winEvent()

  if (appState.envParams.cmdParams.odt) handleOpenDevTools(browserWindow.webContents)

  // browserWindow.webContents.openDevTools()
}

export const isExistWindow = (): boolean => !!browserWindow
export const isShowWindow = (): boolean => {
  if (!browserWindow) return false
  return import.meta.env.VITE_IS_WINDOWS ? browserWindow.isVisible() : browserWindow.isVisible() && browserWindow.isFocused()
}

export const closeWindow = () => {
  if (!browserWindow) return
  browserWindow.close()
}

export const setProxy = (host: string, port: string) => {
  if (!browserWindow) return
  if (host) {
    void browserWindow.webContents.session.setProxy({
      proxyRules: `http://${host}:${port}`,
    })
  } else {
    void browserWindow.webContents.session.setProxy({
      proxyRules: '',
    })
  }
}

export const showSelectDialog = async (options: Electron.OpenDialogOptions) => {
  if (!browserWindow) throw new Error('main window is undefined')
  return dialog.showOpenDialog(browserWindow, options)
}
export const showDialog = ({ type, message, detail }: Electron.MessageBoxSyncOptions) => {
  if (!browserWindow) return
  dialog.showMessageBoxSync(browserWindow, {
    type,
    message,
    detail,
  })
}
export const minimize = () => {
  if (!browserWindow) return
  browserWindow.minimize()
}
export const maximize = () => {
  if (!browserWindow) return
  browserWindow.maximize()
}
export const unmaximize = () => {
  if (!browserWindow) return
  browserWindow.unmaximize()
}
export const toggleHide = () => {
  if (!browserWindow) return
  if (appState.appSetting['tray.enable']) {
    browserWindow.isVisible() ? browserWindow.hide() : showWindow()
  } else {
    browserWindow.isMinimized() ? showWindow() : browserWindow.minimize()
  }
}
export const toggleMinimize = () => {
  if (!browserWindow) return
  if (browserWindow.isVisible()) {
    if (browserWindow.isMinimized()) browserWindow.restore()
    else browserWindow.minimize()
  } else browserWindow.show()
}
export const showWindow = () => {
  if (!browserWindow) return
  if (browserWindow.isVisible()) {
    if (browserWindow.isMinimized()) browserWindow.restore()
    else browserWindow.focus()
  } else browserWindow.show()
}
export const hideWindow = () => {
  if (!browserWindow) return
  if (appState.appSetting['tray.enable']) {
    browserWindow.hide()
  } else {
    browserWindow.minimize()
  }
}
export const setWindowBounds = (options: Partial<Electron.Rectangle>) => {
  if (!browserWindow) return
  browserWindow.setBounds(options)
}
export const setProgressBar = (progress: number, options?: Electron.ProgressBarOptions) => {
  if (!browserWindow) return
  browserWindow.setProgressBar(progress, options)
}
export const setIgnoreMouseEvents = (ignore: boolean, options?: Electron.IgnoreMouseEventsOptions) => {
  if (!browserWindow) return
  browserWindow.setIgnoreMouseEvents(ignore, options)
}
export const toggleDevTools = () => {
  if (!browserWindow) return
  if (browserWindow.webContents.isDevToolsOpened()) {
    browserWindow.webContents.closeDevTools()
  } else {
    handleOpenDevTools(browserWindow.webContents)
  }
}

export const setFullScreen = (isFullscreen: boolean): boolean => {
  if (!browserWindow) return false
  // https://github.com/any-listen/any-listen/issues/190
  // in electron ^41.2.0, windows -dt mode need to set resizable to true before setting full screen
  if (appState.envParams.cmdParams.dt || import.meta.env.VITE_IS_LINUX) {
    // linux 需要先设置为可调整窗口大小才能全屏
    if (isFullscreen) {
      browserWindow.setResizable(isFullscreen)
      browserWindow.setFullScreen(isFullscreen)
    } else {
      browserWindow.setFullScreen(isFullscreen)
      // windows/linux need to set resizable to true after exiting full screen
      if (!import.meta.env.VITE_IS_MAC) browserWindow.setResizable(isFullscreen)
    }
  } else {
    browserWindow.setFullScreen(isFullscreen)
  }
  winMainState.isFullScreen = isFullscreen
  return isFullscreen
}

const taskBarButtonFlags: AnyListen.TaskBarButtonFlags = {
  empty: true,
  collect: false,
  play: false,
  next: true,
  prev: true,
}
export const setThumbarButtons = throttle(
  ({ empty, collect, play, next, prev }: AnyListen.TaskBarButtonFlags = taskBarButtonFlags) => {
    if (!import.meta.env.VITE_IS_WINDOWS) return
    if (!browserWindow) return
    taskBarButtonFlags.empty = empty
    taskBarButtonFlags.collect = collect
    taskBarButtonFlags.play = play
    taskBarButtonFlags.next = next
    taskBarButtonFlags.prev = prev
    browserWindow.setThumbarButtons(
      createTaskBarButtons(taskBarButtonFlags, (action) => {
        switch (action) {
          case 'collect':
            void collectMusic()
            break
          case 'unCollect':
            void uncollectMusic()
            break
          default:
            void rendererIPC.playerAction({ action })
            break
        }
      })
    )
  },
  50
)

export const setThumbnailClip = (region: Electron.Rectangle) => {
  if (!browserWindow) return
  browserWindow.setThumbnailClip(region)
}

export const clearCache = async () => {
  if (!browserWindow) throw new Error('main window is undefined')
  await browserWindow.webContents.session.clearCache()
}

export const getCacheSize = async () => {
  if (!browserWindow) throw new Error('main window is undefined')
  return browserWindow.webContents.session.getCacheSize()
}

export const getWebContents = () => {
  // if (!browserWindow) throw new Error('main window is undefined')
  return browserWindow?.webContents
}

/** 展示通知窗口 */
export const showNotification = async (title: string, message: string) => {
  if (!Notification.isSupported()) throw new Error('Notification is not supported')
  const notify = new Notification({
    title,
    body: message,
    icon: '',
  })
  notify.show()
}

/** 显示消息弹窗 */
export const showMessageBox = async (options: { type: Electron.MessageBoxOptions['type']; title: string; message: string }) => {
  if (!browserWindow) throw new Error('main window is undefined')
  return dialog.showMessageBox(browserWindow, options)
}

/** 显示错误消息弹窗 */
export const showErrorBox = (title: string, message: string) => {
  dialog.showErrorBox(title, message)
}

/** 显示打开弹窗 */
export const showOpenDialog = async (options: {
  title: Electron.OpenDialogOptions['title']
  defaultPath?: Electron.OpenDialogOptions['defaultPath']
  buttonLabel?: Electron.OpenDialogOptions['buttonLabel']
  filters?: Electron.OpenDialogOptions['filters']
  properties?: Electron.OpenDialogOptions['properties']
}) => {
  if (!browserWindow) throw new Error('main window is undefined')
  return dialog.showOpenDialog(browserWindow, options)
}

/** 显示保存弹窗 */
export const showSaveDialog = async ({
  selectFolder,
  ...options
}: {
  title: Electron.SaveDialogOptions['title']
  defaultPath?: Electron.SaveDialogOptions['defaultPath']
  buttonLabel?: Electron.SaveDialogOptions['buttonLabel']
  filters?: Electron.SaveDialogOptions['filters']
  properties?: Electron.SaveDialogOptions['properties']
  selectFolder?: boolean
}): Promise<Electron.SaveDialogReturnValue> => {
  if (!browserWindow) throw new Error('main window is undefined')
  if (selectFolder) {
    const openDialogResult = await dialog.showOpenDialog(browserWindow, {
      title: options.title,
      defaultPath: options.defaultPath,
      buttonLabel: options.buttonLabel,
      filters: options.filters,
      properties: ['openDirectory', 'createDirectory'],
    })
    if (openDialogResult.canceled) return { canceled: true, filePath: '' }
    return { canceled: false, filePath: openDialogResult.filePaths[0] }
  }
  return dialog.showSaveDialog(browserWindow, options)
}
