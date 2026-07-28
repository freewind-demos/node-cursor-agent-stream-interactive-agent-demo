## 简介

Node wrap **Cursor Agent**（`agent -p --output-format stream-json`）的交互 REPL。终端只显示最终 `result`；thinking、tool_call 等写入多行 JSON 日志。

## 快速开始

### 环境要求

- Node.js 18+、pnpm
- `agent` 在 PATH 且已登录

### 运行

```bash
cd node-cursor-agent-stream-interactive-agent-demo
pnpm install
pnpm start
```

## 注意事项

- 日志：`logs/cursor-interaction-*.log`
- 事件格式见 https://cursor.com/docs/cli/reference/output-format

## 教程

1. 与 Claude demo 类似，每轮 spawn `agent -p`。
2. `--continue` 维持多轮对话。
3. 日志 JSON 多行缩进，便于对照 tool_call 细节。
