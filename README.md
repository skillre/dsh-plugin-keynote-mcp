# @skillre/dsh-plugin-keynote-mcp

> 状态：experimental

把 DSH 接到本机 Keynote 自带的 MCP 服务（`http://127.0.0.1:8866/mcp`），让智能体用自然语言读取和修改当前打开的演示文稿——幻灯片、文本、表格、形状、图片和演讲者备注。

[English](README.en.md)

## 这是什么

本包是一个**纯 composition（组合型）Bundle**，自身不含业务逻辑，也不启动任何进程。
它做的唯一一件事，是在 profile 里插入两行：

| Row ID | 包 | 作用 |
|---|---|---|
| `skillre-keynote-mcp` | `@skillre/dsh-plugin-keynote-mcp`（本包） | 让插件管理器能归属、禁用、卸载整个 bundle |
| `skillre-keynote-mcp-server` | `@deepseek-ai/dsh-mcp-client` | 连接 Keynote 的 MCP 服务，注册 `mcp__keynote__<tool>` 工具 |

`src/index.ts` 的 `apply()` 是空实现，这是**有意设计**，不是未完成的占位代码：MCP 连接由
`cordis.patch.yml` 里的 row 拥有，它的配置在组合后的 profile 里可见可改。如果这里再 `mount()`
一次，`keynote` 这个 serverName 会被预留两次，加载直接失败。

所以本仓库的"业务实现"就是那个 patch 文件本身。改动它等价于改插件行为。

## 前置条件

**Keynote 必须在本机运行，并且它的 MCP 服务在 `127.0.0.1:8866` 上监听。**

Keynote 自己提供这个 HTTP 端点，插件不负责启动它。Keynote 关闭时：

- DSH **照常启动**，不会因此中断（`failOnStartupError: false`）；
- `mcp__keynote__*` 工具暂时不可用；
- Keynote 重新打开后，客户端会自动重连，工具自动出现。

## 安装

**由用户**在 DSH Desktop Client 或 Web UI 的 **Plugins/插件管理** 界面里选择来源并确认安装。
开发者或 agent 不代替用户在 profile 中安装。

发布后输入 npm 包名（推荐，见下节「更新」）：

```
@skillre/dsh-plugin-keynote-mcp@<version>
```

未发布时可提供已构建 `.tgz` 的**绝对路径**，但必须先核实目标管理器接受该来源且包可安装。
GitHub 仓库 URL 只在管理器支持、仓库有安全且自包含的 `prepare` 构建并经验证后才可列为来源。

## 更新（必须可用）

本插件的**唯一交付渠道是 npm registry**。原因不是偏好，而是 DSH 的原地更新能力只对
「以自己包名保存的 registry spec」安装的 bundle 生效：

- 从 `github:` / `git+` / 本地目录 / tarball 安装的插件，详情页**不会出现「版本」区块**，
  只能卸载后重装；
- 从 npm 包名安装的插件，详情页会出现 **「版本 / Versions」** 区块，可查看新版本并**一键原地更新**，
  失败会自动回装原版本。

因此发布前必须确认：

| 要求 | 说明 |
|---|---|
| 已发布到 npm | 包名 `@skillre/dsh-plugin-keynote-mcp`，从 `0.1.0` 起独立 SemVer |
| `publishConfig.access: "public"` | scoped 包缺它会被 npm 拒绝发布 |
| 不设 `private: true` | 否则永远无法发布 |
| `cordis.patch.yml` 不含受保护的插件管理行 | 否则 bundle 不可移除，连带失去更新能力 |
| `engines.dsh` 覆盖真实挂载的 DSH 行 | 否则更新目标会被判 `incompatible-version` |

`npm run check` 会校验仓库侧的全部条件（fleet 的 update-readiness 审计）。
剩下的一步是用户动作：在 **Plugins** 里输入 npm 包名安装，而不是 GitHub URL。

## 配置

**本插件没有用户可配的 Config。** 连接参数写在 `cordis.patch.yml` 里，随包发布：

