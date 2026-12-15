import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEditorServer } from '@polaris/web/dev'
import executablePath from 'electron'
import { _electron as electron } from 'playwright-core'

const profile = await mkdtemp(join(tmpdir(), 'polaris-hmr-'))
const server = await createEditorServer()
try {
  await server.listen()
  const port = server.httpServer.address().port
  const folder = join(profile, 'projects')
  await writeFile(join(profile, 'storage.json'), JSON.stringify({ folder }))
  const args = ['dist', '--user-data-dir=' + profile]
  if (process.platform === 'linux') {
    args.push('--ozone-platform=headless')
  }
  await using application = await electron.launch({
    executablePath,
    args,
    env: { ...process.env, POLARIS_DEV_PORT: String(port) },
    chromiumSandbox: true,
    timeout: 15_000,
  })
  const page = await application.firstWindow({ timeout: 10_000 })
  await page.setViewportSize({ width: 1400, height: 900 })
  page.setDefaultTimeout(6500)
  await page.getByText(folder, { exact: true }).waitFor()
  assert.equal(page.url(), 'http://127.0.0.1:' + port + '/#/map')
  await application.evaluate(({ dialog }) => {
    dialog.showMessageBoxSync = (_window, options) => options.buttons.indexOf('Discard changes')
  })
  await page.getByRole('button', { name: 'New project' }).click()
  await page.getByLabel('Project name').fill('Unpublished')
  await page.getByRole('button', { name: 'Create project' }).click()
  await page.locator('.project-btn .unsaved').waitFor()
  async function edit(path, before, after) {
    await page.route('**' + path + '*', async (route) => {
      const response = await route.fetch()
      const body = await response.text()
      await route.fulfill({ response, body: body.replaceAll(before, after) })
    })
    const client = server.environments.client
    const module = await client.moduleGraph.getModuleByUrl(path)
    await client.reloadModule(module)
  }
  await edit('/src/app/AppHeader.tsx', 'Mind map', 'Live map')
  await page.getByRole('link', { name: 'Live map' }).waitFor()
  await edit('/src/app/styles/layout.css', '.topbar {', '.topbar { --live: yes;')
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('.topbar')).getPropertyValue('--live').trim() === 'yes',
  )
  assert.equal(await page.locator('.project-btn strong').innerText(), 'Unpublished')
  assert.equal(await page.locator('.project-btn .unsaved').count(), 1)
  const prompt = await application.evaluate(
    ({ dialog }) =>
      new Promise((resolve) => {
        const deadline = setTimeout(() => resolve('No restart prompt'), 5000)
        const discard = dialog.showMessageBoxSync
        dialog.showMessageBoxSync = (_window, options) => {
          dialog.showMessageBoxSync = discard
          clearTimeout(deadline)
          resolve(options.message)
          return options.cancelId
        }
        process.emit('message', 'restart')
      }),
  )
  assert.equal(prompt, 'Discard unsaved changes?')
  assert.equal(await page.locator('.project-btn strong').innerText(), 'Unpublished')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByText('Saved to unpublished.json').waitFor()
  process.stdout.write('Electron hot reload preserves an unsaved project across React and CSS edits\n')
} finally {
  await server.close()
  await rm(profile, { recursive: true, force: true, maxRetries: 3 })
}
