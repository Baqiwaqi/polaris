import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

export function createEditorServer() {
  return createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { host: '127.0.0.1', port: 0 },
  })
}
