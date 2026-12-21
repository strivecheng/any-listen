<p align="center">
  <a href="https://github.com/any-listen/any-listen">
    <img height="104" src="./docs/images/header-logo.svg" alt="Any Listen Plus logo">
  </a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/any-listen/any-listen">
    <img height="80" src="./docs/images/header-name.svg" alt="Any Listen Plus name">
  </a>
</p>

<h1 align="center">Any Listen Plus</h1>

<p align="center">
  面向 macOS 深度重制的 <strong>Any Listen</strong> 桌面音乐播放器 —— 遵循 macOS Human Interface Guidelines，保留原版全部插件生态与播放引擎，零侵入上游核心代码。
</p>

<p align="center">
  <code>macOS Apple Silicon (ARM64)</code> · <code>v0.11.0-beta.1</code> · <code>上游 view-main 零改动</code> · <code>AGPL-3.0 (Non-Commercial)</code>
</p>

<p align="center">
  <strong>Any Listen Plus（中文）</strong> · <a href="./docs/README_zh.md">上游原版中文文档</a> · <a href="./docs/docker-server_zh.md">Web / Docker 部署指南</a>
</p>

---

## 界面预览

> 全面支持 **浅色 / 深色双模式**，主题强调色自动映射为全局 macOS Accent。

### 首页「为你推荐」与发现新歌（浅色 / 深色）

| 浅色模式 | 深色模式 |
| :---: | :---: |
| ![首页浅色模式](./docs/any-listen-plus/screenshots/home-light.png) | ![首页深色模式](./docs/any-listen-plus/screenshots/home-dark.png) |

### 资料库、沉浸式播放详情页与播放队列

| 资料库（「我喜欢的」首曲封面 + 实时曲目数） | 沉浸式播放详情页（深色动态氛围背景） |
| :---: | :---: |
| ![资料库页面](./docs/any-listen-plus/screenshots/library-light.png) | ![沉浸式播放详情页](./docs/any-listen-plus/screenshots/play-detail-dark.png) |

| 重构的「播放队列」毛玻璃悬浮窗 | 本地听歌统计中心 |
| :---: | :---: |
| ![播放队列悬浮窗](./docs/any-listen-plus/screenshots/queue-popover.png) | ![听歌统计页面](./docs/any-listen-plus/screenshots/stats-light.png) |

### 插件详情弹窗与偏好设置

| macOS App Store 风格插件详情弹窗 | 偏好设置（统一圆角复选/单选控件） |
| :---: | :---: |
| ![插件详情弹窗](./docs/any-listen-plus/screenshots/extension-detail.png) | ![偏好设置页面](./docs/any-listen-plus/screenshots/settings-light.png) |

---

## 核心特性与设计亮点

### 1. 原生感 macOS HIG 桌面外壳
- **三段式布局**：半透明毛玻璃侧边栏、粘性顶栏（导航 + 搜索 + 听歌统计/扩展/设置单层悬浮提示）、悬浮圆角底栏播放条。
- **统一视觉语言**：全站统一细线 SF 风格图标、柔和珊瑚红收藏爱心（`#ff6b78`）、无黑边主题色圆角复选框与圆形单选框、16px 圆角毛玻璃弹窗（彻底移除生硬的顶部实心色条）。
- **完整深浅双模式**：包括首页、曲库、沉浸式歌词页、队列悬浮窗、插件详情、偏好设置与日志输出在内的全页面双模式适配。

### 2. 首页「为你推荐」智能新歌发现
- **三种探索模式**：默认 **发现新歌**，可随时切换 **曲库遗珠** 与 **心头回味**，并支持一键「换一批」。
- **精准去重**：自动排除已在「我喜欢的」中的曲目（按曲目 ID 与归一化「歌名 + 歌手」双重去重），避免反复推荐听腻的歌。
- **在线 + 本地自适应**：启用在线音源扩展时，结合你的高频常听歌手在线发掘未收藏新歌；无在线音源时自动从本地曲库与其他歌单中筛选尚未收藏的新鲜曲目。每张卡片右侧均支持一键红心收藏。

### 3. 曲库、播放详情与队列体验升级
- **资料库头图与列表**：侧边栏「我喜欢的」实时显示曲目总数；资料库顶部自动取首曲专辑封面作为 148×148 主图；移除冗余 `#` 列头并优化 13px 清晰表头；歌手与专辑支持直接点击检索。
- **沉浸式播放详情页**：根据专辑封面实时生成流体氛围背景，支持封面 / 黑胶双视图切换与渐隐逐行歌词。
- **重构播放队列悬浮窗**：顶部集成「播放队列 + 曲目数胶囊 + 定位当前」，当前播放行配有主题色高亮与 3 条动态白色均衡器动效。

### 4. 本地听歌统计中心
- 纯本地记录（存储于 `localStorage`，不上传任何隐私数据，不侵入上游 SQLite 结构）。
- 支持 **近 7 天 / 近 30 天 / 今年 / 全部** 四档时间维度，展示总播放次数、总时长、连续听歌天数、高频歌手与单曲排行。
- 支持一键 **导出 JSON** 与内联二次确认 **清空记录**。

### 5. 全局命令面板与 macOS 快捷键

