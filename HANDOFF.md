# HANDOFF — FutureMind Institute

> 🔴 **2026-11-28 补充（先读这段）**：① 2027 年赛斯《个人实相的本质》12 门月度课已上线并开放（PR #26，线上提交 `e4832d9`，master 与 main 现在一致），结构与重跑步骤见 `CLAUDE.md`「2027 赛斯月度课程」。② **下文「让 main 追上 master」的做法已废止**——Mike 直接在 main 上提交，照做会冲掉他的改动；正确上线步骤见 `docs/踩坑记录.md` 第 4 条。③ 未验：没有人用学员/管理员账号在浏览器里实际打开过 2027 课程页；音频只核对了时长，没逐条听。

**同日追加（PR #27，线上 `067dc96`）**：所有月度冥想课（2026+2027）取消「前一天作业 60 分才解锁」，改为日期到了就能看，作业自愿提交。`evaluate-submission` 的链式检查换成日期检查并已部署。⚠️ 部署边缘函数前先 `supabase functions download` 和仓库对一下：这次发现线上比仓库新（9/10 有人直接在线上换成 MiniMax M3，只留在未合并分支 `fix/grading-minimax-fallback`），照仓库旧版部署会把批改退回额度耗尽的 OpenAI。现已同步回仓库。CLAUDE.md 里「链式解锁 / 60 分」的历史条目均已过期。

> 交接时间：2026-09-13 ｜ 上一版：2026-08-03（已归档到 `docs/handover/2026-09-13-仓库迁移到脱离N8N的四轮交接.md`）

## 一、当前状态速览

| 项 | 值 |
|---|---|
| 当前分支 | `master`（本地领先 origin 1 个文档提交 `b1630a5`，**未推**） |
| 线上运行的提交 | `f5bafdf`（内容 = master 的 `5628be1`），生产部署 READY |
| 工作区 | 干净 |
| 线上域名 | `www.futuremind2075.com` / `futuremind2075.com`（同一部署） |
| 本轮产出 | 2 件（手机端导航修复已上线 · 部署链路根因查清并写进文档） |
| 待处理 | 3 项，见第四节 |

## 二、本轮会话做了什么

| # | 事项 | 涉及文件 / 提交 | 验收状态 |
|---|---|---|---|
| 1 | 手机端盖亚浮动按钮挡住「下一天」导航 → 双保险错开 | `components/gaia/GaiaFloatingButton.tsx`、`app/courses/[system_key]/[content_id]/NavigationButtons.tsx`、`LockedNextButton.tsx`；PR #25 / `0d98e2a` | ⚠️ **代码已上线，真机未验** —— 线上 CSS 六个类全部核实存在，但没在手机上实际点过 |
| 2 | 查清「合并进 master 不会自动上生产」的根因 | 见 `docs/踩坑记录.md` 第 2 条 | ✅ 已验（推 main 后生产部署 READY，线上文件已换） |
| 3 | 让 `main` 追上 `master` 以触发生产部署 | `f5bafdf`（两父合并提交，快进推送，未改写历史） | ✅ 已验 |
| 4 | 文档沉淀 | `CLAUDE.md`、`docs/踩坑记录.md`、`docs/决策记录.md` | ✅ |

## 三、系统现在长什么样

**跑起来**：`npm install`（这台新电脑上 `node_modules` 原本不存在）→ `npm run dev`。构建验证用 `npm run build`。

**部署链路（关键，和直觉不一样）**：

```
PR 合并进 master  →  Vercel 只建 Preview（不会上生产！）
                  ↓
        必须再让 main 追上 master
                  ↓
        Vercel 自动建 target=production  →  1~2 分钟后线上生效
```

- 生产 Vercel 项目：`futuremind2075`，在 **Mike Liu 的团队**（`team_LEhQWG6tor4xdTX0xjbBNtpl`），项目 ID `prj_9QJsRhSqToxU77vzGStvzd3qXpcn`
- 同一个 GitHub 仓库还挂着 `future`、`futuremind` 两个废弃 Vercel 项目，别搞混
- **陶子的 Vercel 账号在该团队是 `DEVELOPER` 角色**：只能建 Preview；`vercel promote`、改项目设置、建 Deploy Hook 全部 403
- Vercel CLI token 在 `C:\Users\33683\AppData\Roaming\com.vercel.cli\Data\auth.json`
- GitHub：`master` 有分支保护（必须走 PR），`main` 无保护（可直接推）；推这个仓库前先 `gh auth switch --user Mike1075`

## 四、没解决的问题

1. **🔴 Vercel 生产分支仍是 `main`（根治没做，已拖了 3 个月）**
   - 现象：合并进 master 后线上不更新，每次都要额外推一次 main
   - 复现：合并任意 PR 进 master，等 10 分钟，查 `https://api.vercel.com/v6/deployments?projectId=prj_9QJsRhSqToxU77vzGStvzd3qXpcn&teamId=team_LEhQWG6tor4xdTX0xjbBNtpl`，只会看到 `target=preview`
   - 查到哪了：`link.productionBranch = "main"`。**API 改不动**（403，只有 Owner 能改）。2026-06-29 那轮已确认新版 Vercel UI 把 Production Branch 从 Settings → Git 挪走了，怀疑在 **Settings → Environments → Production 的 Branch Tracking**，但**至今没人去面板确认过**
   - 不影响使用：有绕过办法（推 main），只是每次多一步

2. **⚠️ 本轮改动真机未验**
   - 复现：手机打开任一课程详情页（如 `/courses/listening/<content_id>`），滚到底，点「下一天」箭头
   - 预期：能点中，不会弹出盖亚对话框
   - 没验的原因：课程详情页要登录学员账号，我没有

3. **本地 master 领先 origin 1 个提交未推**
   - `b1630a5`（纯文档）。推它要走 PR（master 有保护），用户没说推

## 五、下一步做什么

1. **让学员/你本人在手机上点一次「下一天」**（问题 2 的复现路径）。点得中 → 把第二节 #1 的 ⚠️ 改成 ✅；还是别扭 → 调 `GaiaFloatingButton.tsx` 的 `bottom-24` 数值
2. **请 Mike 去 Vercel 面板改生产分支**：`futuremind2075` → Settings → Environments → Production → Branch Tracking 改成 `master`。改完验证方法：随便往 master 合一个提交，10 分钟内该项目应出现 `target=production` 的部署。改成功后，本文件第三节的「必须再推 main」那一步就可以删掉
3. **决定本地 `b1630a5` 推不推**（要推就开 PR 进 master）

## 六、新会话必须知道的背景

- **开工先读本文件**。本轮我没读就动手，结果花了几十次工具调用重新查一遍「生产分支是 main」——而这件事 2026-06-23 就写在旧 HANDOFF 里了。详见 `docs/踩坑记录.md` 第 1 条
- **验证线上有没有真的更新，要拉线上文件看内容**，不能只看 Vercel 部署状态、更不能只看「PR 已合并」。方法见 `docs/踩坑记录.md` 第 3 条
- **推别人（Mike1075）的仓库前必须先问用户**；commit 可以自己决定，push 一定先问
- 用户看不懂英文，所有回复/文档/注释一律中文
- 用户的习惯：让他做选择时，把选项做成一句话能拍板的形式；不要把能自己做的事写成一份操作手册甩给他
