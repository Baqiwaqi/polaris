import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import executablePath from 'electron'
import { _electron as electron } from 'playwright-core'

const directory = await mkdtemp(join(tmpdir(), 'polaris-desktop-'))
const packaged = process.argv[2]
const profile = join(directory, 'profile')
const args = [...(packaged ? [] : ['dist']), '--user-data-dir=' + profile]
if (process.platform === 'linux') {
  args.push('--ozone-platform=headless')
}

try {
  await mkdir(profile)
  const settings = join(profile, 'storage.json')
  const initialFolder = join(directory, 'Initial')
  await writeFile(settings, JSON.stringify({ folder: initialFolder }))
  await using application = await electron.launch({
    executablePath: packaged ? resolve(packaged) : executablePath,
    args,
    chromiumSandbox: true,
    timeout: 15_000,
  })
  await using page = await application.firstWindow({ timeout: 10_000 })
  await page.setViewportSize({ width: 1440, height: 900 })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  async function selectFile(file) {
    await application.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path })
    }, file)
  }

  const button = (name) => page.getByRole('button', { name, exact: true })
  const view = (name) => page.getByRole('navigation', { name: 'View' }).getByRole('link', { name })
  const picker = page.getByRole('heading', { name: 'Choose a project' })
  const crmExample = page.getByRole('button', { name: /^CRM platform/ })
  await picker.waitFor()
  assert.equal(await view('Mind map').count(), 0)
  assert.equal(page.url(), 'polaris://app/#/map')
  assert.deepEqual(
    await page.evaluate(() => ({
      secure: window.isSecureContext,
      node: 'require' in window || 'process' in window,
      open: typeof window.polarisStorage.pick,
      save: typeof window.polarisStorage.create,
      policy: !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'),
    })),
    { secure: true, node: false, open: 'function', save: 'function', policy: true },
  )
  await page.context().setOffline(true)
  await page.getByText('No Polaris projects in this folder yet.').waitFor()
  const skill = join('.agents', 'skills', 'polaris-design', 'SKILL.md')
  const guide = await readFile(join(initialFolder, 'AGENTS.md'), 'utf8')
  assert.equal(await readFile(join(initialFolder, 'CLAUDE.md'), 'utf8'), guide)
  assert.match(guide, /polaris-design\/SKILL.md/)
  const designSkill = await readFile(join(initialFolder, skill), 'utf8')
  assert.match(designSkill, /name: polaris-design/)
  await application.evaluate(({ app }, path) => app.setPath('documents', path), directory)
  await rm(settings)
  const response = await page.reload()
  assert.equal(response.status(), 200)
  await page.getByText('No Polaris projects in this folder yet.').waitFor()
  assert.equal(await readFile(join(directory, 'Polaris', 'CLAUDE.md'), 'utf8'), guide)
  assert.equal(await readFile(join(directory, 'Polaris', skill), 'utf8'), designSkill)
  await application.evaluate(({ dialog }) => {
    dialog.showOpenDialog = async () => ({ canceled: true, filePaths: [] })
  })
  await button('Open JSON').click()
  await picker.waitFor()
  assert.equal(await page.getByRole('alert').count(), 0)
  await crmExample.click()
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
  assert.equal(await view('Questions').count(), 0)

  const projectMenu = async (name) => {
    await page.locator('.project-btn').click()
    await page.getByRole('menuitem', { name, exact: true }).click()
  }
  await projectMenu('Settings')
  await page.getByText(join(directory, 'Polaris'), { exact: true }).waitFor()
  const autoSave = page.getByRole('checkbox', { name: 'Auto-save' })
  assert.equal(await autoSave.isChecked(), false)
  await button('Done').click()
  await page.keyboard.press('ControlOrMeta+s')
  await page.getByText('Saved to crm-platform.json').waitFor()
  const first = join(directory, 'Polaris', 'crm-platform.json')
  assert.equal(JSON.parse(await readFile(first, 'utf8')).name, 'CRM platform')
  const png = await exportFile('Mind map as PNG', 'png', 'crm-platform')
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  await selectFile(first)
  await page.keyboard.press('ControlOrMeta+o')
  await page.getByText('This file is already open.').waitFor()

  await application.evaluate(({ dialog, shell }, path) => {
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
    shell.openPath = async (folder) => {
      globalThis.openedFolder = folder
      return ''
    }
  }, directory)
  await projectMenu('Settings')
  await writeFile(join(directory, 'AGENTS.md'), 'Custom instructions')
  await button('Change folder').click()
  await page.getByText(directory, { exact: true }).waitFor()
  await button('Open folder').click()
  await autoSave.click()
  await page.getByRole('checkbox', { name: 'Auto-save', checked: true }).waitFor()
  await button('Done').click()
  assert.equal(await application.evaluate(() => globalThis.openedFolder), directory)
  assert.equal(await readFile(join(directory, 'AGENTS.md'), 'utf8'), 'Custom instructions')
  assert.equal(await readFile(join(directory, 'CLAUDE.md'), 'utf8'), guide)
  await writeFile(join(directory, skill), 'Custom skill')
  await rm(join(directory, 'CLAUDE.md'))
  await page.reload()
  await button('Settings').click()
  assert.equal(await readFile(join(directory, 'AGENTS.md'), 'utf8'), 'Custom instructions')
  assert.equal(await readFile(join(directory, 'CLAUDE.md'), 'utf8'), guide)
  assert.equal(await readFile(join(directory, skill), 'utf8'), 'Custom skill')
  await page.getByRole('dialog').getByText(directory, { exact: true }).waitFor()
  assert.equal(await autoSave.isChecked(), true)
  await button('Done').click()

  const occupied = join(directory, 'office.json')
  const saved = join(directory, 'work-2.json')
  async function checkAutoSave(name, filename) {
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    const project = page.locator('.project-btn')
    assert.equal(await project.locator('strong').innerText(), name)
    assert.equal(await project.locator('small:not(.unsaved)').innerText(), filename)
    assert.equal(JSON.parse(await readFile(join(directory, filename), 'utf8')).name, name)
  }

  await writeFile(occupied, 'keep this file')
  await button('New project').click()
  await page.getByLabel('Project name').fill('Office')
  await button('Create project').click()
  await page.waitForURL('polaris://app/#/map')
  await checkAutoSave('Office', 'office-2.json')
  assert.equal(await readFile(occupied, 'utf8'), 'keep this file')
  await writeFile(join(directory, 'work.json'), 'another project')
  await projectMenu('Rename project')
  await page.getByLabel('Project name').fill('Work')
  await button('Apply').click()
  await checkAutoSave('Work', 'work-2.json')
  await assert.rejects(readFile(join(directory, 'office-2.json')), { code: 'ENOENT' })
  assert.equal(await readFile(join(directory, 'work.json'), 'utf8'), 'another project')
  await selectFile(saved)
  await button('Open JSON').click()
  await page.getByText('This file is already open.').waitFor()
  const duplicate = join(directory, 'duplicate.JSON')
  await writeFile(duplicate, '\uFEFF' + (await readFile(saved, 'utf8')))
  await writeFile(join(directory, 'unrelated.json'), '{"name":"Unrelated"}')
  await page.reload()
  await button('Work duplicate.JSON').waitFor()
  assert.equal(await page.getByRole('button', { name: /^Work / }).count(), 2)
  assert.equal(await page.getByText('Unrelated').count(), 0)
  await writeFile(duplicate, 'invalid')
  await button('Work duplicate.JSON').click()
  await page
    .getByRole('alert')
    .getByText(/Invalid JSON/)
    .waitFor()
  await picker.waitFor()
  await button('Work work-2.json').click()
  await page.locator('.project-btn').getByText('work-2.json', { exact: true }).waitFor()
  assert.equal(await page.getByRole('alert').count(), 0)
  await checkAutoSave('Work', 'work-2.json')
  await projectMenu('Settings')
  await autoSave.click()
  await page.getByRole('checkbox', { name: 'Auto-save', checked: false }).waitFor()
  await button('Done').click()
  await writeFile(saved, 'external edit')
  await button('Save').click()
  await page
    .getByRole('alert')
    .getByText(/outside the app/)
    .waitFor()
  assert.equal(await readFile(saved, 'utf8'), 'external edit')
  const copy = join(directory, 'office-copy.json')
  await selectFile(copy)
  await button('Save as…').click()
  await page.getByText('Saved to office-copy.json').waitFor()
  assert.equal(JSON.parse(await readFile(copy, 'utf8')).name, 'Work')
  assert.equal(await readFile(saved, 'utf8'), 'external edit')
  await page.reload()
  process.stdout.write('Default folder, settings, auto-save, filename collisions and external edits OK\n')

  const original = join(directory, 'test.json')
  const file = join(directory, 'desktop.json')
  const project = { id: 'disk', name: 'Desktop 2', features: [], links: [], questions: [] }
  const other = join(directory, 'project.txt')
  await writeFile(other, JSON.stringify(project))
  await selectFile(other)
  await button('Open JSON').click()
  await page
    .getByRole('alert')
    .getByText(/Cannot access the file/)
    .waitFor()
  await button('Dismiss warning').click()

  await writeFile(original, JSON.stringify(project))
  await selectFile(original)
  await button('Open JSON').click()
  await page.getByText(project.name, { exact: true }).waitFor()
  await page.waitForURL('polaris://app/#/map')
  await button('Save').click()
  await page.getByText('Saved to desktop-2.json').waitFor()
  await assert.rejects(readFile(original), { code: 'ENOENT' })
  assert.deepEqual(JSON.parse(await readFile(join(directory, 'desktop-2.json'), 'utf8')), project)
  await page.locator('.project-btn').click()
  await page.getByRole('menuitem', { name: 'Rename project' }).click()
  await page.getByLabel('Project name').fill('Desktop')
  await button('Apply').click()
  await button('Save').click()
  await page.getByText('Saved to desktop.json').waitFor()
  await assert.rejects(readFile(join(directory, 'desktop-2.json')), { code: 'ENOENT' })
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), { ...project, name: 'Desktop' })

  async function exportFile(label, extension, stem = 'desktop') {
    const path = join(directory, 'export.' + extension)
    await application.evaluate(({ session }, target) => {
      globalThis.download = new Promise((resolve) => {
        const deadline = setTimeout(() => resolve('Download timed out'), 5000)
        session.defaultSession.once('will-download', (_event, item) => {
          item.setSavePath(target)
          item.once('done', (_event, state) => {
            clearTimeout(deadline)
            resolve([item.getFilename(), state])
          })
        })
      })
    }, path)
    await button('Export').click()
    await page.getByText(label, { exact: false }).first().click()
    assert.deepEqual(await application.evaluate(() => globalThis.download), [
      stem + '.' + extension,
      'completed',
    ])
    return readFile(path, extension === 'png' ? undefined : 'utf8')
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
  await assert.rejects(readFile(join(directory, 'desktop-2.json')), { code: 'ENOENT' })

  const prompt = await application.evaluate(
    ({ BrowserWindow, dialog }) =>
      new Promise((resolve) => {
        const deadline = setTimeout(() => resolve('Close prompt timed out'), 5000)
        dialog.showMessageBoxSync = (_window, options) => {
          clearTimeout(deadline)
          resolve(options.message)
          return options.cancelId
        }
        BrowserWindow.getAllWindows()[0].close()
      }),
  )
  assert.equal(prompt, 'Discard unsaved changes?')
  assert.equal(page.isClosed(), false)
  await application.evaluate(({ dialog }) => {
    dialog.showMessageBoxSync = (_window, options) => options.buttons.indexOf('Discard changes')
  })
  await application.close()
  assert.equal(page.isClosed(), true)
  assert.deepEqual(errors, [])
  process.stdout.write(
    'Electron offline navigation, disk writes, exports, conflicts and unsaved changes OK\n',
  )
} finally {
  await rm(directory, { recursive: true, force: true, maxRetries: 3 })
}
