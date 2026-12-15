import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { app, BrowserWindow, dialog, protocol, session } from 'electron'
import { connectStorage } from '#storage.ts'

const port = !app.isPackaged && process.env.POLARIS_DEV_PORT
const development = port && /^\d{1,5}$/.test(port)
const editor = development ? `http://127.0.0.1:${port}/` : 'polaris://app/'
protocol.registerSchemesAsPrivileged([{ scheme: 'polaris', privileges: { standard: true, secure: true } }])

async function serveEditor() {
  session.defaultSession.setPermissionCheckHandler(() => false)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false))
  if (development) {
    process.on('message', (message) => {
      if (message === 'restart') {
        app.quit()
      }
    })
    return
  }
  const html = await readFile(new URL('./polaris.html', import.meta.url), 'utf8')
  protocol.handle('polaris', ({ url }) =>
    url.split('#')[0] === editor
      ? new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : new Response(null, { status: 404 }),
  )
}

async function openWindow() {
  const window = new BrowserWindow({
    title: 'Polaris',
    width: 1440,
    height: 900,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      preload: fileURLToPath(new URL('./preload.cjs', import.meta.url)),
    },
  })
  connectStorage(window, editor)
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: 'warning',
      message: 'Discard unsaved changes?',
      detail: 'Changes in all open projects will be lost.',
      buttons: ['Cancel', 'Discard changes'],
      defaultId: 0,
      cancelId: 0,
    })
    // Electron treats preventing this event as permission to leave.
    if (choice === 1) {
      event.preventDefault()
    } else if (development) {
      process.send?.('cancel-restart')
    }
  })
  window.once('ready-to-show', () => window.show())
  await window.loadURL(editor)
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// Electron must finish evaluating this module before it can emit ready.
app.once('ready', async () => {
  try {
    await serveEditor()
    await openWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        void openWindow()
      }
    })
  } catch (error) {
    process.stderr.write(`Unable to open Polaris. ${error instanceof Error ? error.stack : String(error)}\n`)
    app.exit(1)
  }
})