| 字段 | 值 | 为什么 |
|---|---|---|
| `serverName` | `keynote` | 决定工具名 `mcp__keynote__<tool>`；改名会让历史会话里的工具调用失效 |
| `transport` | `streamable-http` | Keynote 提供的是 Streamable HTTP 端点，不是 stdio |
| `url` | `http://127.0.0.1:8866/mcp` | Keynote 自带的 loopback 端点 |
| `maxInstructionBytes` | `131072` | Keynote 服务端会下发约 36 KB 的 instructions，32,768 的默认值会直接拒绝连接 |
| `failOnStartupError` | `false` | Keynote 没开时不能让整个 harness 启动失败 |

要改这些值，编辑 `cordis.patch.yml` 并重新打包发布——不要在用户 profile 里手改，那会让
包内容和实际行为分叉。

## 兼容性

| DSH 版本 | 结果 | 验证日期 | 说明 |
|---|---|---|---|
| 0.2.3-alpha.3 | passed | 2026-12-03 | 隔离 profile + 打包 tarball：`--dump-config` 两行正确组合，有界启动通过 |

机器可读证据记录在 `compatibility.json`。上面的记录来自一次**真实挂载测试**：

1. `npm pack` 生成最终 tarball；
2. 用独立 `DSH_HOME` 创建隔离、可丢弃的 profile，安装该 tarball（不是源码链接）；
3. `--dump-config` 确认 `skillre-keynote-mcp` 与 `skillre-keynote-mcp-server` 两行及完整 config 正确组合；
4. 有界真实启动，确认系统提示里出现 `MCP resource servers ... ["keynote"]`，即该 row 已挂载，
   且 Keynote 未运行时启动仍然成功；
5. 卸载测试 bundle 并核对依赖与 bundle 选择已移除，再删除隔离 profile。

`engines.dsh` 的范围用 DSH 的 `includePrerelease` 语义判定，因此 `>=0.2.2-rc.5 <0.3.0`
同时接受 `0.2.2-rc.5` 与 `0.2.3-alpha.3`。Peer range 本身不是兼容性证据。

## 显示元数据

DSH 读取插件卡片信息时**不激活插件**，所以这些资源必须随包发布：

- `locale/en.json`（必需）与 `locale/zh.json`，内容形如 `{"meta": {"title": "...", "description": "..."}}`。
  它经 Node ESM resolver 解析，因此 `exports` 必须声明 `"./locale/*.json"`；缺这一条会抛
  `ERR_PACKAGE_PATH_NOT_EXPORTED`，而 DSH 会**静默吞掉**该错误，卡片退化成裸包名 —— 没有任何地方会报错。
- `icon`：顶层字段，指向包内相对路径的 SVG/PNG/JPEG/WebP，不超过 256 KiB，且 `files` 必须覆盖它。

`package.json#dsh.manifestVersion` 为 `1`。

### 详情页预览图

插件详情页**不显示 README**，而是显示 `locale/<lang>.json` 的 `meta.detail` 指向的一篇文档，
那篇文档里**只有一张图**。三层的分工：

| 层 | 文件 | 内容 |
|---|---|---|
| 卡片标题/副标题 | `locale/en.json`、`locale/zh.json` 的 `meta.title` / `meta.description` | 一行，≤ 120 字符 |
| 详情页 | `docs/DETAIL.md`、`docs/DETAIL.zh.md` | 只有一行 `![alt](preview*.svg)` |
| 开发者文档 | `README.md` / `README.en.md`（本文件） | 安装、配置、兼容性、限制…… |

`docs/preview*.svg` **本身就是权威产物**：手写、设计工具导出都可以，DSH 只渲染文件内容。
若想用**飞书画板**当编辑源，把画板地址与 token 记进 `docs/PREVIEW.md`，然后往返：

```sh
node scripts/preview.mjs check             # 离线校验（npm run check 会自动跑）
node scripts/preview.mjs pull --lang zh    # 从画板导出，覆盖本地 SVG
node scripts/preview.mjs push --lang zh    # 把本地 SVG 推上画板（整板重建）
```

