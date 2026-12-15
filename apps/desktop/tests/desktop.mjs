import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import executablePath from 'electron'
import { _electron as electron } from 'playwright-core'

// A Chromium drop gives us a real disk handle without interacting with the OS picker.
async function selectFile(page, file) {
  await page.evaluate(() => {
    document.addEventListener('dragover', (event) => event.preventDefault())
    document.addEventListener(
      'drop',
      (event) => {
        event.preventDefault()
        const handle = event.dataTransfer.items[0].getAsFileSystemHandle()
        window.showOpenFilePicker = async () => [await handle]
        window.showSaveFilePicker = () => handle
      },
      { once: true },
    )
  })
  const cdp = await page.context().newCDPSession(page)
  for (const type of ['dragEnter', 'dragOver', 'drop']) {
    await cdp.send('Input.dispatchDragEvent', {
      type,
      x: 10,
      y: 15,
      data: { items: [], files: [file], dragOperationsMask: 1 },
    })
  }
  await cdp.detach()
}

const directory = await mkdtemp(join(tmpdir(), 'polaris-desktop-'))
const packaged = process.argv[2]
const application = await electron.launch({
  executablePath: packaged ? resolve(packaged) : executablePath,
  args: [...(packaged ? [] : ['dist']), '--user-data-dir=' + join(directory, 'profile')],
  chromiumSandbox: true,
  timeout: 15_000,
})
try {
  const page = await application.firstWindow({ timeout: 10_000 })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const button = (name) => page.getByRole('button', { name, exact: true })
  const view = (name) => page.getByRole('navigation', { name: 'View' }).getByRole('link', { name })
  await view('Mind map').waitFor()
  assert.equal(page.url(), 'polaris://app/#/map')
  assert.deepEqual(
    await page.evaluate(() => ({
      secure: window.isSecureContext,
      node: 'require' in window || 'process' in window,
      open: typeof window.showOpenFilePicker,
      save: typeof window.showSaveFilePicker,
      policy: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
    })),
    { secure: true, node: false, open: 'function', save: 'function', policy: true },
  )
  await page.context().setOffline(true)
  const response = await page.reload()
  assert.equal(response.status(), 200)
  await page.locator('[data-node="quote"]').waitFor()
  await page.keyboard.press('n')
  await page.getByRole('dialog', { name: 'Add feature' }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.keyboard.press('l')
  await page.getByText('Choose the second feature').waitFor()
  await page.locator('[data-node="task"]').press('Enter')
  await page.getByRole('dialog', { name: 'Link features' }).waitFor()
  await page.keyboard.press('Escape')
  await view('List').click()
  await page.waitForURL('polaris://app/#/list')
  await view('Questions').click()
  await page.waitForURL('polaris://app/#/questions')

  const file = join(directory, 'project.json')
  const project = { id: 'disk', name: 'From disk', features: [], links: [], questions: [] }
  const other = join(directory, 'project.txt')
  await writeFile(other, JSON.stringify(project))
  await selectFile(page, other)
  await button('Open JSON').click()
  await page
    .getByRole('alert')
    .getByText(/Cannot access the file/)
    .waitFor()
  await button('Dismiss warning').click()

  await writeFile(file, JSON.stringify(project))
  await selectFile(page, file)
  await page.keyboard.press('ControlOrMeta+o')
  await page.getByText('From disk', { exact: true }).waitFor()
  await page.waitForURL('polaris://app/#/map')
  await page.locator('.project-btn').click()
  await page.getByRole('menuitem', { name: 'Rename project' }).click()
  await page.getByLabel('Project name').fill('Desktop')
  await button('Apply').click()
  await page.keyboard.press('ControlOrMeta+s')
  await page.getByText('Saved to project.json').waitFor()
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { ...project, name: 'Desktop' })

  async function exportFile(label, extension) {
    const path = join(directory, 'export.' + extension)
    await application.evaluate(({ session }, target) => {
      globalThis.download = new Promise((resolve) => {
        session.defaultSession.once('will-download', (_event, item) => {
          item.setSavePath(target)
          item.once('done', (_event, state) => resolve([item.getFilename(), state]))
        })
        setTimeout(() => resolve('Download timed out'), 5000)
      })
    }, path)
    await button('Export').click()
    await page.getByText(label, { exact: false }).first().click()
    assert.deepEqual(await application.evaluate(() => globalThis.download), [
      'desktop.' + extension,
      'completed',
    ])
    return readFile(path, 'utf8')
  }
  assert.match(await exportFile('Design as Markdown', 'md'), /Desktop/)
  assert.deepEqual(JSON.parse(await exportFile('Project as JSON', 'json')), { ...project, name: 'Desktop' })

  await writeFile(file, JSON.stringify(project))
  await button('Undo').click()
  await button('Save').click()
  await page
    .getByRole('alert')
    .getByText(/outside the app/)
    .waitFor()
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), project)

  const prompt = await application.evaluate(
    ({ BrowserWindow, dialog }) =>
      new Promise((resolve) => {
        dialog.showMessageBoxSync = (_window, options) => {
          resolve(options.message)
          return options.cancelId
        }
        setTimeout(() => resolve('Close prompt timed out'), 5000)
        BrowserWindow.getAllWindows()[0].close()
      }),
  )
  assert.equal(prompt, 'Discard unsaved changes?')
  assert.equal(page.isClosed(), false)
  assert.deepEqual(errors, [])
  process.stdout.write(
    'Electron offline navigation, disk writes, exports, conflicts and unsaved changes OK\n',
  )
} finally {
  await application.evaluate(({ dialog }) => {
    dialog.showMessageBoxSync = () => 1
  })
  await application.close()
  await rm(directory, { recursive: true, force: true, maxRetries: 3 })
}
