import { mount } from 'svelte'

import App from '@custom/App.svelte'

import 'virtual:svg-icons-register'

import '@/app.less'
import '@custom/styles/tokens.css'
import '@custom/styles/secondary-pages.css'
import { initNotify } from '@/components/apis/notify'
import { initTooltips } from '@/components/apis/tooltips/global'
import { connectIPC, registerModules } from '@/modules'
import { initIpcDesktopLyric } from '@/shared/ipcLyric/init'
import { initWorkers } from '@/worker'

void initWorkers()

mount(App, {
  target: document.getElementById('root')!,
})
initNotify()

registerModules()
initIpcDesktopLyric()
connectIPC()
initTooltips()
