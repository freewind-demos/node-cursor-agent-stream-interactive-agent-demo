import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { runReplLoop } from "./src/repl-loop.js"

const demoRoot = dirname(fileURLToPath(import.meta.url))
runReplLoop(demoRoot, join(demoRoot, "logs")).catch((error: unknown) => {
  process.stderr.write(`启动失败: ${error instanceof Error ? error.message : String(error)}\n`)
  process.exit(1)
})
