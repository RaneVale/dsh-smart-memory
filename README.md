# dsh Smart Memory Plus

**dsh Smart Memory Plus** 是面向 DeepSeek Harness（DSH）的成长型长期记忆与自我进化 host 插件：五轨记忆、技能进化、四轨待办、COI 调度、会话广播 / 搜索 / 评审、提示词、便签、同步、无限画板、书签与全套设置页，15 项功能全部默认开启、可逐个关闭。

```bash
dsh plugin --profile <your-profile> add github:RaneVale/dsh-smart-memory-plus
```

`dsh Smart Memory Plus` 是 `EscapeKarma/dsh-memory-evolve`（上游 `csyangwen/dsh-memory-evolve`）的**完整功能复刻**与品牌化版本：技术标识统一为 `dsh-smart-memory-plus`，显示名称为 `dsh Smart Memory Plus`，面向 **DeepSeek Harness（DSH）0.3.0-rc.1 及以上版本**。

- 显示名称：`dsh Smart Memory Plus`；npm 包名 / 插件 ID / GitHub 仓库名：`dsh-smart-memory-plus`
- 当前版本：`V1.1.0`（`package.json` 中为 `1.1.0`）
- 兼容：`engines.dsh: >=0.3.0-rc.1`，Node.js >= 20
- 形态：DSH Host bundle + Web client bundle（`lib/client.js`），`dsh.bundle.patch` → `cordis.patch.yml`，`dsh plugin add` 后 host 自动注册，**无需手动 insert**
- 依赖：宿主侧仅 Node.js 内置模块，浏览器侧仅 DSH 提供模块；**零运行时依赖**（`esbuild` 仅作 devDependency 用于构建 `lib/client.js`）
- 不修改 DSH 核心代码，不把 token、密钥、本地绝对路径或真实记忆数据提交进仓库

> Compatible with: dsh >=0.3.0-rc.1
>
> Install: `dsh plugin --profile <your-profile> add github:RaneVale/dsh-smart-memory-plus`

## 安装

仓库已公开（public），任何人都可以直接下载、克隆或在插件市场中搜索安装，无需 GitHub 认证。

```bash
# 方式一：从插件市场（GitHub 源）直接安装
dsh plugin --profile <your-profile> add github:RaneVale/dsh-smart-memory-plus

# 方式二：下载源码压缩包（V1.1.0）后本地安装
curl -L -o dsh-smart-memory-plus.zip \
  https://github.com/RaneVale/dsh-smart-memory-plus/archive/refs/tags/V1.1.0.zip
unzip dsh-smart-memory-plus.zip && mv dsh-smart-memory-plus-* dsh-smart-memory-plus
dsh plugin --profile <your-profile> add ./dsh-smart-memory-plus

# 方式三：克隆后本地安装
git clone https://github.com/RaneVale/dsh-smart-memory-plus.git
dsh plugin --profile <your-profile> add ./dsh-smart-memory-plus
```

### 在 DSH 插件市场中搜索并安装

本仓库带有 GitHub topic `dsh-plugin`，并自带一份官方 format 1 索引（[`market/index.json`](./market/index.json)），因此两条市场路径都可直接搜到并一键安装：

**A. 官方「Custom plugin indexes」Discover（推荐）**

1. 打开 DSH Web UI → **Plugins** → 在 **Experimental plugins** 中开启 **Custom plugin indexes**（开启后 Plugins 页出现 **Discover** 标签）。
2. 进入 **Discover** → **Add index source**，填入本插件的索引地址（两处等价，任选其一）：
   - `https://cdn.jsdelivr.net/gh/RaneVale/dsh-smart-memory-plus@main/market/index.json`
   - `https://ranevale.github.io/dsh-smart-memory-plus/market/index.json`（GitHub Pages 镜像）
3. 在 Discover 搜索 `dsh Smart Memory Plus`（或 `smart memory`、`memory`），打开卡片 → **Install** → 确认版本与来源（Git 仓库 + 固定 commit）→ 自动完成 `dsh plugin add`。

索引文件由 `@deepseek-ai/dsh-plugin-market-index` 官方校验器验证通过（`npm run validate:market`），格式为 format 1，版本来源为固定 commit 的 `git` 源（`git+https://github.com/RaneVale/dsh-smart-memory-plus.git#<commit>`）。

