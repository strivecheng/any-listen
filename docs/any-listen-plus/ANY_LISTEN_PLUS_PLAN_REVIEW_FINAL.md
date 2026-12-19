# Any-Listen Plus 计划终审记录

> 审核对象：[ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md) 定稿候选 v3.1（Gemini 收口版）  
> 审核日期：2026-12-19  
> 对照基线：[any-listen/any-listen](https://github.com/any-listen/any-listen) `dev` 分支，desktop `0.11.0-beta.1`  
> 前序记录：[ANY_LISTEN_PLUS_PLAN_REVIEW.md](./ANY_LISTEN_PLUS_PLAN_REVIEW.md)、[ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_GEMINI.md)、[ANY_LISTEN_PLUS_PLAN_REVIEW_V3.md](./ANY_LISTEN_PLUS_PLAN_REVIEW_V3.md)  
> 审核方式：核对 v3.1 是否回退既有架构结论，并检查 Phase 2 实施顺序与跨包编译配置是否足以开工。本次仍未在本机克隆并完整编译该仓库。  
> 后续处理：同日已按本记录将计划修订为 **定稿 v3.2**。

---

## 1. 总体结论

**v3.1 可以开工，但开工范围是 Phase 0 / Phase 1。** 它没有把前几轮已经纠正的架构问题改回去，并补上了路径映射回退条件和更严的试用验收。

v3.1 仍有两处应在进入 Phase 2 前写清的缺口：
1. Phase 2 清单在路径映射尚未验收时就删除副本，与回退条款冲突
2. 跨包编译未写明继承 `tsconfig.json` / `svelte.config.js`

这两处已写入 v3.2。补齐后，计划维持定稿，可按 Phase 0 / Phase 1 开工。

---

## 2. 对 v3.1 的采纳情况

| v3.1 内容 | 终审结论 |
| :--- | :--- |
| 保留 v3 的 `@` / `@custom` / 覆写优先规则 | 采纳，未回退 |
| 过渡期继续保留旧设置、扩展、在线、搜索、播放详情 | 采纳，未回退 |
| 窗口透明参数改为实机验收 | 采纳，未回退 |
| 退出全屏后保持可缩放 | 采纳，未回退 |
| Phase 3 试用前迁移数据 | 采纳，未回退 |
| Phase 2 增加冷启动、IPC、播放、歌词、曲库、HMR、生产打包验收 | 采纳 |
| 路径映射失败则回退到最小副本 | 采纳方向；实施顺序需改成先验证再删副本 |
| Phase 3 打包成功不等于可日常使用 | 采纳 |

---

## 3. 问题清单

### P1-1 Phase 2 先删副本，失败时会拆掉已跑通的复制版
v3.1 Phase 2 清单顺序是：
1. 配置路径映射
2. 删除未覆写的业务与旧 UI 副本
3. 最后才在验收里要求跑通冷启动、IPC、播放、HMR、生产打包

同时 2.3 节回退条款要求失败时“保留最小业务副本”。如果第 2 步已经删完，回退时副本已经不在。

定稿要求：Phase 1 副本保留到路径映射验收通过；验证失败则回退，不删除副本。

### P1-2 跨包编译配置写不全
已核对的上游事实：
- `packages/view-main/tsconfig.json` 中 `"@/*": ["./src/*"]`，相对的是 `view-main` 本包
- `packages/view-main/svelte.config.js` 将 `tsconfigFile` 和 Less mixin 路径写到 `view-main`
- `view-main` 使用 worker 与播放器 AudioWorklet 资源

v3.1 已要求继承 Less、`pxtorem`、SVG 插件和 desktop HTML 注入，但没有写 `tsconfig` / `svelte.config`。Phase 2 直连后，可能出现开发服务器能开、类型检查或生产打包失败。

定稿要求：把这两份配置和 Worker / AudioWorklet 路径列入必须继承项。

### P2-1 “超过 1 个开发日就回退”偏紧
第一次做 Vite 跨包映射时，一天不够作为硬门槛。v3.2 改为按验收项是否通过决定是否回退。

### P2-2 ChatGPT 复审记录未入库
v3.1 文首写吸纳了 ChatGPT 复审意见，但工作目录中没有对应审核文件。这不影响 Phase 1，后续若需追溯应补存原文。

---

## 4. 开工口径

| 阶段 | 终审口径 |
| :--- | :--- |
| Phase 0 | 可以开始做视觉原型 |
| Phase 1 | 可以开始复制 `view-main` 并跑通播放、IPC、歌词窗 |
| Phase 2 | 按 v3.2：先继承配置并验证路径映射，通过后再删副本 |
| Phase 3 及以后 | 仍按原验收门槛执行 |

未在本次终审中验证：本机启动、跨包编译、生产打包、数据迁移路径。这些分别放到 Phase 1、Phase 2、Phase 3 实机验收。

---

## 5. 审核意见落地情况

2026-12-19 已将 [ANY_LISTEN_PLUS_PLAN.md](./ANY_LISTEN_PLUS_PLAN.md) 更新为定稿 v3.2：
- Phase 2 改为先验证路径映射，再删除未覆写副本
- 构建继承清单补上 `tsconfig.json`、`svelte.config.js`、Worker / AudioWorklet 路径
- 回退条件改为按验收项判断，并与“先验证再删副本”对齐
- 文档状态改为 **定稿（v3.2，可开工 Phase 0 / Phase 1）**
