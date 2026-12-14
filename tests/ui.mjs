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
const view = (name, root = page) => root.getByRole('navigation', { name: 'View' }).getByRole('link', { name })
const menuItem = (name) => page.getByRole('menuitem', { name, exact: true })
const dialog = () => page.getByRole('dialog')
const field = (name) => dialog().getByLabel(name)
const node = (id) => find('[data-node="' + id + '"]')
const shot = async (n) => {
  await page.waitForTimeout(210)
  await page.screenshot({ path: join(out, n + '.png') })
}
const confirmation = async (name) => btn(name, dialog()).click()
// Only replace the system picker. Chrome itself reads, stages and commits the
// files in its private filesystem. An in-memory response avoids a test server.
await page.route('http://localhost/**', (route) =>
  route.fulfill({ path: artifact, contentType: 'text/html' }),
)
await page.addInitScript(() => {
  window.nextFile = 'design.json'
  const storage = navigator.storage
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
  await find('.project-btn').click()
  await page.getByRole('menuitem').filter({ hasText: 'Code walkthrough' }).click()
  await btn('Technical').click()
  await page.getByText('apps/web/src/map/Canvas.tsx#Canvas', { exact: true }).waitFor()
  await shot('walkthrough')
  await page.keyboard.press('Control+k')
  await field('Find feature').fill('apps/web/src/documents/files.ts')
  await page.keyboard.press('Enter')
  assert.equal(await find('aside h1').innerText(), 'useDocuments')
  await find('.project-btn').click()
  await page.getByRole('menuitem').filter({ hasText: 'CRM platform' }).click()
  await node('people').click()
  assert.equal(await find('aside h1').innerText(), 'Customers')
  await view('List').click()
  await find('.list-page').waitFor()
  assert.equal(await find('aside h1').innerText(), 'Customers')
  await find('button.table-row').filter({ hasText: 'Contacts' }).click()
  await view('Questions').click()
  await find('.questions-page').waitFor()
  assert.equal(await find('aside').count(), 0)
  await view('Mind map').click()
  await node('contact').waitFor()
  assert.equal(await find('aside h1').innerText(), 'Contacts')
  await node('quote').click()
  assert.equal(await find('aside h1').innerText(), 'Quotes')
  await btn('Filter').click()
  await menuItem('Selection and links').click()
  assert.equal(await find('[data-node]').count(), 5)
  await btn('Filter').click()
  await menuItem('All features').click()
  assert.equal(await find('[data-node]').count(), 9)
  await find('.prompt').first().click()
  await shot('decision')
  await field('Decision').fill('Invoice only after delivery.')
  await dialog().getByRole('checkbox').check()
  await confirmation('Record decision')
  await btn('All design questions').click()
  await find('.questions-page').waitFor()
  await page.goBack()
  await node('quote').waitFor()
  assert.equal(await find('.project-btn .unsaved').count(), 1)
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'loose')
  await btn('Undo').click()
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'direct')
  await btn('Redo').click()
  await saved()
  await page.reload()
  await btn('Open JSON').click()
  await page.getByText('design.json', { exact: true }).waitFor()
  assert.equal(await find('.nav-count').innerText(), '4')
  await btn('Technical').click()
  assert.equal(await find('aside h1').innerText(), 'Quote service')
  await shot('technical')
  await btn('Edit feature').click()
  await field('Component').fill('Quote manager')
  await field('Source references').fill('src/quote.ts#save\nsrc/quote.test.ts')
  await field('How does the code work?').fill('Acceptance triggers a customer check.')
  await confirmation('Apply')
  assert.deepEqual((await current()).features.find((f) => f.id === 'quote').sources, [
    'src/quote.ts#save',
    'src/quote.test.ts',
  ])
  assert.equal(await find('aside h1').innerText(), 'Quote manager')
  await btn('Functional').click()
  await btn('Add feature').click()
  await shot('feature')
  await field('Name').fill('Contracts')
  await field('Module').fill('Sales')
  await field('Data').fill('customer, contract')
  await confirmation('Add feature')
  assert.equal(await find('aside h1').innerText(), 'Contracts')
  const id = (await current()).features.at(-1).id
  await btn('Add link').click()
  await dialog().getByRole('combobox', { name: 'To', exact: true }).selectOption('people')
  await field('Link label').fill('customer')
  await shot('link')
  await confirmation('Link')
  assert.equal((await current()).links.length, 10)
  await btn('Add design question').click()
  await field('Which link?').selectOption({ index: 1 })
  await field('Design question').fill('Can a contract be renewed?')
  await confirmation('Add question')
  assert.ok((await current()).questions.at(-1).link)
  await view('Questions').click()
  await page.waitForURL('**/#/questions')
  await shot('questions')
  await page.getByText('Can a contract be renewed?').click()
  await btn('Edit question').click()
  await field('Context').fill('Some customers have a deadline.')
  await confirmation('Apply')
  await page.getByText('Can a contract be renewed?').click()
  await page
    .getByRole('dialog')
    .getByText(/deadline/)
    .waitFor()
  await field('Decision').fill('Yes, after approval.')
  await confirmation('Record decision')
  await page.getByRole('button', { name: /Decisions/ }).click()
  await page.getByText('Invoice only after delivery.').waitFor()
  await view('List').click()
  await shot('list')
  await page.getByPlaceholder('Search features…').fill('Contracts')
  assert.equal(await find('button.table-row').count(), 1)
  await view('Mind map').click()
  await page.keyboard.press('Control+k')
  await field('Find feature').fill('Contacts')
  await page.keyboard.press('Enter')
  assert.equal(await find('aside h1').innerText(), 'Contacts')
  await find('.prompt').first().click()
  await dialog().getByRole('checkbox').check()
  await field('Decision').fill('Always use the latest email address.')
  await confirmation('Record decision')
  assert.equal((await current()).links.length, 11)
  const exportFile = async (label) => {
    await btn('Export').click()
    const file = page.waitForEvent('download')
    await page.getByText(label, { exact: false }).first().click()
    const dl = await file
    const path = join(out, dl.suggestedFilename())
    await dl.saveAs(path)
    return path
  }
  const md = await readFile(await exportFile('Design as Markdown'), 'utf8')
  assert.match(md, /Invoice only after delivery/)
  assert.match(md, /src\/quote.ts#save/)
  const json = await exportFile('Project as JSON')
  const value = JSON.parse(await readFile(json, 'utf8'))
  assert.equal(value.features.length, 10)
  await view('List').click()
  await find('.list-page').waitFor()
  await find('.project-btn').click()
  await menuItem('New project').click()
  await field('Project name').fill('Demo')
  await confirmation('Create project')
  await page.waitForURL('**/#/map')
  assert.equal(await find('.node').count(), 0)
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
  assert.equal(await find('.nav-count').count(), 0)
  await view('Questions').click()
  await find('.suggestion-toggle').getByRole('checkbox').check()
  assert.equal(await find('.nav-count').innerText(), '1')
  await view('List').click()
  await find('.list-page').waitFor()
  await page.keyboard.press('Control+z')
  await find('.nav-count').waitFor({ state: 'detached' })
  await page.keyboard.press('Control+Shift+z')
  assert.equal(await find('.nav-count').innerText(), '1')
  await view('Mind map').click()
  await find('.question-dot').first().click()
  await dialog().getByRole('checkbox').check()
  await field('Decision').fill('Changes require a contract.')
  await confirmation('Record decision')
  assert.equal((await current()).links.length, 1)
  await page.evaluate(
    async (data) => {
      window.nextFile = 'duplicate.json'
      await window.writeDisk(data)
    },
    await readFile(json, 'utf8'),
  )
  await btn('Open JSON').click()
  await node(id).waitFor()
  assert.equal((await current()).name, 'CRM platform')
  await btn('Link features').click()
  await node('task').click()
  await node('receipt').click()
  await confirmation('Link')
  assert.equal((await current()).links.length, 12)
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
  await fallback.getByRole('heading', { name: 'Features', exact: true }).waitFor()
  assert.equal(await view('List', fallback).getAttribute('aria-current'), 'page')
  await view('Questions', fallback).click()
  await fallback.locator('.questions-page').waitFor()
  assert.equal(new URL(fallback.url()).hash, '#/questions')
  await fallback.goBack()
  await fallback.locator('.list-page').waitFor()
  await fallback.goForward()
  await fallback.locator('.questions-page').waitFor()
  await fallback.locator('.question-owner').first().click()
  await fallback.locator('.canvas').waitFor()
  assert.equal(new URL(fallback.url()).hash, '#/map')
  assert.equal(await fallback.locator('html').getAttribute('lang'), 'en')
  assert.match(await fallback.locator('link[rel="icon"]').getAttribute('href'), /^data:image\//)
  assert.match(await fallback.locator('.mark').getAttribute('src'), /data:image\/svg/)
  assert.ok(await fallback.evaluate(async () => (await document.fonts.load('14px "DM Sans"')).length > 0))
  await fallback.getByText('Polaris', { exact: true }).waitFor()
  assert.equal(await fallback.title(), 'CRM platform · Polaris')
  const chooser = fallback.waitForEvent('filechooser')
  await btn('Open JSON', fallback).click()
  await (await chooser).setFiles(json)
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  const download = fallback.waitForEvent('download')
  await btn('Save', fallback).click()
  assert.deepEqual(JSON.parse(await readFile(await (await download).path(), 'utf8')), value)
  await fallback.evaluate(
    (data) =>
      localStorage.setItem('functiekaart.workspace.1', JSON.stringify({ projects: [data], active: data.id })),
    value,
  )
  await fallback.reload()
  await fallback.getByText('Previous version', { exact: true }).waitFor()
  await fallback.locator('[data-node="' + id + '"]').waitFor()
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
  await phone.locator('.project-btn').tap()
  await phone.getByRole('menuitem', { name: 'New project' }).tap()
  await phone.getByRole('dialog', { name: 'New project' }).waitFor()
  await btn('Cancel', phone).tap()
  await phone.getByRole('dialog').waitFor({ state: 'hidden' })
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
  await phone.locator('.prompt').first().tap()
  await phone.getByLabel('Decision', { exact: true }).fill('After delivery')
  await btn('Record decision', phone).tap()
  await btn('Close panel', phone).tap()
  await phone.locator('.question-dot').first().tap()
  await phone.getByRole('dialog').waitFor()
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
    await responsive.goto(url)
    await responsive.waitForFunction(() => document.querySelector('.node'))
    await responsive.evaluate(() => document.fonts.ready)
    await responsive.waitForTimeout(150)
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
    await responsive.screenshot({ path: join(out, width + '.png') })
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
