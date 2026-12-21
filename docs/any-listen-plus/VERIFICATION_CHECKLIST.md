# Any-Listen Plus — 自主开发完成记录与回归验收清单

> 生成时间：2026-12-20  
> 仓库与分支：`/Users/strive/AIProject/any-listen`（分支 `custom/macos-ui`）  
> 目标：记录用户外出期间自主完成的全部 Phase 4 & Phase 5 收口开发、自主决策依据，以及回来后可直接发给 Antigravity 执行的端到端验收清单。

---

## 一、自主决策记录（已做判断与依据）

| 编号 | 决策项 | 自主决策结果 | 决策依据 |
| :--- | :--- | :--- | :--- |
| D-01 | 独立并存版应用身份 | `appId`: `cn.toside.anylisten.desktop.plus`<br>`productName`: `Any Listen Plus`<br>`extraMetadata.name`: `any-listen-plus`<br>URL Scheme: `anylisten-plus://` | 与官方 `any-listen.app`（`cn.toside.anylisten.desktop`）在 `/Applications` 和 `~/Library/Application Support/` 完全隔离，避免覆盖官方版本或损坏官方 SQLite 数据库；同时保留官方 `UI_TARGET` 未设置时的 100% 原样打包行为。 |
| D-02 | macOS 试用打包产物精简 | `UI_TARGET=custom` 时仅生成 `.dmg`（跳过用于自动更新的 `.zip`） | 定制版已禁用官方自动更新，跳过 `.zip` 可显著缩短本地打包耗时；官方打包仍保持 `['dmg', 'zip']`。 |
| D-03 | 次要页面（设置 / 扩展 / 在线）换肤策略 | 采用非侵入式 `secondary-pages.css`（卡片分组、圆角控件、轻盈 Tab、统一滚动条）覆盖，不物理复制上游表单/扩展/在线逻辑 | 严格遵循 v3.3 方案“业务直连防漂移”原则：既实现全站 macOS HIG 视觉统一，又确保未来 `git merge upstream/dev` 时设置/扩展/在线页零冲突自动继承上游更新。 |
| D-04 | 曲库列表搜索条遮挡修复 | 通过 `#view:has(.alp-list-hero) > .search` 将 Portal 搜索条精确定位到 `top: 194px` 并美化为毛玻璃圆角卡片 | 上游 `SearchList.svelte` 使用 `<Portal to="#view">` 直接挂在 `#view` 下，CSS `:has()` 方案无需覆写 `SearchList.svelte` 即可精准避开 `187px` 高度的头图。 |
| D-05 | 听歌统计数据存储与重置安全 | 保持纯本地 `localStorage`（`anylisten_plus_play_logs_v1`），新增「今年」统计周期、连续听歌天数、JSON 导出以及**内联二次确认**清空按钮（不用阻塞式 `window.confirm`） | 不改上游 SQLite 表结构，避免迁移冲突；内联二次确认更符合 macOS 原生交互且不会在 Electron 环境下触发原生弹窗焦态异常。 |
| D-06 | 全局 macOS 快捷键 | 补齐 `⌘,`（偏好设置）、`⌘1`（首页）、`⌘2`（听歌统计）、`Space`（播放/暂停，自动避开输入框/按钮焦态）、`⌘K`（全局 Spotlight 搜索）、`Esc`（关闭播放详情/搜索弹窗） | 严格遵循 macOS HIG 标准快捷键习惯，且不拦截用户在搜索框、表单中的正常输入。 |
| D-07 | 官方数据迁移方式 | 提供独立安全脚本 `docs/any-listen-plus/migrate-official-data.sh`（支持 `--dry-run` 预览与目标目录自动备份），不自动改动用户数据目录 | 数据迁移属于高影响本地文件操作，脚本化 + `--dry-run` + 自动时间戳备份最安全，由用户回来后按需执行。 |

---

## 二、已完成的全部开发模块与文件清单

