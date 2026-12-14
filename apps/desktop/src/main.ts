import { readFile } from 'node:fs/promises'
import { app, BrowserWindow, dialog, protocol, session } from 'electron'

const editor = 'polaris://app/'
protocol.registerSchemesAsPrivileged([{ scheme: 'polaris', privileges: { standard: true, secure: true } }])

// Chromium supplies handles for files the user selected in the system picker.
const allowFile = (
  origin: string,
  permission: string,
  details: Electron.FilesystemPermissionRequest | Electron.PermissionCheckHandlerHandlerDetails,
) =>
  origin.split('#')[0] === editor &&
  permission === 'fileSystem' &&
  details.isDirectory === false &&
  details.filePath?.toLowerCase().endsWith('.json') === true

async function serveEditor() {
  const html = await readFile(new URL('./polaris.html', import.meta.url), 'utf8')
  protocol.handle('polaris', ({ url }) =>
    url.split('#')[0] === editor
      ? new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : new Response(null, { status: 404 }),
  )

  session.defaultSession.setPermissionCheckHandler((_contents, permission, origin, details) =>
    allowFile(origin, permission, details),
  )
  session.defaultSession.setPermissionRequestHandler((_contents, permission, respond, details) =>
    respond(allowFile(details.requestingUrl, permission, details)),
  )
}

async function openWindow() {
  const window = new BrowserWindow({
    title: 'Polaris',
    width: 1440,
    height: 900,
    autoHideMenuBar: true,
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  })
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