`docs/PREVIEW.md` 记录的是飞书内部链接和 token，因此 `files` 里用 `!docs/PREVIEW.md` 排除它。

图幅用 640×300 的逻辑比例（可用整数倍放大）。**这是舰队约定，不是 DSH 限制**——DSH 按 Markdown
图片渲染，不校验比例；官方插件预览图恰好都是这个尺寸，详情页也按这个横幅排版，比例错了会留白或被压扁。

## 本地开发验证

**只使用自己拥有的、可丢弃的非 Desktop profile**，并且装打包后的 tarball：

```sh
npm install
npm run check
npm pack

# 隔离 profile（不要用 desktop / 你日常在用的 profile）
export DSH_HOME=/tmp/dsh-kn-test/home
dsh plugin --profile mnttest add "$PWD"/skillre-dsh-plugin-keynote-mcp-<version>.tgz
dsh --profile mnttest --dump-config | grep -A6 skillre-keynote-mcp
```

上述命令**只用于临时测试**。还须有界启动，并在成功、失败或中断后停止进程、卸载测试 bundle
或仅清理确认归属的隔离 profile，核对依赖/选择/配置已恢复。

不要用 `dsh plugin ... add .`：把源码目录交给包管理器会建立源码链接，让插件解析到**自己的**
`node_modules` 而不是宿主的，从而掩盖与运行中 DSH 之间的 API 漂移——本地一切正常，打包安装却在启动时炸掉。

## 开发原则

1. 若当前会话提供 Cordis 插件开发技能则加载；否则核对目标 DSH 版本的最新文档与实时检查途径。
2. 从当前 DSH Inspect Provider 查询准确 Service/Event/Builtin/Tool/Slot/Theme 契约。
3. 将验证后的行为提升为 TypeScript、配置 schema、测试和 Bundle composition。
4. 所有副作用必须在 stop/update 后清理。

本包是 composition-only 的特例：`src/index.ts` 的空 `apply()` 是终态，不是待填的模板。
要加真正的 Host/Client 行为时，才在 `src/` 里实现，并同步补测试与本节说明。

## Bundle

- npm：`@skillre/dsh-plugin-keynote-mcp`
- GitHub：`skillre/dsh-plugin-keynote-mcp`
- Cordis row：`skillre-keynote-mcp`（+ MCP row `skillre-keynote-mcp-server`）
- Cordis plugin name：`skillre-keynote-mcp`

`package.json#dsh.bundle.patch` 指向随包发布的 `cordis.patch.yml`。

## 安全与权限

- **网络**：本包不自己发起网络请求。它声明的 MCP 客户端只连接 loopback `127.0.0.1:8866`，
  由 Keynote 提供；没有远程端点，没有出站凭据。
- **文件**：`apply()` 为空实现，不读写任何文件、不启动子进程、不做持久化。
- **数据边界**：工具调用会让智能体读取并修改你**当前打开的**演示文稿内容。演示文稿内容会作为
  工具结果进入会话上下文，因此受你所用模型的上下文策略约束。
- **凭据**：本包不持有、不请求任何密钥或 token。

## 卸载与回滚

见 [UNINSTALL.md](UNINSTALL.md)。在 Plugins 管理器里移除本 bundle 即可，两个 row 会一起消失，
`mcp__keynote__*` 工具与服务端 instructions 同时从系统提示中移除。Keynote 本身不受影响。

## 已知限制

- 依赖 Keynote 自己提供的 MCP 服务；Keynote 未运行或未在该端口监听时工具不可用（DSH 仍可正常启动）。
- 端点固定在 `127.0.0.1:8866`，端口不可配；端口不同需要改 `cordis.patch.yml` 并重新发布。
- 只在 macOS 上有意义：Keynote 不存在于其它平台。
- 本包是 composition-only，没有独立的 UI 或命令。
- DSH 仍在快速演进；历史示例不是当前 API 真源。

## License

MIT
