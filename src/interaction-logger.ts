// 多行 JSON 交互日志
import { appendFileSync, mkdirSync } from "node:fs"
import { join } from "node:path"

export type LogDirection = "USER_IN" | "CMD_OUT" | "EVENT_IN" | "AGENT_TEXT" | "SYSTEM"

function formatPayload(content: string | Record<string, unknown>): string {
  if (typeof content === "object" && content !== null) {
    return JSON.stringify(content, null, 2)
  }
  const trimmed = content.trim()
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return content
  }
  try {
    return JSON.stringify(JSON.parse(content) as unknown, null, 2)
  } catch {
    return content
  }
}

export function createInteractionLogger(logsDir: string, prefix: string): {
  filePath: string
  log: (direction: LogDirection, kind: string, content: string | Record<string, unknown>) => void
} {
  mkdirSync(logsDir, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, "-")
  const filePath = join(logsDir, `${prefix}-${stamp}.log`)
  const log = (direction: LogDirection, kind: string, content: string | Record<string, unknown>): void => {
    const time = new Date().toISOString()
    appendFileSync(filePath, `[${time}] ${direction} | ${kind}\n${formatPayload(content)}\n\n`, "utf8")
  }
  return { filePath, log }
}
