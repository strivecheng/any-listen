# Any-Listen Plus 计划审核记录

> 审核对象：[ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md) 初稿（Gemini 根据需求生成）  
> 审核日期：2026-12-19  
> 对照基线：[any-listen/any-listen](https://github.com/any-listen/any-listen) `dev` 分支，desktop `0.11.0-beta.1`  
> 审核方式：对照上游仓库结构、窗口创建、IPC、播放器、构建脚本与许可证。审核当时未在本机克隆并完整编译该仓库。  
> 后续处理：同日已按本记录修订计划正文。

---

## 1. 总体结论

**有条件通过。** 方向可用，按初稿直接开工风险高。

可以保留的判断：
- 做个人自用的 macOS 界面重构
- 保留官方 `view-main`，另起定制前端
- 持续同步上游
- 沿用 Svelte 5 + TypeScript + Vite
- 用 bridge 收口底层调用
- 先做视觉原型，再进工程

必须先改掉的判断：
- 把 `view-main` 当成可替换的纯 UI 壳
- 认为 `packages/shared/*` 可以零改动
- 认为 `packages/desktop` 只改 5–15 行
- 认为 Phase 3 结束后即可打包替换日常客户端

修订后的落地原则：**先复制 `view-main` 业务层并跑通播放，再换窗口壳和页面。**

---

## 2. 需求理解核对

初稿对需求的把握基本正确：
- 现有桌面版的听歌、本地曲库、WebDAV、扩展能力可用
- 主要不满在视觉、交互和长期渐进打磨
- 项目定位为个人自用，并注意到 AGPL + 非商用限制

初稿把第一阶段目标写成“重构整体窗口外壳 + 首页 + 核心曲库列表”，这个切片合理。问题在于它同时暗示这一阶段之后就能替换日常客户端，且默认新 UI 可以从空项目重写出来。

---

## 3. 事实核对

| 初稿表述 | 核对结果 | 仓库实况 |
| :--- | :--- | :--- |
| 原仓库是 pnpm workspace Monorepo | 属实 | `pnpm-workspace.yaml` 包含 `packages/*`、`packages/shared/*` |
| 开发应基于上游开发分支 | 属实 | README 要求克隆后切到 `dev`；远程存在 `main` 与 `dev` |
| Node 版本 `^20.19.0` 或 `>=22.12.0` | 属实 | 根 `package.json` `engines` 一致 |
| 许可证为 AGPL v3 + 非商用附加条款 | 属实 | `LICENSE` 含 Additional License Terms |
| 前端将新选 Svelte 5 + Vite | 结论可用，表述不准 | `view-main` / `view-lyric` 已使用 `svelte ^5.60.0`、`vite ^8.4.1` |
| 可直接复用 `@shared/web` 的 Svelte 响应式能力 | 不属实 | `@shared/web` 提供事件、取色、哈希、歌词字体播放等通用工具 |
| `view-main` 通过 `message2call` 与底层解耦，因此可整包替换 UI | 不完整 | 解耦的是主进程与渲染进程；播放器、IPC 封装、曲库状态、歌词、音效都在 `view-main` |
| `packages/shared/*` 零改动 | 不属实 | `runner-desktop.ts`、`pack-desktop.ts` 写死构建 `view-main` 与 `view-lyric` |
| `packages/desktop` 仅改 5–15 行 | 不属实 | 主窗口写死加载 `view-main`；还需处理端口、产物路径、自动更新、应用身份 |
| 需要新配 macOS arm64 DMG 脚本 | 漏写现状 | `packages/desktop/package.json` 已有 `pack:mac:dmg:arm64` |
| 长列表需要新引入虚拟滚动才能高性能 | 不完整 | 官方曲库已使用 `VirtualizedList.svelte` |
| 当前窗口需要从零做 macOS 标题栏 | 不完整 | macOS 已设置 `titleBarStyle: 'hidden'` 与 `trafficLightPosition: { x: 12, y: 8 }` |

---

## 4. 问题清单

### P0：会直接导致方案走不通

#### P0-1 把 `view-main` 当纯 UI 重写
初稿 Phase 1 要求“初始化 `packages/view-custom`（Vite + Svelte 5 + TypeScript + Tailwind CSS v4 + Lucide）”，目录也按全新空项目来写，`bridge/` 只列了 player / library / settings 三个文件。

上游实况：
- 入口 `packages/view-main/src/main.ts` 会注册 modules、连接 IPC、初始化桌面歌词与 workers
- 播放发生在渲染进程：`packages/view-main/src/plugins/player/index.ts` 使用 `HTMLAudioElement` + `AudioContext`
- 曲库页 `views/Library/index.svelte` 依赖 `modules/musicLibrary` 的列表、滚动位置、封面与变更事件
- modules 覆盖 app、player、musicLibrary、lyric、extension、setting、theme、hotkey、sync、soundEffect、version 等

影响：新窗口可能打开，但无法稳定完成 IPC 握手、读曲库、播放出声、驱动歌词窗。

修订要求：`view-custom` 从 `view-main` 复制起步，先复用 modules / IPC / player / preload。

#### P0-2 构建与窗口加载被写死
- `packages/shared/scripts/bundler/runner-desktop.ts` 只启动 `view-main`、`view-lyric`、`extension-preload`、`desktop`
- `packages/shared/scripts/bundler/pack-desktop.ts` 同样只打包上述前端
- `packages/desktop/src/renderer/winMain/main.ts` 开发环境加载 `localhost:9200`，生产环境加载 `dist/view-main/index.html`
- preload 固定为 `view-main.preload.js`
- `DEV_SERVER_PORTS` 只有 `view-main: 9200`、`view-lyric: 9300`

影响：只新增一个前端目录，桌面端不会加载它。`shared` 零改动与 desktop 十余行改动都无法完成接入。

修订要求：把构建脚本、端口常量、窗口加载列为必要接入改动，并写入同步热文件。

#### P0-3 第一阶段范围撑不起“替换日常客户端”
初稿 Phase 4 写“便于直接替换日常使用的 Mac 客户端”，但 Phase 1–3 只覆盖工程、外壳、首页、列表和 `⌘K`。

官方侧栏当前至少还包含：
- 在线资源
- 最近播放
- 设置
- 扩展

另外还有播放详情、歌词、导入与列表管理等日常操作。当前默认进入曲库 / 最近播放，并没有 Apple Music 式首页。

影响：按初稿打包替换后，设置、扩展、在线资源会缺失，无法作为日常客户端。

修订要求：把“功能对齐、可日常替换”单列为 Phase 4，打包放到其后。

### P1：高风险，不改会在中后期返工

#### P1-1 漏掉 `view-lyric` 与桌面歌词 IPC
仓库存在 `packages/view-lyric`。主窗口通过 `initIpcDesktopLyric()` 与歌词窗通信。初稿架构表和阶段计划都未提及。

修订要求：官方歌词窗保持复用；`view-custom` 复制后必须继续初始化 `ipcLyric`。

#### P1-2 窗口能力描述过时或不完整
上游 macOS 窗口已经隐藏标题栏并放置红绿灯。同时 `resizable: false`、`maximizable: false`，尺寸来自预设 `windowSizeList`。初稿强调 HIG，但没有把“窗口可调整大小”写成目标。

修订要求：实机决定 `hidden` 还是 `hiddenInset`；定制版打开可调整大小与最大化。

#### P1-3 `vibrancy` 作用在整个窗口
Electron 的 vibrancy 施加于整个 `BrowserWindow`。初稿写“侧边栏使用系统真毛玻璃”，但没有写主内容区必须自绘不透明底。浏览器原型也无法验收真毛玻璃。

修订要求：侧栏透明、主区不透明；真毛玻璃只在 Electron 中验收。

#### P1-4 `bridge/` 范围过窄
初稿只规划三个 bridge 文件。页面要稳定工作，至少还要覆盖歌词窗、扩展、主题、快捷键、同步、音效等现有 modules。

修订要求：bridge 作为页面侧薄封装，内部调用复制来的 modules，而不是重写一套状态层。

### P2：需要写进计划，但不阻断开工

#### P2-1 虚拟列表可先复用
官方 `MusicList` 已基于 `VirtualizedList.svelte`。`@tanstack/svelte-virtual` 声明支持 Svelte 5，但滚动容器绑定和动态列表仍有实测成本。初稿把它写成第一阶段必选项，收益不明确。

修订要求：先复用现有虚拟列表，出现瓶颈再评估替换。

#### P2-2 打包身份会撞车
上游 `appId` 为 `cn.toside.anylisten.desktop`，产品名 `any-listen`，更新源指向 `any-listen/any-listen-desktop`。沿用原 ID 会共用数据目录；更换 ID 则成为可并存的另一款应用。初稿未写这一决策。

修订要求：开发期建议独立身份；日常替换前再决定是否继承原数据目录。定制版必须关闭官方自动更新。

#### P2-3 首页是新产品能力
“继续收听”“最近添加封面墙”“扩展推荐区”需要新的数据聚合。初稿把它写成换皮任务，低估了工作量。

#### P2-4 样式体系不宜第一天整体替换
上游使用 Less + CSS 变量 + 主题模块。复制起步阶段若同时改成 Tailwind v4，会把“先跑通播放”和“重写样式”绑在一起。

修订要求：先 tokens 换肤，新页面稳定后再铺开 Tailwind。

#### P2-5 签名说明需收窄
`codesign --force --deep --sign -` 只解决本机打开，不能替代正式分发签名。

---

## 5. 初稿中建议保留的内容

| 内容 | 保留原因 |
| :--- | :--- |
| 独立前端包，保留官方 `view-main` | 方便对照、回退、同步上游 UI |
| Svelte 5 + TypeScript + Vite | 与上游同栈，复制业务层成本最低 |
| `bridge/` 收口底层调用 | 上游 Beta 改接口时缩小页面改动面 |
| `dev` 只同步 upstream | 定制提交集中，历史更干净 |
| Phase 0 视觉原型 | 先确认布局和层次 |
| 三段式布局、侧栏、悬浮播放条、`⌘K` | 符合本次 macOS 体验目标 |
| Lucide、系统字体、深浅色、虚拟滚动、懒加载 | 可作为视觉与性能方向 |
| 个人自用与许可证边界 | 与 `LICENSE` 附加条款一致 |
| `better-sqlite3` 与 Xcode CLT 风险 | 环境搭建时确实需要 |

---

## 6. 关键证据摘录

### 6.1 播放在渲染进程
`packages/view-main/src/plugins/player/index.ts` 创建 `window.Audio()` 与 `AudioContext`，并连接均衡器、混响、变调节点。主进程 `modules/player` 负责播放业务状态，真正出声在 UI 进程。

### 6.2 渲染进程启动依赖 preload 握手
`packages/view-main/src/shared/ipc/ipc.ts` 在连接时读取 `window.__anylisten_ipc_init__`。该函数由 `packages/desktop/src/renderer/winMain/preload/index.ts` 注入。新 UI 必须继续使用这条 preload 链路。

### 6.3 主窗口写死官方前端
`winMain/main.ts` 在开发环境加载 `DEV_SERVER_PORTS['view-main']`，生产环境加载 `../view-main/index.html`。macOS 分支已设置 `titleBarStyle = 'hidden'`。

### 6.4 构建脚本写死两个 view
`runner-desktop.ts` 与 `pack-desktop.ts` 的任务列表包含 `view-main`、`view-lyric`，没有扩展点给第三个前端包。

### 6.5 官方列表已虚拟滚动
`packages/view-main/src/components/common/MusicList/List/index.svelte` 使用 `VirtualizedList`，并处理滚动位置恢复、右键菜单、多选与定位播放歌曲。

### 6.6 官方已具备 macOS 打包
`packages/desktop/package.json` 含 `pack:mac:dmg` 与 `pack:mac:dmg:arm64`。`build-pack.cjs` 中 mac 目标会产出 dmg / zip。

---

## 7. 修订后的阶段对照

| 初稿阶段 | 修订后阶段 | 变化 |
| :--- | :--- | :--- |
| Phase 0 视觉原型 | Phase 0 视觉原型 | 明确浏览器验不了真毛玻璃 |
| Phase 1 空脚手架 + desktop 十余行开关 | Phase 1 复制 `view-main` 并跑通播放 | 先保住 IPC、曲库、出声、歌词窗 |
| Phase 2 bridge + 外壳 | Phase 2 窗口壳与基础换肤 | 补上可调整大小、自动更新关闭 |
| Phase 3 首页 + TanStack 列表 + `⌘K` | Phase 3 首页 + 曲库换肤 + `⌘K` | 列表先复用现有虚拟滚动 |
| Phase 4 直接打包替换日常客户端 | Phase 4 功能对齐 | 补设置、扩展、搜索、在线、播放详情、歌词 |
| （无） | Phase 5 打包与渐进优化 | 复用已有 DMG 脚本，处理 appId 与数据目录 |

---

## 8. 审核范围与未验证项

已核对：
- 仓库根目录、workspace、许可证、README、分支
- `packages` 组成：`desktop`、`shared`、`view-main`、`view-lyric`、`web-server`
- 桌面开发/打包脚本、主窗口创建与加载、preload、view-main 入口与 modules
- 播放器实现、曲库列表虚拟滚动、现有导航项
- macOS 打包脚本是否已存在

未在本次审核中验证：
- 本机 `pnpm install`、Electron 启动、实际播放
- `vibrancy` 与当前透明窗口参数组合后的实机效果
- `@tanstack/svelte-virtual` 在本项目列表上的滚动表现
- 官方客户端用户数据目录在改 `appId` 后的具体路径

这些未验证项不影响“先复制再换皮”的架构结论，但应在 Phase 1 / Phase 2 实机验收时补上。

---

## 9. 审核意见落地情况

2026-12-19 已更新 [ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md)：
- 改正 `view-main`、`@shared/web`、shared 零改动、desktop 十余行改动等不实表述
- 补充 `view-lyric`、preload 握手、渲染进程播放、构建热文件、窗口现状、appId 策略
- 将路线图改为：复制跑通 → 换壳 → 首页与列表 → 功能对齐 → 打包打磨
- 虚拟列表改为先复用现有实现
- 样式改为先 tokens 换肤，再按需引入 Tailwind
