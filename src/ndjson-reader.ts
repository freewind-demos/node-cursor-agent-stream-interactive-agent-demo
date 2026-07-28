// NDJSON 分帧读取
import { StringDecoder } from "node:string_decoder"

export function attachNdjsonReader(stream: NodeJS.ReadableStream, onLine: (line: string) => void): void {
  const decoder = new StringDecoder("utf8")
  let buffer = ""

  const flushLine = (raw: string): void => {
    let line = raw
    if (line.endsWith("\r")) {
      line = line.slice(0, -1)
    }
    if (line.trim()) {
      onLine(line)
    }
  }

  stream.on("data", (chunk: Buffer | string) => {
    buffer += typeof chunk === "string" ? chunk : decoder.write(chunk)
    while (true) {
      const index = buffer.indexOf("\n")
      if (index === -1) {
        break
      }
      flushLine(buffer.slice(0, index))
      buffer = buffer.slice(index + 1)
    }
  })

  stream.on("end", () => {
    buffer += decoder.end()
    if (buffer.length > 0) {
      flushLine(buffer)
    }
  })
}