| 快捷键 | 功能 | 说明 |
| :---: | :--- | :--- |
| `⌘ K` | 全局命令面板（Spotlight 风格） | 快速搜索曲库、跳转页面或执行常用操作 |
| `⌘ 1` | 跳转「首页」 | 随时回到「为你推荐」 |
| `⌘ 2` | 跳转「听歌统计」 | 查看听歌趋势与排行 |
| `⌘ ,` | 打开「偏好设置」 | 符合 macOS 习惯的设置快捷键 |
| `Space` | 播放 / 暂停 | 在输入框或按钮聚焦时自动避让，不误触 |
| `Esc` | 关闭弹层 | 关闭沉浸式播放详情页、命令面板或搜索条 |

---

## 安装与使用（macOS）

### 方式一：直接安装 DMG（推荐）

1. 获取安装包 `Any Listen Plus-0.11.0-beta.1-arm64.dmg`（或自行按下方步骤本地打包）。
2. 双击挂载后将 **Any Listen Plus.app** 拖入 `/Applications`（应用程序）。
3. 首次打开如遇 macOS 提示“无法验证开发者 / 已损坏”，在终端执行一次移除隔离属性即可：

```bash
xattr -cr "/Applications/Any Listen Plus.app"
```

### 与官方版安全并存 & 一键迁移数据

**Any Listen Plus** 使用完全独立的应用标识与数据目录，可以与官方原版 `Any Listen.app` 在同一台 Mac 上并存，互不覆盖：

| 项目 | 官方原版 `Any Listen` | 定制版 `Any Listen Plus` |
| :--- | :--- | :--- |
| Bundle ID | `cn.toside.anylisten.desktop` | `cn.toside.anylisten.desktop.plus` |
| URL Scheme | `anylisten://` | `anylisten-plus://` |
| 数据目录 | `~/Library/Application Support/any-listen` | `~/Library/Application Support/any-listen-plus` |

如果你此前已经使用过官方版，可以用仓库内置脚本一键无损迁移曲库、歌单、扩展和设置（仅复制 `AnyListenDatas/`，自动跳过单实例锁与缓存，且目标已存在时会自动带时间戳备份）：

```bash
# 1. 先预览将要迁移的目录内容（不会修改任何文件）
bash docs/any-listen-plus/migrate-official-data.sh --dry-run

# 2. 确认无误后执行正式迁移
bash docs/any-listen-plus/migrate-official-data.sh
```

---

## 本地开发与源码打包

### 环境要求
- **Node.js** `>= 22.19.0`
- **pnpm** `12.x`（推荐使用 Corepack：`corepack enable`）

### 常用命令

```bash
# 1. 克隆并切换到定制 UI 分支
git clone -b custom/macos-ui https://github.com/strivecheng/any-listen.git
cd any-listen

# 2. 安装依赖
pnpm install

# 3. 启动 Any Listen Plus 开发模式（定制 macOS UI）
pnpm dev:custom

# 4. 启动官方原版开发模式（用于对照）
pnpm dev

# 5. 类型检查（仅检查定制 UI 层）
cd packages/view-custom && ./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json

# 6. 打包 macOS Apple Silicon (ARM64) 生产 DMG
pnpm pack:custom:mac:arm64
```

打包完成后，产物位于：
`build/Any Listen Plus-0.11.0-beta.1-arm64.dmg`

> 提示：若启动开发模式时终端出现 `127.0.0.1:19500 / 19501 EADDRINUSE` 日志，通常是另一实例（如官方版或已运行的 Plus）占用了默认代理端口，Electron 会自动切换至空闲端口，不影响正常启动与使用。

---

## 架构设计：为什么能“零冲突”跟进上游

为了避免深度改版后陷入长期维护泥潭，本项目采用 **独立视图包 + Vite 相对路径覆写插件** 方案：

- **零修改上游 UI**：`packages/view-main` 保持 100% 原样，所有定制组件、样式变量、推荐算法与统计桥接全部隔离在 `packages/view-custom/`。
- **按需覆写**：仅在 `packages/view-custom/src/` 放置需要重设计的组件与视图，其余业务逻辑、扩展协议、播放内核与 IPC 通信直接透传复用上游实现。
- **构建切换**：通过环境变量 `UI_TARGET=custom` 控制构建与打包目标；不设置该变量时，所有开发与打包命令与官方原版完全一致。

```text
packages/
├── view-main/          # 上游官方视图层（零改动，便于 git merge upstream/dev）
├── view-custom/        # Any Listen Plus 定制 macOS HIG 视图层
│   ├── src/bridge/     # 听歌统计、智能新歌推荐与上游状态桥接
│   ├── src/components/ # 侧栏、顶栏、悬浮播放条、播放详情、队列、弹窗、表单控件
│   ├── src/styles/     # 深浅双色 Design Tokens 与次要页面换肤
│   └── src/views/      # 首页、听歌统计、扩展、设置等视图覆写
├── desktop/            # Electron 主进程与独立 appId 打包配置
└── shared/             # 共享播放引擎、数据库与工具库
```

---

## 致谢与许可证

本项目基于开源跨平台私人音乐播放服务 **[any-listen/any-listen](https://github.com/any-listen/any-listen)** 二次开发，感谢原作者及社区贡献者提供的优秀底层架构与插件生态。

本项目继续遵循上游的 **Affero 通用公共许可证（AGPL）v3.0** 及附加条款：
- 严禁商业用途，除非已获得原作者的书面许可。
- 详细条款请参阅 [LICENSE](./LICENSE)。