**B. 社区插件市场插件（自动收录 `dsh-plugin` topic）**

安装任一带市场界面的插件后，在设置页的市场中搜索 `dsh Smart Memory Plus` 即可一键安装（CI 定时扫描 topic，新仓库最长约 2 小时进入索引）：

```bash
# 二选一安装市场本体（以 web profile 为例）
dsh plugin --profile web add github:bradeGithub/DSH-Plugins-Marketplace
dsh plugin --profile web add github:AwesomeHou/dsh-plugin-marketplace
```

**C. 目录站点**

旧名称 `RaneVale/dsh-smart-memory` 曾提交到 `deepseekplugin.org` 插件目录并被接受；本次更名为 `RaneVale/dsh-smart-memory-plus` 后，该站索引刷新后可按新名称搜索 `dsh Smart Memory Plus` 或 `RaneVale/dsh-smart-memory-plus` 找到；`dshbazaar.io` 等按 `dsh-plugin` topic 每日扫描的目录会在下一次扫描后按新名称收录。

> **npm 说明**：旧 npm 包名 `dsh-smart-memory` 已被第三方作者占用（非本项目）；新包名 `dsh-smart-memory-plus` 目前未被占用。本项目默认**不发布 npm 包**，市场与目录统一使用 GitHub 源（索引中为固定 commit 的 `git` 源）。仓库已提交预构建的 `lib/client.js`，从 Git 源安装**不需要** `allowBuilds` 构建许可，装完即用。
>
> 若后续需要 npm 安装形态，可直接以 `dsh-smart-memory-plus` 发布（如需改包名仍须同步 `package.json` 的 `name` 与 `cordis.patch.yml` 引用）。

`dsh plugin add` 会自动应用包内 `cordis.patch.yml`（插入 `id: dsh-smart-memory-plus`、`name: 'dsh-smart-memory-plus'` 一行）并按 `dsh.client` 清单加载 `lib/client.js`。重启该 profile 后即可在 Web UI「设置 → dsh Smart Memory Plus」看到配置与功能开关。

校验组合树：

```bash
dsh --profile <your-profile> --dump-config
```

构建 Web client（仅开发时需要）：

```bash
npm install        # 安装 devDependency esbuild
npm run build      # 生成 lib/client.js
npm run check && npm test
```

## 配置

基础配置项（均可写在 profile 的 `cordis.patch.yml` 中对应 `config:` 下）：

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `memoryDir` | `$DSH_HOME/memories`（默认 `~/.dsh/memories`） | 记忆与功能模块数据根目录 |
| `reviewInterval` | `10` | 回合内自我审查间隔（轮） |
| `reviewMode` | `suggest` | `suggest` = 通过 `memory_suggest` 提交建议待用户确认；`auto` = 直接写入 |
| `keyBranchFilter` | `true` | `key` 轨按当前 git 分支过滤注入；非 git 仓库全部注入 |
| `trustedHosts` | `[]` | HTTP 同源校验额外可信主机白名单，留空 = 仅本机回环 |
| `features` | 15 项全 `true` | 统一功能开关对象（见下） |
| `scratchEnabled` | `true` | 临时便签模块开关 |
| `skillManagerEnabled` | `true` | 技能管理器工具开关 |

完整配置项与运行时键见 `lib/index.js` 的 `DEFAULTS` 与 `RUNTIME_KEYS`。

## 功能索引（15 项，全部默认开启）

