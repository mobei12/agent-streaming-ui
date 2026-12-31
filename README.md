# Cardstream · 流式 Agent 卡片演示

A public portfolio demo of generative UI: a small declarative protocol streams agent cards (text, form, chart, approval) from a local mock event source.

独立编写的演示项目，使用模拟数据，不包含任何公司代码。

在线演示（合并到 `main` 并启用 GitHub Pages 后）：[https://mobei12.github.io/agent-streaming-ui/](https://mobei12.github.io/agent-streaming-ui/)

## 演示什么

这个仓库展示前端如何把 Agent 的增量输出变成可交互界面，而不是一次性贴上整段文本：

- 自研 JSON 协议：`start` / `delta` / `done` 逐步搭建卡片
- 生成中与完成后共用同一套渲染器；未完成卡片不可交互
- 本地模拟事件流：断线重连、按 `seq` 去重、乱序缓冲
- 人工审批卡片会暂停后续事件，直到批准或拒绝
- Widget Manifest 注册组件，属性面板由 settings schema 自动生成
- 浅色 / 深色与移动端布局

所有会话都是脚本化模拟，不访问真实大模型，也不需要 API key。

## 架构

```mermaid
flowchart LR
  subgraph mock [本地模拟]
    S[脚本会话]
    T[传输层: 延迟 / 断线 / 重放]
  end

  subgraph protocol [协议层]
    R[Reducer]
    B[seq 缓冲与去重]
  end

  subgraph ui [界面层]
    M[Widget Manifest]
    C[卡片渲染器]
    P[Schema 属性面板]
  end

  S --> T --> R
  R --> B
  B --> M --> C
  M --> P
  C -->|审批决定| T
```

数据只沿一个方向流动：模拟 Agent 发出带序号的事件，reducer 提交连续帧并产出卡片状态，注册表按 `kind` 选择渲染器。审批结果回到传输层，决定后续脚本是继续还是改走拒绝分支。

## 协议说明

每条事件都是 JSON 对象，共享字段：

| 字段 | 含义 |
| --- | --- |
| `v` | 协议版本，当前为 `1` |
| `seq` | 从 1 开始的单调序号，用于去重和重排 |
| `op` | `session` / `start` / `delta` / `done` |

### 会话事件

```json
{ "v": 1, "seq": 1, "op": "session", "phase": "open", "title": "季度简报" }
{ "v": 1, "seq": 13, "op": "session", "phase": "close" }
```

### 卡片事件

`start` 必须带 `id` 与 `kind`（`text` | `form` | `chart` | `approval`）。`delta` 只携带增量。`done` 将卡片标为完成。

文本：

```json
{ "v": 1, "seq": 2, "op": "start", "id": "brief-text", "kind": "text", "body": { "title": "本季度观察" } }
{ "v": 1, "seq": 3, "op": "delta", "id": "brief-text", "body": { "append": "本季度把流式卡片作为主界面。" } }
{ "v": 1, "seq": 6, "op": "done", "id": "brief-text" }
```

表单 `delta` 可用 `fields` 声明骨架，或用 `field` + `value` 写入单个字段。图表 `delta` 可用 `point: { label, value }` 追加数据。审批卡片在 `done` 之后由界面暂停传输，直到用户决定。

### 顺序规则

1. `seq <= lastAppliedSeq` 或已出现过的序号：视为重放，丢弃。
2. `seq == lastAppliedSeq + 1`：立即提交，并冲刷缓冲区里后续连续帧。
3. `seq > lastAppliedSeq + 1`：进入缓冲区，等待缺口补齐。

生成中的卡片 `status` 为 `generating`，界面设置 `inert`，按钮与表单不可用。`done` 之后变为 `complete`，同一渲染器切换为可交互。

## Widget Manifest

每个组件通过清单注册：

```ts
{
  id: "stream-text",
  kind: "text",
  title: "流式文本",
  version: "1.0.0",
  settingsSchema: { type: "object", properties: { showCursor: { type: "boolean", title: "显示光标", default: true } } },
  defaultSettings: { showCursor: true },
  render: TextCard
}
```

右侧属性面板读取 `settingsSchema`，按 `boolean` / `number` / `enum` / `string` 生成控件，无需为每个组件手写设置页。

## 本地运行

需要 Node.js 22+ 与 pnpm。

```bash
pnpm install
pnpm dev
```

常用命令：

```bash
pnpm lint
pnpm test
pnpm build
pnpm preview
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm test` 覆盖协议 reducer，包括去重、乱序和审批暂停。`pnpm test:e2e` 会先依赖已经完成的 `pnpm build`，再预览并跑通「人工审批」脚本。

## 部署到 GitHub Pages

仓库已包含 `.github/workflows/pages.yml`：推送到 `main` 后构建，并把 `base` 设为 `/agent-streaming-ui/`。

若站点尚未打开，需要在仓库设置里做一次手动配置：

1. 打开 **Settings → Pages**
2. **Build and deployment → Source** 选择 **GitHub Actions**
3. 合并本 PR 到 `main`，或在 Actions 里手动运行 **Deploy GitHub Pages**

完成后访问 [https://mobei12.github.io/agent-streaming-ui/](https://mobei12.github.io/agent-streaming-ui/)。

## 脚本会话

| 脚本 | 内容 |
| --- | --- |
| 季度简报 | 流式 Markdown + 逐步生长的柱状图 |
| 行程表单 | 字段骨架与建议值分步写入 |
| 断线重连 | 中途掉线、重复帧、乱序帧 |
| 人工审批 | 审批卡片暂停，批准后继续，拒绝则改走取消说明 |
