import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { watch } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createEditorServer } from '@polaris/web/dev'
import electron from 'electron'

const compiler = fileURLToPath(new URL('./bin/tsc', import.meta.resolve('typescript/package.json')))

function watchDesktop(restart) {
  let compiling = false
  let changed = false
  return watch('src', { recursive: true }, async (_event, file) => {
    if (file && !/\.c?ts$/.test(file)) {
      return
    }
    changed = true
    if (compiling) {
      return
    }
    compiling = true
    while (changed) {
      changed = false
      const build = spawn(process.execPath, [compiler], { stdio: 'inherit' })
      const [code] = await once(build, 'close')
      if (!changed && code === 0) {
        restart()
      }
    }
    compiling = false
  })
}

async function runDesktop(port) {
  const desktop = spawn(electron, ['dist', ...process.argv.slice(2)], {
    stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
    env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined, POLARIS_DEV_PORT: String(port) },
  })
  let restart = false
  const watcher = watchDesktop(() => {
    if (desktop.connected && !restart) {
      restart = true
      desktop.send('restart')
    }
  })
  desktop.on('message', (message) => {
    if (message === 'cancel-restart') {
      restart = false
    }
  })
  function stop() {
    restart = false
    desktop.kill()
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  try {
    const [code] = await once(desktop, 'close')
    process.exitCode = code ?? 1
    return restart
  } finally {
    watcher.close()
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
  }
}

const server = await createEditorServer()
try {
  await server.listen()
  server.printUrls()
  while (await runDesktop(server.httpServer.address().port)) {
    process.stdout.write('Restarting Electron…\n')
  }
} finally {
  await server.close()
}
