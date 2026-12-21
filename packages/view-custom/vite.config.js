import fs from 'node:fs'
import path from 'node:path'
import { env } from 'node:process'
import { fileURLToPath } from 'node:url'

import { svelte } from '@sveltejs/vite-plugin-svelte'
import pxtorem from 'postcss-pxtorem'
import { defaultClientConditions, defineConfig } from 'vite'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'

import { createHtmlPlugin } from '../view-main/build-config/html.plugin.js'
import svelteConfig, { lessConfig } from './svelte.config.js'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const isProd = env.NODE_ENV == 'production'
const rootPath = path.join(dirname, '../../')
const projectPath = path.join(rootPath, 'packages/view-custom')
const viewMainPath = path.join(rootPath, 'packages/view-main')
const viewCustomSrc = path.join(projectPath, 'src')
const viewMainSrc = path.join(viewMainPath, 'src')

const RESOLVE_EXTS = ['', '.ts', '.mts', '.js', '.mjs', '.svelte', '.less', '.css', '.json']

const resolveFileWithExt = (basePath) => {
  for (const ext of RESOLVE_EXTS) {
    const candidate = basePath + ext
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
  }
  for (const ext of ['.ts', '.js', '.svelte']) {
    const indexCandidate = path.join(basePath, `index${ext}`)
    if (fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()) return indexCandidate
  }
  return null
}

/**
 * Override-first resolver for BOTH `@/` and relative imports inside `packages/view-main/src/`:
 * 1. For `@/<rel>`: check `packages/view-custom/src/<rel>` first, fallback to `packages/view-main/src/<rel>`.
 * 2. For relative (`./` or `../`) imports from `packages/view-main/src/...`: if the resolved target
 *    inside `packages/view-main/src/<rel>` has a matching override at `packages/view-custom/src/<rel>`,
 *    redirect to `view-custom` automatically!
 * Preserves Vite query suffixes such as `?worker`, `?raw`, `?url`.
 */
const createOverrideAliasPlugin = () => ({
  name: 'view-custom:override-alias',
  enforce: 'pre',
  resolveId(source, importer) {
    const qIdx = source.indexOf('?')
    const cleanSource = qIdx >= 0 ? source.slice(0, qIdx) : source
    const query = qIdx >= 0 ? source.slice(qIdx) : ''

    if (cleanSource.startsWith('@/')) {
      const relPath = cleanSource.slice(2)
      const customMatch = resolveFileWithExt(path.join(viewCustomSrc, relPath))
      if (customMatch) return customMatch + query

      const mainMatch = resolveFileWithExt(path.join(viewMainSrc, relPath))
      if (mainMatch) return mainMatch + query
      return null
    }

    if ((cleanSource.startsWith('./') || cleanSource.startsWith('../')) && importer) {
      const cleanImporter = importer.split('?')[0]
      if (cleanImporter.startsWith(viewMainSrc + path.sep)) {
        const resolvedInMain = path.resolve(path.dirname(cleanImporter), cleanSource)
        if (resolvedInMain.startsWith(viewMainSrc + path.sep)) {
          const relFromMain = path.relative(viewMainSrc, resolvedInMain)
          const customMatch = resolveFileWithExt(path.join(viewCustomSrc, relFromMain))
          if (customMatch) return customMatch + query
        }
      }
    }

    return null
  },
})

const dirs = {
  desktop: {
    publicDir: path.join(rootPath, 'packages/desktop/dist/electron'),
    outDir: path.join(rootPath, 'packages/desktop/dist/view-custom'),
  },
  web: {
    publicDir: path.join(rootPath, 'packages/web-server/server/public'),
    outDir: path.join(rootPath, 'build/public'),
  },
}

export const buildConfig = (target, port = 9210, ipcScript) => {
  const dir = dirs[target]

  /**
   * @type {import('vite').UserConfig}
   */
  const config = {
    mode: target,
    root: projectPath,
    base: './',
    publicDir: isProd ? false : dir.publicDir,
    logLevel: 'warn',
    resolve: {
      alias: {
        '@custom': viewCustomSrc,
        sortablejs: path.join(projectPath, 'node_modules/sortablejs/modular/sortable.core.esm.js'),
      },
      conditions: [...defaultClientConditions],
    },
    plugins: [
      createOverrideAliasPlugin(),
      svelte(svelteConfig),
      createSvgIconsPlugin({
        iconDirs: [path.join(viewMainPath, 'src/assets/svgs')],
      }),
      createHtmlPlugin({
        minify: true,
        scriptCSPHash: true,
        inject: {
          data: {
            envScript: fs
              .readFileSync(path.join(viewMainPath, 'build-config', target == 'web' ? 'web.js' : 'desktop.js'))
              .toString(),
          },
          tags: [
            {
              tag: 'meta',
              attrs: {
                charset: 'UTF-8',
              },
            },
            {
              tag: 'meta',
              attrs: {
                name: 'viewport',
                content: 'width=device-width,initial-scale=1.0',
              },
            },
            target == 'web' &&
              isProd && {
                tag: 'meta',
                attrs: {
                  'http-equiv': 'Content-Security-Policy',
                  content: "script-src 'self'",
                },
                injectTo: 'head-prepend',
              },
            ipcScript && {
              tag: 'script',
              attrs: {
                type: 'module',
                src: ipcScript,
              },
              injectTo: 'head-prepend',
            },
          ],
        },
      }),
    ],
    build: {
      target: 'esnext',
      outDir: dir.outDir,
      modulePreload: target == 'web',
      emptyOutDir: false,
      reportCompressedSize: false,
      cssMinify: 'esbuild',
      assetsDir: './',
      sourcemap: isProd,
      minify: isProd,
      watch: isProd
        ? null
        : {
            buildDelay: 500,
          },
      rolldownOptions: {
        output: {
          entryFileNames: '[name][hash].js',
        },
        logLevel: 'warn',
      },
      commonjsOptions: {
        include: [/vendors/, /node_modules/],
      },
    },
    css: {
      preprocessorOptions: {
        less: {
          ...lessConfig,
          javascriptEnabled: true,
        },
      },
      postcss: {
        plugins: [
          pxtorem({
            rootValue: 16,
            unitPrecision: 5,
            propList: [
              'font',
              'font-size',
              'letter-spacing',
              'padding',
              'margin',
              'padding-*',
              'margin-*',
              'height',
              'width',
              '*-height',
              '*-width',
              'flex',
              '::-webkit-scrollbar',
              'top',
              'left',
              'bottom',
              'right',
              'border-radius',
              'border',
              'border-*',
              'grid-template-columns',
              'gap',
            ],
            selectorBlackList: ['html', 'ignore-to-rem'],
            replace: true,
            mediaQuery: false,
            minPixelValue: 0,
            exclude: /node_modules/i,
          }),
        ],
      },
    },
    optimizeDeps: {
      include: [],
    },
    server: {
      port,
      fs: {
        allow: [rootPath],
      },
    },
    worker: {
      format: 'iife',
      rolldownOptions: {
        output: {
          entryFileNames: '[name][hash].js',
          format: 'iife',
        },
        logLevel: 'warn',
      },
    },
  }

  return config
}

export default defineConfig(({ mode }) => {
  return buildConfig(mode)
})