| # | 功能 | 说明 |
| --- | --- | --- |
| 1 | 五轨记忆 | `user`（用户档案）、`memory`（全局事实）、`key`（项目关键记忆）、`project`（项目日志）、`daily`（今日日志）。`user`/`memory`/`key` 走“建议-确认”写入，`project`/`daily` 每回合主动写入无需确认 |
| 2 | git 分支感知 | `key` 记忆支持 `[branch:…]` 标记，当前分支名随 `key` 轨注入；非 git 仓库退化为全部注入 |
| 3 | 回合内自我审查 | 每 `reviewInterval` 轮静默审查，通过 `memory_suggest` 提交建议，用户确认后生效 |
| 4 | 技能自我进化与技能管理器 | 反复踩坑的方法论固化为可复用技能，`skill_manage` 负责浏览、搜索、启用/禁用、编辑 |
| 5 | 四轨待办 | 生活/工作/项目/每日四轨结构化待办，支持重要紧急、截止日期与到期提醒（`dtodo`） |
| 6 | COI 调度 | `de_coi` / `de_coi_*`，内置 `kimi` / `codex` / `grok` / `hermes` 适配器，后台进程化、实时日志流、会话恢复、完成自动沉淀记忆 |
| 7 | 会话广播 | `de_broadcast`，一对一 / 一对多 / 房间 / 项目群消息投递，`wake: true` 可唤醒 idle 接收方 |
| 8 | 会话搜索 | `de_session_search`，搜索本机其他 AI 工具历史会话，当前支持 Codex 的 `~/.codex/sessions` |
| 9 | 提示词管理器 | 可复用提示词库，支持注入与搜索（`de_prompts` + 「提示词」Tab） |
| 10 | 临时信息便签 | 「临时信息」Tab，自由 Markdown 暂存至 `<memoryDir>/scratch.md`，重启不丢、不注入上下文 |
| 11 | 记忆同步 | 通过 Git 远端对账，每项目专属分支 `dsh-shared/<项目身份>`，支持全局记忆同步；push 需用户显式触发 |
| 12 | 无限画板 | 「画板」Tab + `de_canvas`，文件/文本/图片卡片与便签集中到无限画布 |
| 13 | 会话书签 | 每轮星标、书签列表可搜索、一键跳回；纯 UI + 宿主 API，不注册 AI 工具 |
| 14 | 会话评审（Advisor） | 每个会话挂独立评审员，每轮实时评审并可在悬浮面板交互 |
| 15 | 模型设置 / Web UI 设置 / dsh Smart Memory Plus 设置 | 配置面板覆盖所有功能开关与参数（`de_models`、UI 增强、设置 Tab） |

## 统一功能开关

在 Web UI「设置 → dsh Smart Memory Plus → 配置」顶部有 **「统一功能开关」** 区域，15 个布尔开关全部默认 `true`，可单独关闭并保存：

`fiveTrackMemory`、`gitBranchAware`、`inTurnSelfReview`、`skillManager`、`fourTrackTodo`、`coiDispatch`、`sessionBroadcast`、`sessionSearch`、`promptManager`、`scratchNotes`、`memorySync`、`infiniteCanvas`、`sessionBookmarks`、`sessionAdvisor`、`modelAndUiSettings`

关闭任一开关后对应模块的工具、Tab、注入与定时行为立即退出；保存至 `plugin-state.json`，重启不丢。**例外**：记忆注入快照遵循会话快照规则，已注入快照不因会话中途写入而变，下个会话或 `memory` 工具 `action=refresh` 生效。

依赖外部条件的功能默认开启但运行时优雅降级：

- **COI 调度**：未配置或未安装外部 CLI 代理时返回清晰提示，不阻塞插件加载。
- **记忆同步**：未配置共享记忆仓库时提示未配置，不自动创建远端。
- **会话搜索**：未发现 `~/.codex/sessions` 时返回 `count: 0` 及说明 `note`。

## 记忆工具

主工具 `memory`（`action` + `target`），覆盖全部必需操作：

| action | 说明 |
| --- | --- |
| `add` | 追加记忆（支持 `summary`、`branches`、`feedback`、`force`） |
| `replace` | 替换记忆；`markSuperseded: true` 时旧条目保留为删除线并标注「已取代」，新条目记录 `[取代:<id>]` |
| `remove` | 删除记忆 |
| `list` / `expand` | 查看条目列表 / 按 ID 取全文 |
| `merge` | 按 `matches` 把多条零散记忆合并为一条精炼结论并保留来源 |
| `refresh` | 刷新注入快照 |
| `export` | 把记忆目录序列化为单个 JSON 文件（`outputPath` 绝对路径） |
| `import` | 先备份当前记忆目录，再还原并重建 `index.md` 与注入快照 |
| `archive` | 归档条目到 `ARCHIVE.md` 等归档文件，归档条目不注入上下文 |
| `unarchive` | 取消归档，恢复条目到主轨 |
| `recall` | 按关键词在 `USER.md`、`MEMORY.md` 中返回完整条目；`includeArchived: true` 可搜归档 |
| `retag` | 修改条目标签/摘要 |

**敏感词写入拦截**：`add` / `replace` / `merge` 写入前对 `password`、`passwd`、`token`、`api[_-]?key`、`secret`、`sk-`、`BEGIN PRIVATE KEY` 做正则检查，默认拒绝写入并返回命中规则；仅显式传入 `force: true` 时允许写入并提示。

