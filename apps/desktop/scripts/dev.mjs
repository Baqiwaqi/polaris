import { spawn } from 'node:child_process'
import electron from 'electron'

// Terminals embedded in Electron apps can pass their Node mode to child processes.
delete process.env.ELECTRON_RUN_AS_NODE
const desktop = spawn(electron, ['dist', ...process.argv.slice(2)], { stdio: 'inherit' })
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => desktop.kill(signal))
}
desktop.on('close', (code) => {
  process.exitCode = code ?? 1
})
