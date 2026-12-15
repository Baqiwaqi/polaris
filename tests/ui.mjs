import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { readFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const out = await mkdtemp(join(tmpdir(), 'polaris-'))
const browser = await chromium.launch({ channel: 'chrome' })
const artifact = 'apps/web/dist/polaris.html'
const url = pathToFileURL(artifact).href
const errors = []
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(2800)
page.on('pageerror', (err) => errors.push(err))
const find = (s) => page.locator(s)
const btn = (name, root = page) => root.getByRole('button', { name, exact: true })
const crmExample = (root = page) => root.getByRole('button', { name: /^CRM platform/ })
const view = (name, root = page) => root.getByRole('navigation', { name: 'View' }).getByRole('link', { name })
const menuItem = (name) => page.getByRole('menuitem', { name, exact: true })
const dialog = () => page.getByRole('dialog')
const field = (name) => dialog().getByLabel(name)
const endpoint = (name) => dialog().getByRole('combobox', { name, exact: true })
const node = (id) => find('[data-node="' + id + '"]')
const shot = (n) => page.screenshot({ path: join(out, n + '.png'), animations: 'disabled' })
const confirmation = async (name) => btn(name, dialog()).click()
async function exportFile(label) {
  await btn('Export').click()
  const file = page.waitForEvent('download')
  await page.getByText(label, { exact: false }).first().click()
  const dl = await file
  const path = join(out, dl.suggestedFilename())
  await dl.saveAs(path)
  return path
}
await page.route('http://localhost/**', (route) =>
  route.fulfill({ path: artifact, contentType: 'text/html' }),
)
await page.addInitScript(() => {
  window.nextFile = 'design.json'
  const storage = navigator.storage
  window.showDirectoryPicker = async () =>
    (await storage.getDirectory()).getDirectoryHandle('Designs', { create: true })
  const handle = async () => (await storage.getDirectory()).getFileHandle(window.nextFile, { create: true })
  window.showSaveFilePicker = handle
  window.showOpenFilePicker = async () => [await handle()]
  window.readDisk = async () => JSON.parse(await (await (await handle()).getFile()).text())
  window.writeDisk = async (text) => {
    const writer = await (await handle()).createWritable()
    await writer.write(text)
    await writer.close()
  }
})
async function saved() {
  await btn('Save').click()
  await page.waitForFunction(
    () => document.querySelector('.app[aria-busy=false]') && !document.querySelector('.project-btn .unsaved'),
  )
  assert.equal(await find('[role=alert]').count(), 0)
}
const current = async () => {
  await saved()
  return page.evaluate(() => window.readDisk())
}
try {
  await page.goto('http://localhost/')
  await page.getByRole('heading', { name: 'Choose a project' }).waitFor()
  assert.equal(await page.title(), 'Choose a project · Polaris')
  assert.equal(await view('Mind map').count(), 0)
  await btn('New project').click()
  await field('Project name').and(find(':focus')).waitFor()
  await page.keyboard.press('Escape')
  await btn('New project').and(find(':focus')).waitFor()
  await page.keyboard.press('Control+o')
  await page
    .getByRole('alert')
    .getByText(/Invalid JSON/)
    .waitFor()
  assert.equal(await btn('Save as…').count(), 0)
  await btn('Dismiss warning').click()
  await crmExample().press('Enter')
  await view('Mind map').waitFor()
  assert.equal(new URL(page.url()).hash, '#/map')
  await find('.project-btn').focus()
  await page.keyboard.press('ArrowDown')
  await menuItem('New project').and(find(':focus')).waitFor()
  await page.keyboard.press('ArrowDown')
  await menuItem('Open JSON').and(find(':focus')).waitFor()
  await page.keyboard.press('Escape')
  await find('.project-btn:focus').waitFor()
  await page.keyboard.press('ArrowDown')
  await menuItem('New project').and(find(':focus')).waitFor()
  await page.keyboard.press('Enter')
  await field('Project name').and(find(':focus')).waitFor()
  await page.keyboard.press('Escape')
  await find('.project-btn:focus').waitFor()
  assert.equal(await find('aside h1').innerText(), 'Quotes')
  await page.getByTitle('Map help').click()
  await dialog().getByRole('heading', { name: 'Keyboard shortcuts' }).waitFor()
  for (const key of ['N', 'L', 'O', 'S']) {
    await dialog()
      .locator('kbd')
      .filter({ hasText: new RegExp(key + '$') })
      .waitFor()
  }
  await shot('shortcuts')
  await confirmation('Got it')
  assert.equal(await page.getByRole('button', { name: /^(Functional|Technical)( design)?$/ }).count(), 0)
  await find('.project-btn').click()
  await page.getByRole('menuitem').filter({ hasText: 'Polaris' }).click()
  await node('map').waitFor()
  assert.equal(await find('aside h1').innerText(), 'Mind map')
  await shot('walkthrough')
  await page.keyboard.press('Control+k')
  await field('Find feature').fill('storage')
  await page.keyboard.press('Enter')
  await find('aside').getByText('storage', { exact: true }).waitFor()
  assert.equal(await find('aside h1').innerText(), 'JSON files')
  await find('.project-btn').click()
  await page.getByRole('menuitem').filter({ hasText: 'CRM platform' }).click()
  await node('people').click()
  assert.equal(await find('aside h1').innerText(), 'Customers')
  await view('List').click()
  await find('.list-page').waitFor()
  const png = await exportFile('Mind map as PNG')
  assert.equal(png, join(out, 'crm-platform.png'))
  const image = await readFile(png)
  assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [2344, 1480])
  assert.equal(await find('aside h1').innerText(), 'Customers')
  await find('.list-page')
    .getByRole('button', { name: /^Contacts / })
    .click()
  await page.keyboard.press('l')
  await endpoint('To').and(find(':focus')).waitFor()
  assert.equal(await endpoint('From').inputValue(), 'contact')
  await page.keyboard.press('Escape')
  await page.keyboard.press('n')
  await field('Name').and(find(':focus')).waitFor()
  await page.keyboard.type('ln')
  assert.equal(await field('Name').inputValue(), 'ln')
  await page.keyboard.press('Escape')
  await btn('Add feature').click()
  await confirmation('Cancel')
  assert.equal(await view('Questions').count(), 0)
  assert.match(await find('.list-page').innerText(), /Record the people who work for each customer/)
  await btn('Show on map').click()
  await node('contact').waitFor()
  assert.equal(await find('aside h1').innerText(), 'Contacts')
  await node('quote').click()
  assert.equal(await find('aside h1').innerText(), 'Quotes')
  await btn('Filter').click()
  await menuItem('Selection and links').click()
  assert.equal(await find('[data-node]').count(), 5)
  await btn('Zoom in').click()
  assert.deepEqual(await readFile(await exportFile('Mind map as PNG')), image)
  assert.equal(await find('[data-node]').count(), 5)
  await btn('Filter').click()
  await menuItem('All features').click()
  assert.equal(await find('[data-node]').count(), 9)
  assert.equal(await find('.question-dot').count(), 0)
  assert.doesNotMatch(await find('aside').innerText(), /Design questions|View decision/)
  await find('.relation').filter({ hasText: 'Create a draft invoice' }).click()
  await dialog().getByRole('button', { name: /Loose/ }).click()
  await field('How do the features work together?').fill('Invoice only after delivery.')
  await confirmation('Apply')
  await find('aside').getByText('Invoice only after delivery.').waitFor()
  assert.equal(await find('.project-btn .unsaved').count(), 1)
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'loose')
  await btn('Undo').click()
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'direct')
  await btn('Redo').click()
  await saved()
  await page.reload()
  await page.evaluate(async () => {
    const project = await window.readDisk()
    project.questions = [{ id: 'legacy', owner: 'quote', text: 'Old question', answer: 'Old decision' }]
    project.suggestions = true
    Object.assign(
      project.features.find((f) => f.id === 'quote'),
      {
        component: 'Quote service',
        contract: 'POST /quotes/{id}/accept',
        implementation: 'Legacy quote logic',
        sources: ['src/quote.ts#save'],
      },
    )
    await window.writeDisk(JSON.stringify(project))
  })
  await btn('Open JSON').click()
  await page.getByText('design.json', { exact: true }).waitFor()
  assert.doesNotMatch(await find('aside').innerText(), /Old question|Old decision|Design questions/)
  assert.equal(await find('.question-dot').count(), 0)
  assert.equal(await find('aside h1').innerText(), 'Quotes')
  assert.doesNotMatch(await find('aside').innerText(), /Notes|Legacy quote logic|src\/quote|Quote service/)
  assert.match(await page.evaluate(async () => JSON.stringify(await window.readDisk())), /Legacy quote logic/)
  await btn('Find feature').click()
  for (const term of ['src/quote.ts', 'Legacy quote logic', 'Quote service', 'POST /quotes']) {
    await field('Find feature').fill(term)
    await dialog().getByText('No features found.').waitFor()
  }
  await page.keyboard.press('Escape')
  await btn('Find feature').and(find(':focus')).waitFor()
  await shot('details')
  await btn('Edit feature').click()
  await field('Name').and(find(':focus')).waitFor()
  for (const removed of [
    'Source references',
    'Component',
    'How does the code work?',
    'Interface or event',
    'Data',
  ]) {
    assert.equal(await field(removed).count(), 0)
  }
  await btn('Remove tag customer', dialog()).waitFor()
  await field('Description').fill('Prepare a quote for a customer.')
  await confirmation('Apply')
  const quote = (await current()).features.find((f) => f.id === 'quote')
  assert.equal(quote.purpose, 'Prepare a quote for a customer.')
  for (const field of ['sources', 'implementation', 'component', 'contract']) {
    assert.equal(field in quote, false)
  }
  assert.equal(quote.data, 'customer, product, quote, total')
  assert.equal(await find('aside h1').innerText(), 'Quotes')
  await page.keyboard.press('n')
  await field('Name').and(find(':focus')).waitFor()
  assert.equal(await field('Source references').count(), 0)
  await dialog()
    .getByText(/filter the List/)
    .waitFor()
  await shot('feature')
  await field('Name').fill('Contracts')
  await field('Module').fill('Sales')
  await field('Description').fill('Draft a contract.')
  await field('Tags').fill('customer')
  await field('Tags').press('Enter')
  await field('Tags').fill('Customer, temporary,')
  await btn('Remove tag temporary', dialog()).click()
  await field('Tags').fill('contract')
  await confirmation('Add feature')
  assert.equal(await find('aside h1').innerText(), 'Contracts')
  assert.deepEqual(await find('aside .detail-tags li').allTextContents(), ['customer', 'contract'])
  const contract = (await current()).features.at(-1)
  assert.equal(contract.sources, undefined)
  assert.equal(contract.purpose, 'Draft a contract.')
  assert.equal(contract.data, 'customer, contract')
  assert.equal(contract.group, 'Sales')
  const id = contract.id
  await btn('Add link').click()
  await endpoint('To').selectOption('people')
  await field('Link label').fill('customer')
  await shot('link')
  await confirmation('Link')
  assert.equal((await current()).links.length, 10)
  assert.equal(await btn('Add design question').count(), 0)
  await view('List').click()
  await shot('list')
  await page.getByPlaceholder('Search features…').pressSequentially('ln')
  assert.equal(await dialog().count(), 0)
  await page.getByPlaceholder('Search features…').fill('Contracts')
  assert.equal(await find('button.table-row').count(), 1)
  await view('Mind map').click()
  await page.keyboard.press('Control+k')
  await field('Find feature').fill('Contacts')
  await page.keyboard.press('Enter')
  assert.equal(await find('aside h1').innerText(), 'Contacts')
  await btn('Add link').click()
  await endpoint('To').selectOption('mail')
  await field('Link label').fill('email address')
  await confirmation('Link')
  assert.equal((await current()).links.length, 11)
  const md = await readFile(await exportFile('Design as Markdown'), 'utf8')
  assert.match(md, /Invoice only after delivery/)
  assert.doesNotMatch(md, /questions|decisions|Old question|Old decision/i)
  assert.doesNotMatch(md, /Technical design|Quote service|src\/quote|Legacy quote logic/)
  assert.match(md, /Tags · customer, product, quote, total/)
  const json = await exportFile('Project as JSON')
  const value = JSON.parse(await readFile(json, 'utf8'))
  assert.equal(value.features.length, 10)
  assert.deepEqual(value.questions, [
    { id: 'legacy', owner: 'quote', text: 'Old question', answer: 'Old decision' },
  ])
  await view('List').click()
  await find('.list-page').waitFor()
  await find('.project-btn').click()
  await menuItem('New project').click()
  await field('Project name').fill('Demo')
  await confirmation('Create project')
  await page.waitForURL('**/#/map')
  assert.equal(await find('.node').count(), 0)
  await btn('Export').click()
  assert.equal(await page.getByRole('menuitem', { name: /Mind map as PNG/ }).isDisabled(), true)
  await page.keyboard.press('Escape')
  assert.equal(await btn('Undo').isDisabled(), true)
  await find('.project-btn').click()
  await menuItem('Close project').click()
  await confirmation('Cancel')
  assert.equal(await find('.project-btn strong').innerText(), 'Demo')
  assert.equal(await find('.project-btn .unsaved').count(), 1)
  await page.evaluate(() => (window.nextFile = 'demo.json'))
  await find('.project-btn').click()
  await menuItem('Paste features').click()
  await field('Features').fill(
    'Contracts | Sales | Draft a contract | customer, contract\nChanges | Admin | Amend a contract | contract\n- Contracts',
  )
  await confirmation('Add')
  assert.equal((await current()).features.length, 2)
  await view('List').click()
  await find('.list-page').waitFor()
  assert.equal(await find('button.table-row').count(), 2)
  await page.keyboard.press('Control+z')
  await page.getByText('Add your first feature to get started.').waitFor()
  await page.keyboard.press('Control+Shift+z')
  await page.getByText('Draft a contract', { exact: true }).waitFor()
  await view('Mind map').click()
  await btn('Link features').click()
  await find('.node').filter({ hasText: 'Changes' }).click()
  await find('.node').filter({ hasText: 'Contracts' }).click()
  await confirmation('Link')
  assert.equal((await current()).links.length, 1)
  await page.evaluate(
    async (data) => {
      window.nextFile = 'duplicate.json'
      await window.writeDisk(data)
    },
    await readFile(json, 'utf8'),
  )
  await page.keyboard.press('Control+o')
  await node(id).waitFor()
  assert.equal((await current()).name, 'CRM platform')
  await node('task').click()
  await page.keyboard.press('l')
  await page.getByText('Choose the second feature').waitFor()
  await node('receipt').click()
  await field('Link label').and(find(':focus')).waitFor()
  assert.equal(await endpoint('From').inputValue(), 'task')
  assert.equal(await endpoint('To').inputValue(), 'receipt')
  await page.keyboard.press('Enter')
  await find('.project-btn .unsaved').waitFor()
  await page.keyboard.press('Control+s')
  await find('.project-btn .unsaved').waitFor({ state: 'hidden' })
  assert.equal((await page.evaluate(() => window.readDisk())).links.length, 12)
  await node('task').click()
  const box = await node('task').boundingBox()
  await page.mouse.move(box.x + 40, box.y + 30)
  await page.mouse.down()
  await page.mouse.move(box.x + 90, box.y + 30, { steps: 10 })
  await page.mouse.up()
  assert.ok((await current()).features.find((f) => f.id === 'task').x > -260)
  await btn('More options').click()
  await menuItem('Delete feature').click()
  await confirmation('Delete')
  assert.equal((await current()).features.length, 9)
  await page.evaluate(async () => {
    const p = await window.readDisk()
    p.name = 'Updated externally'
    await window.writeDisk(JSON.stringify(p))
  })
  await btn('Undo').click()
  await btn('Save').click()
  await page
    .getByRole('alert')
    .getByText(/outside the app/)
    .waitFor()
  assert.equal((await page.evaluate(() => window.readDisk())).name, 'Updated externally')
  assert.equal(await find('.node').count(), 10)
  await btn('Reload file').click()
  await confirmation('Reload file')
  await page.getByText('Updated externally', { exact: true }).waitFor()
  assert.equal(await find('.node').count(), 9)
  assert.equal(await btn('Undo').isDisabled(), true)
  assert.equal(await btn('Redo').isDisabled(), true)
  await page.evaluate(async () => {
    await window.writeDisk('invalid text')
    window.dispatchEvent(new Event('focus'))
  })
  await page
    .getByRole('alert')
    .getByText(/outside the app/)
    .waitFor()
  await btn('Reload file').click()
  await page
    .getByRole('alert')
    .getByText(/Invalid JSON/)
    .waitFor()
  assert.equal(await find('.node').count(), 9)
  await page.evaluate(() => (window.nextFile = 'recovered.json'))
  await btn('Save as…').click()
  await page.getByText('recovered.json', { exact: true }).waitFor()
  assert.equal((await page.evaluate(() => window.readDisk())).features.length, 9)
  assert.equal(await page.evaluate(() => localStorage.length), 0)

  await find('.project-btn').click()
  await menuItem('Settings').click()
  await confirmation('Choose folder')
  await dialog().getByText('Designs', { exact: true }).waitFor()
  const autoSave = dialog().getByRole('checkbox', { name: 'Auto-save' })
  await autoSave.click()
  await dialog().getByRole('checkbox', { name: 'Auto-save', checked: true }).waitFor()
  await confirmation('Done')
  const agentGuide = await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Designs')
    const read = async (name) => (await (await root.getFileHandle(name)).getFile()).text()
    const guide = await read('AGENTS.md')
    const claude = await read('CLAUDE.md')
    const writer = await (await root.getFileHandle('CLAUDE.md')).createWritable()
    await writer.write('Custom guidance')
    await writer.close()
    await root.removeEntry('AGENTS.md')
    return { guide, claude }
  })
  assert.equal(agentGuide.guide, agentGuide.claude)
  await page.reload()
  await btn('Settings').click()
  const restored = await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Designs')
    const read = async (name) => (await (await root.getFileHandle(name)).getFile()).text()
    return [await read('AGENTS.md'), await read('CLAUDE.md')]
  })
  assert.deepEqual(restored, [agentGuide.guide, 'Custom guidance'])
  await dialog().getByText('Designs', { exact: true }).waitFor()
  assert.equal(await autoSave.isChecked(), true)
  await shot('storage')
  await confirmation('Done')
  await btn('New project').click()
  await field('Project name').fill('Web portal 2')
  await confirmation('Create project')
  await find('.project-btn').getByText('web-portal-2.json', { exact: true }).waitFor()
  const autoSaved = await page.evaluate(async () => {
    const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('Designs')
    return JSON.parse(await (await (await directory.getFileHandle('web-portal-2.json')).getFile()).text())
  })
  assert.equal(autoSaved.name, 'Web portal 2')
  await find('.project-btn').click()
  await menuItem('Rename project').click()
  await field('Project name').fill('Web portal')
  await confirmation('Apply')
  await find('.project-btn').getByText('web-portal.json', { exact: true }).waitFor()
  const renamed = await page.evaluate(async () => {
    const directory = await (await navigator.storage.getDirectory()).getDirectoryHandle('Designs')
    const file = await directory.getFileHandle('web-portal.json')
    return {
      names: await Array.fromAsync(directory.keys()),
      project: JSON.parse(await (await file.getFile()).text()),
    }
  })
  assert.deepEqual(renamed.names.sort(), ['.agents', 'AGENTS.md', 'CLAUDE.md', 'web-portal.json'])
  assert.deepEqual(renamed.project, { ...autoSaved, name: 'Web portal' })
  await page.reload()
  await page.getByRole('button', { name: 'Web portal web-portal.json' }).click()
  await find('.project-btn').getByText('web-portal.json', { exact: true }).waitFor()
  assert.equal(await find('.project-btn .unsaved').count(), 0)
  await find('.project-btn').click()
  await menuItem('Settings').click()
  await confirmation('Ask where to save again')
  await confirmation('Done')
  process.stdout.write('Storage folder and auto-save survive a browser reload OK\n')

  const fallback = await browser.newPage()
  fallback.setDefaultTimeout(3000)
  fallback.on('pageerror', (err) => errors.push(err))
  await fallback.addInitScript(() => {
    window.showOpenFilePicker = undefined
    window.showSaveFilePicker = undefined
  })
  const requests = []
  fallback.on('request', (request) => {
    if (request.url() !== url && !request.url().startsWith('data:')) {
      requests.push(request.url())
    }
  })
  await fallback.context().setOffline(true)
  await fallback.goto(url + '#/list')
  await crmExample(fallback).click()
  await fallback.getByRole('heading', { name: 'Features', exact: true }).waitFor()
  assert.equal(await view('List', fallback).getAttribute('aria-current'), 'page')
  await view('Mind map', fallback).click()
  await fallback.locator('.canvas').waitFor()
  await fallback.goBack()
  await fallback.locator('.list-page').waitFor()
  await fallback.goForward()
  await fallback.locator('.canvas').waitFor()
  assert.equal(new URL(fallback.url()).hash, '#/map')
  assert.equal(await fallback.locator('html').getAttribute('lang'), 'en')
  assert.match(await fallback.locator('link[rel="icon"]').getAttribute('href'), /^data:image\//)
  assert.match(await fallback.locator('.mark').getAttribute('src'), /data:image\/svg/)
  assert.ok(await fallback.evaluate(async () => (await document.fonts.load('14px "DM Sans"')).length > 0))
  await fallback.getByText('Polaris', { exact: true }).waitFor()
  assert.equal(await fallback.title(), 'CRM platform · Polaris')
  const chooser = fallback.waitForEvent('filechooser')
  await fallback.keyboard.press('Meta+o')
  await (await chooser).setFiles(json)
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  const download = fallback.waitForEvent('download')
  await fallback.keyboard.press('Meta+s')
  assert.deepEqual(JSON.parse(await readFile(await (await download).path(), 'utf8')), value)
  await fallback.evaluate(
    (data) =>
      localStorage.setItem('functiekaart.workspace.1', JSON.stringify({ projects: [data], active: data.id })),
    value,
  )
  await fallback.reload()
  await fallback.getByRole('button', { name: /Previous version/ }).click()
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  await fallback.goto(url + '#/questions')
  await fallback.waitForURL(url + '#/map')
  await fallback.goto(url + '#/unknown')
  await fallback.waitForURL(url + '#/map')
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  assert.deepEqual(requests, [], 'The standalone app must work without other files or network requests')
  process.stdout.write('Offline routes, browser history and map fallback OK\n')
  process.stdout.write('JSON open, save, reload, conflict handling and fallback OK\n')
  assert.equal(errors.length, 0)
  process.stdout.write('Desktop flows OK\n')
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  phone.on('pageerror', (e) => errors.push(e))
  phone.setDefaultTimeout(3500)
  await phone.goto(url)
  await crmExample(phone).tap()
  await phone.locator('.project-btn').tap()
  await phone.getByRole('menuitem', { name: 'New project' }).tap()
  await phone.getByRole('dialog', { name: 'New project' }).waitFor()
  await btn('Cancel', phone).tap()
  await phone.getByRole('dialog').waitFor({ state: 'hidden' })
  await phone.locator('[data-node="people"]').tap()
  await phone.getByRole('heading', { name: 'Customers', exact: true }).waitFor()
  assert.equal(await phone.getByRole('dialog').count(), 0)
  await phone.keyboard.press('l')
  await phone.locator('aside').waitFor({ state: 'hidden' })
  await phone.locator('[data-node="quote"]').tap()
  await phone.getByRole('dialog', { name: 'Edit link' }).waitFor()
  await btn('Cancel', phone).tap()
  await phone.locator('[data-node="people"]').tap()
  await btn('Close panel', phone).tap()
  await phone.locator('[data-node="quote"]').tap()
  await phone.locator('aside').waitFor()
  await view('List', phone).tap()
  await phone.locator('.list-page').waitFor()
  await phone.locator('aside').waitFor({ state: 'hidden' })
  await phone.locator('button.table-row').first().tap()
  await phone.locator('aside').waitFor()
  await phone.goBack()
  await phone.locator('.canvas').waitFor()
  await phone.locator('aside').waitFor({ state: 'hidden' })
  await phone.locator('[data-node="quote"]').tap()
  await btn('Edit feature', phone).tap()
  await phone.getByLabel('Description').fill('Prepare an offer for a customer.')
  await btn('Apply', phone).tap()
  await phone.getByText('Prepare an offer for a customer.').waitFor()
  await view('List', phone).tap()
  await phone.locator('.table-row').filter({ hasText: 'Prepare an offer' }).tap()
  await btn('Show on map', phone).tap()
  await phone.locator('.canvas').waitFor()
  await phone.locator('aside').waitFor({ state: 'hidden' })
  assert.equal(await phone.locator('[data-node="quote"]').getAttribute('aria-pressed'), 'true')
  assert.equal(errors.length, 0)
  process.stdout.write('Touch flows OK\n')
  const responsive = await browser.newPage()
  for (const [width, height] of [
    [1440, 900],
    [1280, 800],
    [1024, 768],
    [820, 1180],
    [768, 1024],
    [390, 844],
    [320, 650],
  ]) {
    await responsive.setViewportSize({ width, height })
    if (responsive.url() === 'about:blank') {
      await responsive.goto(url)
    } else {
      await responsive.reload()
    }
    await crmExample(responsive).waitFor()
    await responsive.evaluate(() => document.fonts.ready)
    assert.ok(
      await responsive
        .locator('.project-picker')
        .evaluate((picker) => picker.scrollWidth <= picker.clientWidth),
    )
    await responsive.screenshot({ path: join(out, 'picker-' + width + '.png'), animations: 'disabled' })
    await crmExample(responsive).click()
    await responsive.locator('[data-node="quote"]').waitFor()
    await responsive.evaluate(() => document.fonts.ready)
    await responsive.waitForFunction(() => {
      const card = document.querySelector('[data-node="quote"]').getBoundingClientRect()
      const canvas = document.querySelector('.canvas').getBoundingClientRect()
      return (
        Math.abs(card.left + card.width / 2 - canvas.left - canvas.width / 2) < 1 &&
        Math.abs(card.top + card.height / 2 - canvas.top - canvas.height / 2) < 1
      )
    })
    const good = await responsive.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.node'), (n) => n.getBoundingClientRect())
      const box = document.querySelector('.canvas').getBoundingClientRect()
      const inside = cards.every(
        (a) => a.top >= box.top && a.bottom <= box.bottom && a.left >= box.left && a.right <= box.right,
      )
      const collision = cards.some((a, i) =>
        cards
          .slice(i + 1)
          .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
      )
      return inside && !collision && document.documentElement.scrollWidth <= innerWidth
    })
    assert.ok(good, 'Check card positions at ' + width)
    await responsive.screenshot({ path: join(out, width + '.png'), animations: 'disabled' })
  }
  process.stdout.write('Responsive layout OK at seven widths\n')
} catch (error) {
  await shot('failed')
  for (const issue of errors) {
    process.stderr.write((issue.stack ?? String(issue)) + '\n')
  }
  throw error
} finally {
  process.stdout.write(`Test artifacts in ${out}\n`)
  await browser.close()
}