## 导出 / 导入用法

让 Agent 调用：

```text
请调用 memory，action=export，target=memory，outputPath=<绝对路径>/smart-memory-backup.json
请调用 memory，action=import，target=memory，filePath=<绝对路径>/smart-memory-backup.json
```

导出 JSON 使用相对文件名与文本内容，不含绝对路径、token 或密钥：

```json
{
  "format": "dsh-smart-memory-plus-export",
  "pluginId": "dsh-smart-memory-plus",
  "version": "V1.1.0",
  "exportedAt": "2026-12-26T12:00:00.000Z",
  "files": { "MEMORY.md": "...", "USER.md": "...", "index.md": "..." }
}
```

导入前会把当前记忆目录备份到 `<memoryDir>/../.dsh-smart-memory-plus-backups/<时间戳>/`，随后还原、重建 `index.md` 并刷新注入快照。

## 安全边界

- 所有 HTTP 路由（`ctx.webServer.register`）显式声明 `auth: 'required'`
- 同源守卫、写操作要求 `application/json`、`Sec-Fetch-Site` 与 `Origin`/`Host` 检查、非本机访问默认拒绝（`lib/http-guard.js`）
- 敏感路径（`.ssh`、`.aws`、`.env`、`*.pem`、`*.key` 等）的外发操作永久拒绝
- 记忆写入敏感词拦截与提示注入威胁扫描

## 版本号说明

- 版本格式：`Vx.x.x`，初始版本 `V1.0.0`（`package.json` 中为合法 semver `1.0.0`）
- 小改动只改第三位：`V1.0.0 → V1.0.1`；大改动改第二位、第三位归零：`V1.0.0 → V1.1.0`；未明确要求不改第一位
- 每次版本变更同步更新：`package.json` 的 `version`、本 README 的版本说明、Git tag（如 `V1.0.0`）
- 提交信息注明版本号，例如：`feat: initial dsh-smart-memory-plus V1.0.0 (full replica of dsh-memory-evolve)`
- 发布新版本时同步市场索引：先提交代码拿到 commit SHA，再执行 `node scripts/update-market-index.mjs --commit <SHA>` 追加版本条目，运行 `npm run validate:market` 校验后提交 `market/index.json`，并打同名 tag（`Vx.x.x`）。

### 版本记录

- **`V1.1.0`**：全量更名为 `dsh Smart Memory Plus` / `dsh-smart-memory-plus`（包名、插件 ID、显示名、仓库名、市场索引、导出格式与脚本同步）；按大改规则二位 +1、三位归零。功能与 15 项开关保持不变；旧仓库 `RaneVale/dsh-smart-memory` 由 GitHub 自动重定向到新仓库。
- **`V1.0.2`**：发布到 DSH 插件市场。仓库补齐 `dsh-plugin` 等 GitHub topics 与市场化描述；新增官方 format 1 市场索引 [`market/index.json`](./market/index.json)（`npm run validate:market` 用官方校验器验证）与内联 SVG 图标，可加入官方 Discover；README 增加市场搜索/安装章节与 `Compatible with` 声明。功能无变化。
- **`V1.0.1`**：修复统一功能开关不生效。`features.<开关> = false` 现在会在启动时与运行时都写入对应模块的底层开关（工具注销、路由移除、后台任务停止），15 个开关全部生效；同时修复 `memory_refresh` 提示文案里版本号重复 `VV1.0.0` 的问题。
- **`V1.0.0`**：首个公开版本，复刻 `EscapeKarma/dsh-memory-evolve` 全部 15 项功能，全部默认开启，新增设置页统一功能开关、`memory` 工具扩展动作（`merge` / `recall` / `export` / `import` / `unarchive` / `markSuperseded` / 敏感词拦截 + `force`）与「临时信息」便签。

## 归属与许可证

基于 [EscapeKarma/dsh-memory-evolve](https://github.com/EscapeKarma/dsh-memory-evolve) 复刻并品牌化，上游为 [csyangwen/dsh-memory-evolve](https://github.com/csyangwen/dsh-memory-evolve)。保留 MIT 许可证与 [NOTICE](./NOTICE) 归属声明；本仓库遵循 [LICENSE](./LICENSE)（MIT）。