### 1. Phase 1–3（已通过 Antigravity 真机验收）
- 工程接入与路径映射：`packages/view-custom/vite.config.js`、`svelte.config.js`、`tsconfig.json`、`packages/shared/common/constants.ts`、`packages/shared/scripts/bundler/*`、`packages/desktop/src/renderer/winMain/main.ts` & `init.ts`
- macOS 三段式外壳与深浅双色变量：`Sidebar.svelte`、`StickyHeader.svelte`、`FloatingPlayBar.svelte`、`CustomLayout.svelte`、`tokens.css`
- 首页、听歌日志与 `⌘K` 全局命令面板：`views/Home.svelte`、`bridge/stats.ts`、`components/ui/CommandPalette.svelte`、`plugins/routes.ts`

### 2. Phase 4（全部代码已落盘）
- **macOS HIG 曲库列表页**：
  - `packages/view-custom/src/components/common/MusicList/Header.svelte`（148×148 圆角头图 + 类型徽章 + 胶囊主次按钮 + 工具栏图标）
  - `packages/view-custom/src/components/common/MusicList/MusicList.svelte`（圆角悬停行、`$state.snapshot` IPC 防护）
  - `packages/view-custom/src/styles/tokens.css`（新增 `#view:has(.alp-list-hero) > .search` 定位到 `top: 194px` + 毛玻璃卡片样式）
- **沉浸式播放详情页（已通过 Antigravity 真机验收）**：
  - `packages/view-custom/src/components/layout/PlayDetail/index.svelte`（动态封面流体氛围背景、黑胶/封面双模式切换、渐隐逐行歌词、毛玻璃控制甲板、`Esc` 关闭）
- **完整「听歌统计」详情页（升级完成）**：
  - `packages/view-custom/src/bridge/stats.ts`（新增 `year` 年度周期、`consecutiveStreakDays` 连续听歌天数、`exportPlayLogsJson()`、`RecommendationMode` 推荐偏好权重）
  - `packages/view-custom/src/views/Stats.svelte`（`近 7 天 / 近 30 天 / 今年 / 全部`、连续天数展示、`导出 JSON`、二次确认 `清空记录`）
- **首页「为你推荐」进阶版 & 顶栏快捷入口**：
  - `packages/view-custom/src/views/Home.svelte`（新增 `综合 / 偏爱 / 遗珠` 推荐权重切换 + `换一批` + `本月听歌脉搏 → 查看详情 →`）
  - `packages/view-custom/src/components/layout/StickyHeader.svelte`（顶栏右侧新增「听歌统计 (`⌘2`)」快捷图标）
- **全局 macOS 快捷键**：
  - `packages/view-custom/src/components/layout/CustomLayout.svelte`（`⌘,`、`⌘1`、`⌘2`、`Space`）
- **次要页面（设置 / 扩展 / 在线）macOS HIG 视觉统一**：
  - `packages/view-custom/src/styles/secondary-pages.css` 并在 `packages/view-custom/src/main.ts` 引入

### 3. Phase 5（打包配置与数据迁移脚本已落盘）
- `packages/desktop/build-config/build-pack.cjs`（`UI_TARGET=custom` 独立 `appId` / `productName` / `extraMetadata.name` / URL Scheme / 清空官方 publish）
- `packages/desktop/build-config/build-after-pack.cjs`（macOS 多语言 `InfoPlist.strings` 同步使用 `Any Listen Plus`）
- `package.json`（新增 `pnpm pack:custom:mac:arm64` 一键打包命令）
- `docs/any-listen-plus/migrate-official-data.sh`（官方数据目录到 Plus 目录的安全迁移脚本，含 `--dry-run` 与自动备份）

---

## 三、待验证清单（回来后直接发给 Antigravity 跑整轮终验）

> 注意：最后一批收口改动写完时你的 Mac 进入休眠断开了连接，因此最后一次 `svelte-check` 与生产构建需要在 Mac 唤醒后由 Antigravity 或终端一并跑完。

可直接复制下面这段指令交给 Antigravity 一次性验收全部新增项 + 打包：

