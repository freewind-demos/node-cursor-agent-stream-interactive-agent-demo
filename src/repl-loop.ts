// Cursor Agent REPL：agent -p + stream-json，终端只显示 result
import { spawn } from "node:child_process"
import * as readline from "node:readline/promises"
import { stdin as input, stdout as output } from "node:process"
import { createInteractionLogger } from "./interaction-logger.js"
import { attachNdjsonReader } from "./ndjson-reader.js"

function extractFinalResult(event: Record<string, unknown>): string | null {
  if (event.type === "result" && typeof event.result === "string") {
    return event.result
  }
  return null
}

async function runCursorTurn(options: {
  cwd: string
  message: string
  continueSession: boolean
  log: ReturnType<typeof createInteractionLogger>["log"]
}): Promise<string> {
  const args = ["-p", options.message, "--output-format", "stream-json", "--stream-partial-output", "--trust", "--force"]
  if (options.continueSession) {
    args.push("--continue")
  }

  options.log("CMD_OUT", "spawn", { command: "agent", args })

  return new Promise((resolve, reject) => {
    const child = spawn("agent", args, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    })

    let finalText = ""
    let stderrText = ""

    attachNdjsonReader(child.stdout, (line) => {
      options.log("EVENT_IN", "ndjson", line)
      try {
        const event = JSON.parse(line) as Record<string, unknown>
        const result = extractFinalResult(event)
        if (result !== null) {
          finalText = result
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        options.log("SYSTEM", "parse_error", { message, raw: line })
      }
    })

    child.stderr.on("data", (chunk: Buffer) => {
      stderrText += chunk.toString("utf8")
    })

    child.on("error", reject)

    child.on("close", (code) => {
      if (stderrText.trim()) {
        options.log("SYSTEM", "stderr", stderrText.trim())
      }
      if (code !== 0 && !finalText) {
        reject(new Error(stderrText.trim() || `agent 退出 code=${code ?? "null"}`))
        return
      }
      resolve(finalText)
    })
  })
}

export async function runReplLoop(cwd: string, logsDir: string): Promise<void> {
  const { filePath, log } = createInteractionLogger(logsDir, "cursor-interaction")

  log("SYSTEM", "start", { log_file: filePath, cwd })

  output.write("Cursor Agent 交互 Demo\n")
  output.write("wrap agent -p --output-format stream-json；终端仅最终 result；日志多行 JSON\n")
  output.write(`日志: ${filePath}\n\n`)

  let hasSession = false
  const rl = readline.createInterface({ input, output, terminal: true })

  process.on("SIGINT", () => {
    log("SYSTEM", "shutdown", "user interrupt")
    rl.close()
    process.exit(0)
  })

  while (true) {
    const line = await rl.question("你> ")
    const trimmed = line.trim()
    if (!trimmed) {
      continue
    }

    log("USER_IN", "prompt", trimmed)
    output.write("\ncursor> ")

    try {
      const finalText = await runCursorTurn({
        cwd,
        message: trimmed,
        continueSession: hasSession,
        log,
      })
      hasSession = true

      if (finalText.trim()) {
        output.write(`${finalText.trim()}\n`)
        log("AGENT_TEXT", "final", finalText.trim())
      } else {
        output.write("(无文本回复，详见日志)\n")
        log("AGENT_TEXT", "empty", "no result event")
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      output.write(`[错误] ${message}\n`)
      log("SYSTEM", "turn_error", message)
    }

    output.write("\n")
  }
}
