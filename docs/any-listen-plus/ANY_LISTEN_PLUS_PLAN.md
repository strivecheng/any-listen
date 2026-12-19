# Any-Listen Plus（macOS 原生风 UI 重构）需求与落地技术方案

> 基于开源项目 [any-listen/any-listen](https://github.com/any-listen/any-listen) 的二次开发规划文档。  
> 文档目标：明确需求边界、真实架构约束、上游同步机制、macOS 风格界面设计及分阶段落地路线。  
> 文档状态：**定稿（v3.3，Phase 0 原型初步定稿，可开工 Phase 1）**  
> 修订记录：
> - 2026-12-19（v1 → 首轮修订）：首轮审核记录（Cursor），对照上游源码修正渲染进程职责、构建接入点、歌词窗与窗口现状，见 [ANY_LISTEN_PLUS_PLAN_REVIEW.md](./ANY_LISTEN_PLUS_PLAN_REVIEW.md)。
> - 2026-12-19（首轮修订 → v2）：二轮复审记录（Gemini），补充 Vite alias 业务层直连防漂移、解绑 `windowSizeList`、`vibrancy` 实机参数、Tailwind Preflight 隔离与 Phase 3 提前试用策略，见 [ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md)。
> - 2026-12-19（v2 → v3）：三轮复审记录（Cursor），补齐 `@` 解析与覆写规则、过渡期旧页面保留、窗口参数实机验收、退出全屏后保持可缩放、Phase 3 试用数据迁移，见 [ANY_LISTEN_PLUS_PLAN_REVIEW_V3.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_V3.md)。
> - 2026-12-19（v3 → v3.1 收口）：吸纳 ChatGPT 复审意见，补齐路径映射的回退条件、Phase 2 完整构建验收项，并收紧 Phase 3 并存试用的验收门槛与旧页回退检查。
> - 2026-12-19（v3.1 → v3.2 终审）：Phase 2 改为先验证路径映射再删除副本；补齐 `tsconfig` / `svelte.config` 跨包继承，见 [ANY_LISTEN_PLUS_PLAN_REVIEW_FINAL.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_FINAL.md)。
> - 2026-12-19（v3.2 → v3.3 补录）：Phase 0 视觉原型初步定稿（[prototype/index.html](./prototype/index.html)），将新增的「为你推荐」与「听歌统计」模块补录进 4.3/4.4 节及 Phase 3/4 执行清单。
> 对照基线：上游 `dev` 分支，desktop `0.11.0-beta.1`。

---

## 一、需求理解与项目目标

### 1.1 背景与核心痛点
当前已在 macOS 上使用 Any-Listen 桌面版，底层听歌、本地曲库、WebDAV 及插件扩展能力均可正常使用，但存在两类核心体验问题：
1. **视觉与交互不符合 macOS 审美习惯**：整体布局偏工具化、配色与图标精致度不足、点击反馈与微动效生硬，缺乏 macOS 原生应用（如 Apple Music 等）的通透质感。
2. **部分操作流不顺手**：个别交互细节不符合个人使用习惯，希望能够在实际听歌过程中“遇到一个改一个”，支持长期渐进式打磨。

### 1.2 项目目标与约束
- **第一阶段目标**：在保住现有听歌、曲库、扩展能力的前提下，完成工程搭桥，并重构 **整体窗口外壳 + 首页 + 核心曲库列表**，达到流畅、高性能、符合 macOS Human Interface Guidelines（HIG）的可用状态。
- **渐进试用与日常替换节奏**：Phase 3 完成新外壳、首页、曲库列表与 `⌘K`，且**通过 Phase 3 全部验收门槛（含旧页面挂载与操作验证、试用数据迁移及官方 UI 回退验证）**后，再以**独立 `appId` 并存试用版**进入日常“边用边改”；待 Phase 4 次要页面视觉与交互对齐后，再于 Phase 5 正式替换当前 Mac 客户端。
- **持续同步上游**：官方 `view-main` 保持不动；业务层避免长期物理复制分叉，通过路径映射直连上游渲染进程代码；定制改动集中在 `view-custom` UI 层与少量接入热文件。
- **开发者友好**：面向 Android 开发者，前端技术栈选择以**高性能、低心智负担、强类型约束、易维护**为首要原则。沿用上游已在使用的 Svelte 5 + TypeScript + Vite。
- **开源协议合规**：原项目采用 **AGPL v3.0 + 非商用附加条款**（未经原作者书面许可严格禁止商业用途）。本项目定位为个人自用；如未来公开发布，须遵守 AGPL v3.0 开源义务且不得用于商业用途。

### 1.3 落地原则
1. **先保住能听歌，再换皮。** Phase 1 先从 `view-main` 复制起步跑通播放、IPC 与歌词窗；Phase 2 切换为路径映射直连 `view-main`，防止上游更新漂移。
2. **官方 UI 留作对照。** `packages/view-main` 与 `packages/view-lyric` 保持与上游一致，出问题时可切回官方界面排查。
3. **页面不直接散落底层调用。** 播放、曲库、设置、扩展、歌词窗口通信统一经现有 modules / IPC 层，再由 `bridge/` 给新页面使用。
4. **过渡期旧皮必须可运行。** 未换肤完成前，设置、扩展、在线资源、搜索、播放详情继续走官方页面与组件。

---

## 二、真实架构与上游同步机制

### 2.1 上游实际分层
Any-Listen 是 **pnpm workspace** Monorepo。开发分支是 `dev`。当前桌面端分层如下：

| 层级 | 位置 | 职责 |
| :--- | :--- | :--- |
| 主进程 / 服务 | `packages/desktop`、`packages/shared/app` | 窗口、SQLite、WebDAV、扩展沙箱、托盘、自动更新 |
| 预加载 IPC | `packages/desktop/src/renderer/winMain/preload` | 向渲染进程注入 `window.__anylisten_ipc_init__` |
| 渲染进程业务 | `packages/view-main/src/modules`、`shared/ipc`、`plugins/player` | 曲库状态、播放控制、歌词、设置、扩展、快捷键；**音频在渲染进程播放** |
| 渲染进程 UI | `packages/view-main/src/components`、`views` | 侧栏、列表、播放条、设置页等 |
| 桌面歌词窗 | `packages/view-lyric` | 独立歌词窗口，由主窗口 `ipcLyric` 驱动 |
| 通用 Web 工具 | `packages/shared/web` | 事件、取色、哈希、歌词字体播放等通用工具 |

`message2call` 是 IPC 通信库。渲染进程启动后必须加载现有 preload，并完成 `__anylisten_ipc_init__` 握手，随后才能读曲库、控制播放。

播放链路在 `packages/view-main/src/plugins/player`：`HTMLAudioElement` + `AudioContext`，并包含均衡器、混响、变调等音效。新 UI 必须复用这套播放器。

`view-main` 内部统一使用 `@` 指向 `packages/view-main/src`。例如播放器引用 `@/modules/app/store/state`，modules 注册引用 `@/plugins/i18n`、`@/shared/ipc/ipc`。定制包如果另设一套 `@`，这些内部引用会解析失败。

### 2.2 核心架构：先复制跑通，再路径映射直连
为了同时解决 **“快速跑通可用”** 与 **“上游渲染进程修复能够自动同步”**，采用两步走：
- **Phase 1（跑通期）**：将 `view-main` 完整复制为 `view-custom`，验证窗口启动、IPC 握手、出声与歌词窗。
- **Phase 2（解耦期）**：删除 `view-custom` 中未改动的业务与旧 UI 副本，改为从 `view-main` 直连读取。此后合并 `upstream/dev` 时，上游对播放器、曲库、IPC 和旧页面的修复会自动生效。

| 仓库模块 | 改动策略 | 说明 |
| :--- | :--- | :--- |
| `packages/view-main` | **零改动** | 保留官方原版 UI 及渲染进程代码，作为对照与直连源 |
| `packages/view-lyric` | **零改动** | 继续复用官方桌面歌词窗；`view-custom` 必须接通现有 `ipcLyric` |
| `packages/web-server` | **零改动** | 本项目只做桌面端 |
| `packages/shared/app` 等业务包 | **尽量零改动** | 数据库、扩展、主题资源继续复用 |
| `packages/shared/scripts` | **必要接入改动** | `runner-desktop.ts`、`pack-desktop.ts` 目前写死构建 `view-main` / `view-lyric`，需增加 `view-custom` |
| `packages/shared/common` | **必要接入改动** | `DEV_SERVER_PORTS` 目前只有 `view-main: 9200`、`view-lyric: 9300`，需给 `view-custom` 分配端口 |
| `packages/desktop` | **接入 + 窗口改动** | 按开关加载 `view-custom`；调整 macOS 标题栏、毛玻璃、可调整大小与尺寸记忆；禁用官方自动更新；打包时改应用身份 |
| `packages/view-custom` | **核心开发区** | 承载新布局、新页面、样式与 `bridge/`；未覆写文件从 `view-main` 直连 |

`packages/view-custom` 会被现有 `pnpm-workspace.yaml` 的 `packages/*` 自动纳入 workspace。`view-custom/package.json` 需继承 `view-main` 的运行时依赖，至少包括 `@any-listen/common`、`@any-listen/i18n`、`@any-listen/web`、`message2call`、`sortablejs`，以及旧页面仍在使用的 markdown / 图标相关依赖。

### 2.3 路径映射、`@` 解析与单文件覆写
Phase 2 采用下面这条固定规则，避免只 alias 四个目录导致内部 `@/` 解析失败。

**解析规则**
1. `view-custom` 的 `@` **继续指向** `packages/view-main/src`。这样 `view-main` 内部的 `@/modules`、`@/plugins`、`@/shared`、`@/components`、`@/views` 都能按原路径解析。
2. 定制 UI 使用独立别名 `@custom`，指向 `packages/view-custom/src`。新页面、新布局、`bridge/`、tokens 都从 `@custom` 引用。
3. 增加覆写解析：若请求的是 `@/foo`，且 `packages/view-custom/src/foo` 存在，则优先使用定制文件；否则回落到 `view-main/src/foo`。
4. 未覆写的文件一律从 `view-main` 读取。禁止再维护一份会漂移的业务副本。

**必须能从 `view-main` 直连的目录**
- `modules/`
- `plugins/`（含 `player`、`i18n`、`routes`、`svelte-spa-router`）
- `shared/`（含 `ipc`、`ipcLyric`）
- `worker/`
- `components/`（过渡期旧页面依赖 `common`、`base`、`layout`、`material`、`apis`）
- `views/`（过渡期复用 `Setting`、`Online`、`Extenstion`、`Search`、`Library`、播放详情）
- `assets/`（SVG 图标、Less mixin）

**构建配置必须一并继承**
- `view-main` 的 desktop mode、Less / `svelte-preprocess`、`pxtorem`
- `vite-plugin-svg-icons`，图标目录指向 `view-main/src/assets/svgs`
- `view-main` 的 desktop HTML 环境脚本注入方式
- `packages/view-main/tsconfig.json`：其中 `@/*` 指向本包 `./src/*`。`view-custom` 的类型检查与 Svelte 预处理必须让 `@/` 解析到 `view-main/src`，覆写文件再优先落到 `view-custom/src`
- `packages/view-main/svelte.config.js`：`typescript.tsconfigFile` 与 Less mixin 路径当前写死在 `view-main`。Phase 2 直连后，编译 `view-main` 下的 `.svelte` 文件时仍须能读到这些路径
- Worker 入口与 `?worker` / AudioWorklet 资源路径：生产打包必须能解析 `view-main/src/worker` 与 `plugins/player` 中的跨包引用

**覆写纪律**
- 只有界面或交互必须改、且无法通过外层包装完成时，才在 `view-custom/src` 放置同相对路径文件。
- 每增加一个覆写文件，在 `view-custom` 内记录原因。上游同步后优先回归这些覆写点。
- 业务文件尽量不覆写；接口变化先改 `bridge/`。

**路径映射实施顺序与回退条件（Fallback）**
- 路径映射解决的是副本漂移，仍需在 Phase 2 实机验证跨包 Svelte 编译、Worker 打包解析与新旧入口兼容性。
- **先验证，再删副本。** Phase 1 复制产物在路径映射验收通过前一律保留。先在副本仍在的前提下接通 `@` / `@custom` / 覆写解析，并跑通冷启动、IPC、播放与歌词、曲库状态、HMR 与生产打包；全部通过后，再删除未覆写副本。
- 回退不以固定天数卡死。若路径映射在完成上述配置继承后仍无法同时跑通这些验收项，则触发回退：继续保留 `view-custom` 中的最小业务与旧 UI 副本，并维护一份上游同步 diff 清单定期核对更新，不在此处无限阻塞。

### 2.4 启动与构建必须打通的链路
当前桌面开发脚本 `packages/shared/scripts/bundler/runner-desktop.ts` 只启动：
- `view-main`
- `view-lyric`
- `extension-preload`
- `desktop`

当前主窗口 `packages/desktop/src/renderer/winMain/main.ts`：
- 开发环境加载 `http://localhost:9200`（`DEV_SERVER_PORTS['view-main']`）
- 生产环境加载 `dist/view-main/index.html`
- preload 固定为 `view-main.preload.js`

因此 Phase 1 至少要改这些接入点：
1. `view-custom` 的 Vite 开发端口与产物输出目录
2. `DEV_SERVER_PORTS` 增加 `view-custom`
3. `runner-desktop.ts` / `pack-desktop.ts` 增加 `view-custom` 构建任务
4. `winMain/main.ts` 按 `UI_TARGET=custom` 加载新 UI，同时继续注入现有 preload
5. 生产构建把 `view-custom` 产物放到 desktop 可加载路径

### 2.5 Git 分支与上游同步规范（SOP）
1. **仓库设置**：Fork `any-listen/any-listen` 到个人 GitHub，本地克隆后添加 `upstream` 远程源。
2. **分支职责**：
   - `dev`：保持与 `upstream/dev` 同步，**禁止直接提交个人修改**。上游日常开发在 `dev`。
   - `main`：如需保留，只跟踪 `upstream/main`，同样不提交定制代码。
   - `custom/macos-ui`：个人长期开发分支。`view-custom` 与接入补丁都提交在此分支。
3. **日常同步流程**：
   ```bash
   # 1. 拉取上游最新代码
   git fetch upstream

   # 2. 更新本地跟踪分支
   git checkout dev
   git merge upstream/dev

   # 3. 将上游新功能与修复合并到定制分支
   git checkout custom/macos-ui
   git merge dev
   ```
4. **预期热文件**（同步时优先检查冲突）：
   - `packages/desktop/src/renderer/winMain/main.ts`
   - `packages/desktop/src/renderer/winMain/init.ts`
   - `packages/shared/scripts/bundler/runner-desktop.ts`
   - `packages/shared/scripts/bundler/pack-desktop.ts`
   - `packages/shared/common/constants.ts`
   - `pnpm-lock.yaml`
5. **接口变更隔离**：`packages/view-custom/src/bridge/` 作为页面侧入口，内部调用直连进来的 `view-main` modules / IPC。上游若调整接口签名，先在 `bridge/` 层适配，再回归页面。
6. **同步后回归**：启动定制窗口、播放出声、歌词窗、设置/扩展/在线/搜索旧页、窗口缩放。

### 2.6 应用身份与数据目录
上游打包 `appId` 为 `cn.toside.anylisten.desktop`，产品名 `any-listen`。

| 策略 | 效果 | 适用 |
| :--- | :--- | :--- |
| 使用新 `appId` / 产品名（如 `Any Listen Plus`） | 可与官方版并存，便于对照与提前日常试用；用户目录独立，试用前必须迁移曲库、设置与扩展 | 开发对照期 & Phase 3 里程碑试用 |
| 沿用原 `appId` | 与官方客户端共用用户数据目录，曲库和设置可直接继承；不能与官方版并行安装成两个独立应用 | Phase 5 正式替换日常客户端时 |

开发期与 Phase 3 试用期使用独立身份，避免覆盖正在使用的官方客户端。Phase 3 打试用包前，必须把官方客户端的曲库、设置、扩展迁到试用版数据目录；若暂不迁移，只能作为空库对照包，不能进入日常“边用边改”。进入 Phase 5 正式替换前，再决定沿用原数据目录还是做最终迁移。

---

## 三、技术栈选型与性能设计

### 3.1 前端技术栈（附 Android 概念类比）

| 层级 | 选型 | 选型理由 | Android 开发者类比 |
| :--- | :--- | :--- | :--- |
| **UI 框架** | **Svelte 5 + TypeScript** | 上游 `view-main` / `view-lyric` 已使用 `svelte ^5.60`。继续同栈，才能直接复用现有 modules、`reactive.svelte.ts` 与组件 | `$state` / `$derived` ≈ Jetpack Compose 的 `mutableStateOf` / `derivedStateOf` |
| **状态与业务** | **复用 `view-main`（Phase 2 起路径映射直连）** | 播放、曲库、设置、扩展、主题、快捷键已有完整实现；`@shared/web` 仅提供通用 Web 工具 | 直接复用现有 Repository / ViewModel，仅替换 Compose UI |
| **样式方案** | **先 CSS 变量换肤，再按需引入 Tailwind CSS v4（隔离 Preflight）** | 复制起步阶段先改 tokens 和布局；引入 Tailwind v4 时关闭全局 Preflight 或限定 `@layer` 作用域，防止打乱过渡期尚未重写的旧 Less 页面 | 先换 Theme，再逐步替换布局 Modifier，并防止全局 Style 污染旧页面 |
| **macOS 质感** | **Electron Native Vibrancy** | 系统级毛玻璃。`vibrancy` 作用在整个窗口，侧栏透明、主内容区自绘不透明底 | 原生窗口模糊标志位 |
| **图标体系** | **新 UI 用 Lucide；旧页继续用官方 SVG** | 新界面线条风格接近 SF Symbols。过渡期旧页面仍依赖 `view-main` 的 SVG 图标集 | VectorDrawable / Material Symbols |
| **长列表性能** | **先复用现有 `VirtualizedList.svelte`，必要时再评估 `@tanstack/svelte-virtual`** | 官方曲库列表已经虚拟滚动。先保证列表可用，遇到瓶颈再替换 | 先用现有 `RecyclerView`，不够再换实现 |
| **构建工具** | **Vite** | 上游已使用 Vite 8。新包沿用同样的 desktop mode、Less、`pxtorem`、SVG 插件与产物输出约定 | Gradle 增量编译 + Live Edit |

### 3.2 窗口与 macOS 外观
上游 macOS 主窗口现状：
- `titleBarStyle: 'hidden'`
- `trafficLightPosition: { x: 12, y: 8 }`
- 默认 `transparent: !dt`，非 `-dt` 模式下窗口透明
- `resizable: false`、`maximizable: false`
- 窗口尺寸来自预设档 `windowSizeList`
- 创建窗口与设置项 `common.windowSizeId` 变更时，都会按预设宽高调用 `setWindowBounds`
- macOS 退出全屏后，若当前可缩放，会执行 `setResizable(false)`

定制版目标：
- 评估 `titleBarStyle: 'hiddenInset'` 或继续使用 `hidden`，以红绿灯与侧栏对齐为准
- 开启 `vibrancy: 'sidebar'`，`visualEffectState` 使用 `'followWindow'`（Electron 默认值）
- **窗口透明相关参数列为 Phase 2 实机验收项**，对照至少三组：
  1. 保持当前 `transparent: true` + `vibrancy`
  2. `transparent: false` + `backgroundColor: '#00000000'` + `vibrancy`
  3. 官方现状（透明、无 vibrancy）
  以毛玻璃是否可见、阴影/圆角是否正常、拖拽缩放是否闪烁为准选定最终组合。Electron 文档写明：`backgroundColor` 的透明通道在 `transparent: true` 时才按 alpha 生效；`vibrancy` 需配合 `visualEffectState`。在实机结论出来前，不把“禁止 `transparent: true`”写成硬约束。
- **打开可调整大小与最大化**，设置合理下限（初值 `minWidth: 960`、`minHeight: 640`，实机微调）
- 定制模式下解绑 `windowSizeList` 强制尺寸：创建窗口与 `common.windowSizeId` 变更都不再把窗口锁回预设档
- 增加窗口宽高与位置的持久化记忆
- 修改 macOS 退出全屏逻辑，退出后保持 `resizable: true`
- 侧栏顶部保留红绿灯安全区，并支持拖拽窗口
- 浏览器 HTML 原型只能确认布局、配色、层次；真毛玻璃、失焦态与缩放流畅度必须在 Electron 窗口里验收

### 3.3 性能与体验底线指标
- **列表滚动**：曲库列表保持虚拟滚动，滚动过程中避免触发布局抖动的动画。
- **图片加载**：专辑封面懒加载（`loading="lazy"`）+ 异步解码（`decoding="async"`）+ 淡入过渡。
- **动画规范**：动效优先使用 `transform`、`opacity`，适配 120Hz ProMotion。
- **键盘优先**：保留上游已有快捷键能力，并补齐 `⌘K` 搜索、`Space` 播放/暂停、`⌘,` 设置、方向键列表导航。
- **中文界面**：默认可用简体中文，复用上游 `@any-listen/i18n`。

---

## 四、UI/UX 设计方案（macOS HIG 风格）

### 4.1 视觉与交互语言
- **色彩体系**：跟随系统浅色/深色模式。侧边栏使用系统真毛玻璃；主内容区使用不透明低饱和底色，避免整窗内容发虚。强调色保持克制；播放页可从封面提取氛围色。
- **字体排版**：`-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC"`。
- **低噪音交互**：列表默认干净，Hover 时浮现播放、收藏、更多。右键菜单覆盖下一首播放、添加到歌单、在 Finder 中显示等现有能力。

### 4.2 三段式窗口布局

```text
+--------------------+------------------------------------------------------+
| ● ● ●  (红绿灯安全区) |  < >   现在就听                              [扩展][设置] |  <- Sticky 顶栏
| [ 🔍 搜索...  ⌘K ]  |------------------------------------------------------|
|                    |  继续收听 (Quick Picks - 2×3 紧凑横向卡片)              |
| 精选                |  [ 封面 | 歌单名 ▶ ]  [ 封面 | 歌单名 ▶ ]  [ 封面 | ... ] |
|  ▶ 首页 (选中胶囊)   |  [ 封面 | 歌单名 ▶ ]  [ 封面 | 歌单名 ▶ ]  [ 封面 | ... ] |
|                    |                                                      |
| 资料库              |  最近添加 / 本地精选 (横向可滑大圆角封面墙)               |
|  ♪ 本地音乐         |  +------+  +------+  +------+  +------+  +------+    |
|  ☁ WebDAV 曲库      |  | 封面 |  | 封面 |  | 封面 |  | 封面 |  | 封面 |    |
|  ◷ 最近播放         |  +------+  +------+  +------+  +------+  +------+    |
|  ♡ 我喜欢的         |                                                      |
|                    |  在线推荐 / 榜单 (仅安装对应扩展时动态展示)               |
| 在线与系统          |  [ 横向卡片流... ]                                    |
|  在线资源           |                                                      |
|  扩展 / 设置        |------------------------------------------------------|
|  我的歌单           |  ╭────────────────────────────────────────────────╮  |
|  ≡ 歌单 A           |  │ [封面] 歌名 - 歌手 ♡    ⏮  ⏯  ⏭   ━━━━●━━   FLAC 🔊 │  |  <- 悬浮播放条
+--------------------+--╰────────────────────────────────────────────────╯--+
```

当前官方默认进入曲库 / 最近播放，没有 Apple Music 式首页。“继续收听”“最近添加封面墙”属于新做的信息聚合，需要单独接现有曲库与最近播放数据。

官方路由当前包括：`/library`、`/online`、`/online/songlist`、`/online/topSongs`、`/settings`、`/extenstion`，以及若干落到 `Search` 的路径。Phase 3 的 `⌘K` 与侧栏入口必须仍能打开这些旧页。

### 4.3 核心模块说明
1. **左侧毛玻璃导航栏（`220px–240px`）**
   - 顶部预留红绿灯安全区，具体高度以实机对齐为准，初值可按 `52px` 调试。
   - 搜索入口支持点击与 `⌘K`。
   - 导航覆盖：首页、本地音乐、WebDAV、最近播放、我喜欢的、我的歌单。
   - 过渡期即保留入口：在线资源、扩展、设置、搜索（Phase 3 时先挂旧页面保证可用，Phase 4 逐页换皮）。
   - 歌单支持折叠；拖拽排序放到列表换肤完成之后。
2. **首页主内容区**
   - **听歌舞台 & 本月听歌脉搏**：顶部黑胶/封面氛围舞台，右侧展示「本月听歌脉搏」摘要卡（总时长、最爱风格、Top 歌手），点击可进入「听歌统计」详情页（顶栏右侧同步保留快捷图标入口）。
   - **为你推荐**：基于个人听歌记录与偏好（常听歌手、流派/标签、播放频次）推荐风格相似的曲目，标明推荐理由并支持“换一批”；初期从本地/WebDAV 曲库挖掘，后续结合已装在线扩展推荐曲库外新歌。
   - **继续收听**：基于最近播放 / 上次进度做续播入口。
   - **最近添加 / 本地精选**：封面墙，支持触控板横向滚动。
   - **扩展聚合推荐区**：有对应在线扩展时展示，无扩展时隐藏。
3. **听歌统计（独立视图）**
   - 汇总个人听歌记录：总听歌时长、连续听歌天数、流派/风格分布、听歌时段分布、最常播放歌曲 Top 榜与最常听歌手，支持按本周 / 本月 / 今年 / 全部时间维度切换。
   - 播放记录采用本地独立存储（如独立 IndexedDB 或轻量 JSON/扩展表，不改上游 SQLite 核心表结构），避免上游数据库迁移冲突。
4. **底部播放条**
   - 先接通现有播放状态：封面、歌名、歌手、红心、上一首/播放/下一首、进度、音量、播放模式。
   - 再叠加毛玻璃外观、音质徽章、波形进度条、歌词开关、队列抽屉。
   - 点击封面进入播放详情页；换壳阶段先复用官方播放详情，Phase 4 再按需重做。

### 4.4 `packages/view-custom` 目录结构
Phase 1 完整复制 `view-main`。Phase 2 起，未覆写文件从 `view-main` 直连；`view-custom` 只保留定制文件。过渡期目录如下：

```text
packages/view-custom/
├── index.html
├── package.json                 # 继承 view-main 运行时依赖
├── vite.config.ts               # @ -> view-main/src；@custom -> 本包 src；覆写优先
└── src/
    ├── main.ts                  # 可覆写：继续注册 modules、连接 IPC、初始化歌词窗与 workers
    ├── App.svelte               # 覆写为新根布局，内容区继续挂路由
    ├── bridge/                  # 页面侧薄封装
    │   ├── player.ts
    │   ├── library.ts
    │   ├── settings.ts
    │   ├── lyric.ts
    │   └── stats.ts             # 播放记录采集、听歌统计与口味推荐计算
    ├── styles/
    │   ├── tokens.css
    │   └── global.css           # Tailwind v4 入口（隔离 Preflight）
    ├── components/
    │   ├── layout/              # 新 Sidebar / StickyHeader / FloatingPlayBar
    │   └── ui/                  # CommandPalette(⌘K)、CoverCard 等新组件
    └── views/
        ├── Home.svelte          # 新首页（含舞台、脉搏摘要、为你推荐、继续收听）
        ├── Stats.svelte         # 听歌统计详情页（时长/风格/Top 榜）
        └── Library/             # 换肤后的曲库列表；未完成前继续用官方 Library
```

过渡期仍通过 `@` / 回落解析使用的官方页面与组件：
- `views/Setting`、`views/Online`、`views/Extenstion`、`views/Search`
- `components/layout/PlayDetail`
- `components/common`、`components/base`、`components/material`、`components/apis`
- `assets/svgs`、`assets/styles`

这些文件在对应页面换肤完成前，不从运行链路中移除。

过渡策略：旧页面先保证能用，新布局先包住旧页面；首页和曲库列表优先换成新视觉。

---

## 五、分阶段落地执行路线图

### Phase 0：视觉原型确认（已初步定稿）
- [x] 已完成独立 HTML 交互原型（[prototype/index.html](./prototype/index.html)），确认第一版纯净 macOS 侧栏、浅/深色模式、动态氛围黑胶舞台、首页「为你推荐」与「本月听歌脉搏」卡片、「听歌统计」详情页、波形进度条及沉浸式歌词抽屉。
- 原型只验收结构和视觉方向。系统毛玻璃、失焦态、红绿灯、窗口拖拽放到 Phase 2 Electron 实机验收。

### Phase 1：复制业务层并跑通播放
- [ ] 检查本地环境：Node.js（`^20.19.0` 或 `>=22.12.0`）、`pnpm`、Git、Xcode Command Line Tools。
- [ ] Fork 原仓库并克隆，配置 `upstream` 与 `custom/macos-ui`。上游开发分支使用 `dev`。
- [ ] 将 `packages/view-main` 复制为 `packages/view-custom`，改包名、端口与产物目录。
- [ ] 修改构建脚本、`DEV_SERVER_PORTS`、主窗口加载逻辑，增加 `UI_TARGET=custom`。
- [ ] 继续使用现有 `view-main.preload.js` 与 `__anylisten_ipc_init__`。
- [ ] 跑通 `pnpm install`、`better-sqlite3` 与桌面开发热更新。
- [ ] **验收**：定制窗口能打开现有曲库，能播放出声，桌面歌词窗仍可用，切回官方 UI 仍可启动。

### Phase 2：路径映射解耦 + macOS 窗口壳与基础框架换肤
- [ ] 按 2.3 节配置 `@` / `@custom` / 覆写优先解析，继承 Less、`pxtorem`、SVG 插件、`view-main` 依赖，以及 `tsconfig.json` / `svelte.config.js` 的跨包路径。
- [ ] **在 Phase 1 副本仍保留的前提下**，先验证路径映射：冷启动、IPC 握手、播放与歌词窗、曲库状态、HMR 与生产打包。
- [ ] 上述验证全部通过后，再删除未覆写的业务与旧 UI 副本，并再次确认设置、扩展、在线、搜索、播放详情仍能从 `view-main` 打开。若验证失败，按 2.3 节回退，不删除副本。
- [ ] 调整标题栏与红绿灯位置；按 3.2 节实机对照 vibrancy / transparent / backgroundColor 组合后再定参数。
- [ ] 打开 `resizable: true` 与 `maximizable: true`，设置 `minWidth/minHeight`，解绑 `windowSizeList` 强制尺寸，持久化窗口尺寸；修正退出全屏后被重新锁缩放的逻辑。
- [ ] 落地 `tokens.css`（引入 Tailwind v4 时隔离 Preflight 防止污染旧页面），完成侧栏、顶栏、播放条的新外观。
- [ ] 建立 `src/bridge/`，新页面通过 bridge 读取播放与曲库状态。
- [ ] 禁用官方自动更新，避免定制版被官方安装包覆盖。
- [ ] **验收**：路径映射方案同时跑通**冷启动、IPC 握手、播放与歌词窗、曲库状态、开发热更新（HMR）与生产打包**（不满足则按 2.3 节回退条件执行）；新外壳可用，毛玻璃与失焦态正常，窗口可自由缩放且记忆尺寸，退出全屏后仍可缩放，系统深浅色切换正常，旧功能页仍可打开。

### Phase 3：首页与曲库列表 + 里程碑并存试用版
- [ ] 落地 `bridge/stats.ts` 轻量听歌记录采集（监听播放/切歌/完播事件，记录时长、曲目、歌手、流派至本地独立存储，不改动上游 SQLite 核心表结构），让试用期就开始积累真实个人听歌数据。
- [ ] 实现新首页：动态氛围舞台、**「本月听歌脉搏」摘要卡**、**「为你推荐」基础版**（基于个人播放记录与高频歌手/风格从曲库匹配相似曲目）、继续收听、最近添加 / 本地精选、按扩展动态出现的推荐区。
- [ ] 曲库 / 歌单 / 本地 / WebDAV 列表换成新视觉；虚拟滚动先复用现有 `VirtualizedList`。
- [ ] 补齐 Hover 操作与右键菜单。
- [ ] 实现 `⌘K` 搜索弹窗，并能跳到现有搜索页、搜索结果或曲库定位。
- [ ] 逐项验证设置、扩展、在线资源、搜索、播放详情在新外壳中**挂载正常、未被新全局样式污染、关键操作可用**，且保留切回官方 `view-main` 的回退路径。
- [ ] 将官方客户端的曲库、设置、扩展迁移到试用版独立数据目录；若不迁移，试用包只作空库对照，不进入日常使用。
- [ ] 复用 `pack:mac:dmg:arm64` + 独立 `appId` + 本机 ad-hoc 签名，打出**第一版并存试用客户端**。
- [ ] **验收**（打包成功不等于适合日常使用，须满足以下全部条件后再进入并存试用）：日常听歌主路径（找歌、播歌、切歌单）在新 UI 稳定完成；播放记录能稳定落盘且首页「为你推荐」/「听歌脉搏」正常渲染；五个旧功能页入口、样式与核心操作逐项验证通过；试用包能正常读取迁移后的曲库与扩展；异常时可随时切回官方客户端。

### Phase 4：次要页面视觉与交互对齐（按痛点驱动）
- [ ] 完整落地 **「听歌统计」详情页**（`views/Stats.svelte`）：总听歌时长、连续天数、曲风/风格分布、听歌时段分布、最常播放歌曲 Top 榜与最常听歌手，支持按本周 / 本月 / 今年 / 全部筛选。
- [ ] 升级首页 **「为你推荐」进阶版**：结合已安装在线扩展源发现曲库外相似新歌，补充推荐理由标签、“换一批”与偏好权重微调。
- [ ] 设置页、扩展管理页换肤与交互优化。
- [ ] 在线资源页、搜索页换肤与体验优化。
- [ ] 播放详情页与沉浸式歌词体验重做；桌面歌词开关联动。
- [ ] 导入本地音乐、WebDAV 列表管理、歌单拖拽排序与快捷键补全。
- [ ] 每完成一页换肤，再移除该页对旧 UI 的回落依赖。
- [ ] **验收**：全站视觉与交互风格统一，听歌统计与推荐功能数据准确，日常功能保持可用。

### Phase 5：正式替换打包与长期维护
- [ ] 确定最终数据目录策略（切换回原 `appId` 继承数据，或保持独立 `appId` 并完成数据迁移）。
- [ ] 如遇本机隔离属性拦截，按需清理 quarantine 标记。
- [ ] 可选：配置 GitHub Actions，在合并上游并 push 后自动构建 macOS arm64 安装包。
- [ ] 进入“遇到一个改一个”的长期维护周期。

---

## 六、风险与注意事项

1. **渲染进程职责与复制漂移**：`view-main` 含播放引擎和业务状态，不能从空脚手架重写；长期物理复制会导致上游更新无法自动同步，因此按“Phase 1 复制跑通 → Phase 2 路径映射直连”收口。
2. **`@` 解析失败**：`view-main` 内部依赖 `@` 指向自身 `src`。Phase 2 必须按 2.3 节解析，不能只 alias 四个业务目录。同时继承 `tsconfig.json` 与 `svelte.config.js` 中的跨包路径，否则可能出现开发能跑、类型检查或生产打包失败。
3. **过早删除副本**：路径映射验收通过前不得删除 Phase 1 复制产物。先验证，再删副本；失败则回退到保留最小副本。
4. **过渡期旧页缺失**：设置、扩展、在线、搜索、播放详情在换肤完成前必须继续可解析，否则 Phase 3 试用包不可日常使用。
5. **接入文件会冲突**：构建脚本、窗口加载、端口常量无法全程零改动。把这些文件列为热文件，同步后先回归启动与播放。
6. **上游 Beta 接口变动**：当前 desktop 为 `0.11.0-beta.1`。IPC 或 modules 变化时，先在 `bridge/` 层适配，再回归页面。
7. **桌面歌词链路**：`view-lyric` 与 `ipcLyric` 必须继续初始化，否则歌词窗失效。
8. **macOS 窗口参数需实机确认**：`vibrancy` 作用在整窗，主内容区须不透明；`transparent` 与 `backgroundColor` 的最终组合以 Phase 2 实机为准。打开缩放后需解绑 `windowSizeList`，并修正退出全屏后 `setResizable(false)`。
9. **过渡期样式隔离**：引入 Tailwind v4 时须隔离 Preflight；旧页仍走 Less + `pxtorem`。
10. **试用数据目录**：独立 `appId` 不会自动继承官方曲库。Phase 3 日常试用前必须迁移数据。
11. **原生模块编译**：`better-sqlite3` 需匹配 Electron 版本。上游已提供部分平台预编译产物，macOS 首次环境仍需确认本机编译或替换流程。
12. **虚拟列表替换风险**：`@tanstack/svelte-virtual` 支持 Svelte 5，但滚动容器绑定和动态列表仍需实测。官方列表未成为瓶颈前，先复用现有实现。
13. **应用签名**：未购买 Apple Developer 证书时，ad-hoc 签名只解决本机打开，不能替代正式分发签名。
14. **自动更新与许可证**：定制版必须关闭指向 `any-listen/any-listen-desktop` 的官方更新；个人自用合规，若公开发布须遵守 AGPL 源码义务与非商用附加条款。