```text
请在 /Users/strive/AIProject/any-listen（分支 custom/macos-ui）下对本次最终收口开发进行全量真机验收并输出报告与关键截图：

0. 类型检查预检：
   - 在 packages/view-custom 下运行 ./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json，确认 view-custom/src 零错误零警告。

1. 启动与控制台检查：
   - 运行 pnpm dev:custom，确认冷启动无报错，渲染进程 console.error 为 0。

2. 曲库列表搜索条定位复测（重点回归）：
   - 进入「最近播放」（#/library?id=last_played），点击右侧「查找曲目」搜索图标并截图。
   - 测量并确认展开后的毛玻璃搜索条位于 148x148 头图下方（top >= 220px），与头图零重叠，且输入关键字可正常筛选与按 Esc 关闭。

3. 首页「为你推荐」进阶版 & 顶栏统计入口验证：
   - 回到首页（#/），验证「为你推荐」右侧出现「综合 / 偏爱 / 遗珠」权重切换胶囊与「换一批」按钮；依次切换三种模式确认推荐列表动态变化且无报错。
   - 点击顶栏右侧新增的柱状图图标（听歌统计），确认可跳转至 #/stats。

4. 听歌统计详情页升级项验证（#/stats）：
   - 确认周期切换包含「近 7 天 / 近 30 天 / 今年 / 全部」4 项，依次切换均正常刷新无报错。
   - 确认第 4 张 KPI 卡显示「活跃与连续听歌」及「连续 X 天」。
   - 验证右上角存在「导出 JSON」与「清空记录」按钮（注：请仅验证点击一次「清空记录」后文案变为「确认清空？」再失焦复位，不要真正清空本地记录）。

5. 全局 macOS 快捷键验证：
   - 按 Meta+,（⌘,）确认跳转至偏好设置（#/settings）；
   - 按 Meta+2（⌘2）确认跳转至听歌统计（#/stats）；
   - 按 Meta+1（⌘1）确认回到首页（#/）；
   - 在非输入态按 Space，确认可切换播放/暂停状态；在搜索框聚焦时按 Space 不会误触发暂停。

6. 次要页面（偏好设置 & 扩展管理）macOS HIG 视觉对齐验证：
   - 分别切换到 #/settings 与 #/extenstion 并截图，确认顶部 Tab 栏、圆角分组卡片（.settings-item）、标题左红条与圆角按钮在当前系统主题下排版整洁、对比度清晰，无样式错乱。

7. 独立 appId 试用版 macOS ARM64 DMG 打包验证：
   - 运行 pnpm pack:custom:mac:arm64，确认退出码为 0。
   - 检查 build/ 目录生成的 .dmg 文件路径与大小，并校验解包产物 Any Listen Plus.app/Contents/Info.plist：
     - CFBundleIdentifier === "cn.toside.anylisten.desktop.plus"
     - CFBundleDisplayName === "Any Listen Plus"
```

---

## 四、肉眼快速抽检与日常启用步骤（你回来后 2 分钟搞定）

1. **肉眼扫一眼原生窗口层**：检查 macOS 真实侧栏毛玻璃透出效果、窗口圆角阴影，以及红绿灯三点与侧栏顶部的对齐感。
2. **安装并存试用版**：打开 `build/Any Listen Plus-0.11.0-beta.1-mac_arm64.dmg`，把 `Any Listen Plus.app` 拖进 `/Applications`。首次打开若遇未公证拦截，终端跑一次：
   ```bash
   xattr -cr "/Applications/Any Listen Plus.app"
   ```
3. **（可选）迁移官方曲库与设置**：如果想让并存版直接继承官方版曲库、歌单、设置和扩展，先预览再执行：
   ```bash
   bash docs/any-listen-plus/migrate-official-data.sh --dry-run
   bash docs/any-listen-plus/migrate-official-data.sh
   ```
4. **提交里程碑代码**：验收通过后在终端执行 `git status` 检查变更，打一个清晰的 commit 留档。
