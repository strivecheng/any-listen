# Any-Listen Plus 计划三次审核记录

> 审核对象：[ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md) 修订稿 v2，以及 [ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md)  
> 审核日期：2026-12-19  
> 对照基线：[any-listen/any-listen](https://github.com/any-listen/any-listen) `dev` 分支，desktop `0.11.0-beta.1`  
> 审核方式：复核 v2 新增结论是否与上游源码、Electron 窗口选项一致。本次仍未在本机克隆并完整编译该仓库。  
> 后续处理：同日已按本记录将计划修订为 **定稿 v3**。

---

## 1. 总体结论

**v2 不能直接定稿；按本记录补齐后的 v3 可以定稿，进入 Phase 0 / Phase 1。**

v2 应收下的修订：
- 长期整包复制会造成上游渲染进程修复无法自动同步
- 打开自由缩放后，必须处理 `windowSizeList` 强制尺寸
- Tailwind Preflight 需要与旧 Less 页面隔离
- Phase 3 先打独立 `appId` 试用包，符合“边用边改”

v2 仍阻止定稿的问题：
1. Vite alias 只写了四个业务目录，没有处理 `view-main` 内部 `@` 解析
2. Phase 2 目标目录删掉了过渡期旧页面运行所需文件
3. 把“禁止 `transparent: true`”写成了硬约束，与上游现状和 Electron 文档都不完全相符
4. 打开缩放后，漏掉 macOS 退出全屏会重新 `setResizable(false)`
5. Phase 3 独立身份试用没有把数据迁移写成必做项

---

## 2. 对 v2 / Gemini 复审的采纳情况

| v2 新增点 | 三次审核结论 | 定稿处理 |
| :--- | :--- | :--- |
| Phase 1 复制，Phase 2 改为直连 `view-main` | 采纳方向 | 保留两步走，但改写解析规则 |
| 解绑 `windowSizeList`，增加最小尺寸与窗口记忆 | 属实，采纳 | 写入窗口目标与 Phase 2 验收 |
| `visualEffectState: 'followWindow'` | 可用；这是 Electron 默认值 | 保留为显式配置，不把它当成关键新发现 |
| 禁止与 `transparent: true` 同时开启 vibrancy | 证据不足 | 改为 Phase 2 实机对照项 |
| Tailwind Preflight 隔离 | 采纳 | 保留 |
| Phase 3 提前打试用包 | 采纳，但缺数据迁移 | 补成 Phase 3 必做项 |

---

## 3. 问题清单

### P0-1 `@` 解析规则缺失，按 v2 原文做会失败
v2 要求在 `view-custom/vite.config.ts` 中 alias `modules/`、`plugins/player/`、`shared/`、`worker/`，然后删除业务副本。

上游实况：
- `view-main/vite.config.js` 将 `@` 固定指向 `packages/view-main/src`
- `plugins/player/index.ts` 引用 `@/modules/app/store/state`、`@/modules/setting/store/state`
- `modules/index.ts` 引用 `@/plugins/i18n`、`@/shared/ipc/ipc`
- 官方路由 `plugins/routes.ts` 引用 `@/views/Setting`、`Online`、`Extenstion`、`Search`、`Library`

若 `view-custom` 把自己的 `@` 指到本包 `src`，再删掉副本，这些内部引用会落到不存在的文件。只映射四个目录不够，因为业务代码还会继续用 `@/` 找 `plugins/i18n`、旧页面和组件。

定稿要求：
- `@` 继续指向 `view-main/src`
- 定制代码使用 `@custom`
- 同相对路径文件以 `view-custom` 覆写优先，否则回落 `view-main`
- 直连范围覆盖 `modules`、`plugins`、`shared`、`worker`、`components`、`views`、`assets`

### P0-2 Phase 2 精简目录撑不住“旧皮完整可用”
v2 目录只保留新 layout、Home、Library，以及标注“先复用旧页”的 Online / PlayDetail / Setting。但运行旧页还需要：
- `views/Extenstion`、`views/Search`
- `components/common`、`base`、`material`、`apis`
- 官方 `PlayDetail`
- SVG 图标、Less mixin、`pxtorem`

Phase 3 验收写的是设置、扩展、在线资源通过旧皮完整可用。目录若按 v2 收敛，这些页面没有落点。

定稿要求：过渡期继续回落使用官方旧页和组件；每完成一页换肤，再移除该页回落依赖。

### P1-1 `transparent: true` 不能先禁
上游 `winMain/main.ts` 当前是 `transparent: !appState.envParams.cmdParams.dt`，默认桌面模式窗口透明。

Electron `BaseWindowConstructorOptions`：
- `vibrancy` 仅 macOS 可用
- `visualEffectState` 必须与 `vibrancy` 一起使用，默认值就是 `followWindow`
- `backgroundColor` 的 alpha 在 `transparent: true` 时才按透明通道生效

因此“vibrancy 必须避开 transparent”缺少本次可引用的官方禁令。毛玻璃通常还需要窗口背景能透出系统材质。最终组合应在 Phase 2 实机对照后确定。

### P1-2 退出全屏会重新锁缩放
`winMain/main.ts` 在 macOS `leave-full-screen` 时：

```ts
if (browserWindow?.resizable) {
  browserWindow.setResizable(false)
}
```

定制版打开 `resizable: true` 后，若不改这段逻辑，全屏回来就不能再拖窗口。v2 只写了解绑 `windowSizeList`，没有写这一处。

### P1-3 `windowSizeList` 解绑范围需要写全
已核对：
- 创建窗口时 `getWindowSizeInfo(appState.appSetting['common.windowSizeId'])`
- `winMain/init.ts` 在 `common.windowSizeId` 变更时 `setWindowBounds` 回预设宽高

`shared/browser/widnow.svelte.ts` 里按 `windowSizeList` 改 `document.body` 尺寸的逻辑包在 `VITE_IS_WEB` 分支，桌面端主路径仍是主进程预设尺寸。定稿要求同时处理创建窗口和设置变更两处。

### P1-4 Phase 3 独立 `appId` 试用缺少数据迁移
独立产品名 / `appId` 会使用另一套用户目录。不迁曲库、设置、扩展，试用包就是空客户端，无法“边用边改”。v2 只在身份策略里写了“必要时迁移”，Phase 3 清单没有这一步。

定稿要求：Phase 3 日常试用前必须迁移；不迁移则只作空库对照包。

### P2-1 搜索页未列入过渡入口
官方路由把多条路径指到 `views/Search`。`⌘K` 若只做弹窗、不能落到现有搜索页，找歌路径不完整。定稿将 Search 列入过渡期保留入口。

### P2-2 旧页构建条件未写全
`view-main` 仍依赖 Less、`svelte-preprocess`、`pxtorem`、`vite-plugin-svg-icons`。Phase 2 直连旧页时，`view-custom` 必须继承这些构建条件，并继承 `view-main` 运行时依赖。

---

## 4. 关键证据

### 4.1 `@` 指向 view-main 自身
`packages/view-main/vite.config.js`：

```js
alias: {
  '@': path.join(projectPath, 'src'),
}
```

### 4.2 业务层内部继续走 `@/`
- `packages/view-main/src/plugins/player/index.ts` 从 `@/modules/...` 取状态
- `packages/view-main/src/modules/index.ts` 从 `@/plugins/i18n`、`@/shared/ipc/ipc` 初始化

### 4.3 官方路由仍挂旧页
`packages/view-main/src/plugins/routes.ts` 注册 `/settings`、`/extenstion`、`/online`、`/library` 以及落到 `Search` 的路径。`components/layout/Main.svelte` 通过该路由表挂载页面。

### 4.4 窗口尺寸与全屏回锁
- `winMain/main.ts` 用 `windowSizeList` 创建窗口，macOS 退出全屏后 `setResizable(false)`
- `winMain/init.ts` 监听 `common.windowSizeId` 并强制 `setWindowBounds`

### 4.5 当前窗口默认透明
`winMain/main.ts`：`transparent: !appState.envParams.cmdParams.dt`

---

## 5. 定稿后的阶段口径

| 阶段 | 定稿口径 |
| :--- | :--- |
| Phase 1 | 完整复制 `view-main`，先跑通启动、出声、歌词窗 |
| Phase 2 | 按 `@` / `@custom` / 覆写优先直连；旧页仍可打开；窗口参数实机选定 |
| Phase 3 | 新首页 + 新曲库列表 + `⌘K`；旧设置/扩展/在线/搜索可用；迁移数据后打独立身份试用包 |
| Phase 4 | 按痛点逐页换肤，完成一页再撤一页旧皮 |
| Phase 5 | 决定最终 `appId` 与数据目录，进入长期维护 |

---

## 6. 审核范围与未验证项

已核对：
- v2 计划与 Gemini 复审新增条款
- `view-main` 的 `@` alias、入口、modules 注册、播放器引用、路由表
- 主窗口透明、尺寸、全屏回锁、`windowSizeId` 变更
- Electron `vibrancy` / `visualEffectState` / `transparent` / `backgroundColor` 文档表述

未在本次审核中验证：
- 本机启动、播放、alias 覆写解析的实际打包结果
- vibrancy 与 transparent 三组组合的实机效果
- 官方用户目录到独立 `appId` 目录的具体迁移路径
- 退出全屏后保持可缩放的实机行为

这些未验证项不阻止计划定稿，但必须分别在 Phase 1、Phase 2、Phase 3 验收时补上。

---

## 7. 审核意见落地情况

2026-12-19 已将 [ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md) 更新为定稿 v3：
- 写清 `@`、`@custom`、覆写优先与必须直连的目录
- 过渡期目录改回“新 UI + 仍在使用的旧页面/组件”
- 窗口透明参数改为实机验收，并补上退出全屏后保持可缩放
- Phase 3 增加数据迁移、搜索页与旧功能页验收
- 文档状态改为 **定稿（v3）**
