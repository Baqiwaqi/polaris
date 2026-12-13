import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { readFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const out = await mkdtemp(join(tmpdir(), 'functiekaart-'))
const browser = await chromium.launch({ channel: 'chrome' })
const url = pathToFileURL('index.html').href
const errors = []
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(2800)
page.on('pageerror', (err) => errors.push(err))
const find = (s) => page.locator(s)
const btn = (name, root = page) => root.getByRole('button', { name, exact: true })
const dialog = () => find('dialog[open]')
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
  route.fulfill({ path: 'index.html', contentType: 'text/html' }),
)
await page.addInitScript(() => {
  window.nextFile = 'ontwerp.json'
  const handle = async () =>
    (await navigator.storage.getDirectory()).getFileHandle(window.nextFile, { create: true })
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
  await btn('Opslaan').click()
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
  await find('.project-btn').click()
  await find('.projects button').filter({ hasText: 'Voorbeeld met broncode' }).click()
  await btn('Technisch').click()
  await page.getByText('src/Map.tsx#Canvas', { exact: true }).waitFor()
  await shot('walkthrough')
  await page.keyboard.press('Control+k')
  await field('Zoek functie').fill('src/files.ts')
  await page.keyboard.press('Enter')
  assert.equal(await find('aside h1').innerText(), 'useDocuments')
  await find('.project-btn').click()
  await find('.projects button').filter({ hasText: 'CRM-platform' }).click()
  await node('people').click()
  assert.equal(await find('aside h1').innerText(), 'Klanten')
  await node('quote').click()
  assert.equal(await find('aside h1').innerText(), 'Offertes')
  await btn('Filteren').click()
  await btn('Selectie en koppelingen').click()
  assert.equal(await find('[data-node]').count(), 5)
  await btn('Filteren').click()
  await btn('Alle functies').click()
  assert.equal(await find('[data-node]').count(), 9)
  await find('.prompt').first().click()
  await shot('decision')
  await field('Besluit').fill('Pas factureren na levering.')
  await dialog().getByRole('checkbox').check()
  await confirmation('Besluit vastleggen')
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'loose')
  await btn('Ongedaan maken').click()
  assert.equal((await current()).links.find((l) => l.id === 'quote-receipt').kind, 'direct')
  await btn('Opnieuw').click()
  await saved()
  await page.reload()
  await btn('JSON openen').click()
  await page.getByText('ontwerp.json', { exact: true }).waitFor()
  assert.equal(await find('.nav-count').innerText(), '4')
  await btn('Technisch').click()
  assert.equal(await find('aside h1').innerText(), 'Offerteservice')
  await shot('technical')
  await btn('Functie bewerken').click()
  await field('Component').fill('Offertebeheer')
  await field('Bronverwijzingen').fill('src/offerte.ts#opslaan\nsrc/offerte.test.ts')
  await field('Hoe werkt dit in de code?').fill('Akkoord start een controle bij de klant.')
  await confirmation('Toepassen')
  assert.deepEqual((await current()).features.find((f) => f.id === 'quote').sources, [
    'src/offerte.ts#opslaan',
    'src/offerte.test.ts',
  ])
  assert.equal(await find('aside h1').innerText(), 'Offertebeheer')
  await btn('Functioneel').click()
  await btn('Functie toevoegen').click()
  await shot('feature')
  await field('Naam').fill('Contracten')
  await field('Module').fill('Verkoop')
  await field('Gegevens').fill('klant, contract')
  await confirmation('Functie toevoegen')
  assert.equal(await find('aside h1').innerText(), 'Contracten')
  const id = (await current()).features.at(-1).id
  await btn('Koppeling toevoegen').click()
  await field('Naar').selectOption('people')
  await field('Relatie op de kaart').fill('klant')
  await shot('link')
  await confirmation('Koppelen')
  assert.equal((await current()).links.length, 10)
  await btn('Ontwerpvraag toevoegen').click()
  await field('Bij welke koppeling?').selectOption({ index: 1 })
  await field('Ontwerpvraag').fill('Mag een contract worden verlengd?')
  await confirmation('Vraag toevoegen')
  assert.ok((await current()).questions.at(-1).link)
  await page.locator('nav button').last().click()
  await shot('questions')
  await page.getByText('Mag een contract worden verlengd?').click()
  await btn('Vraag bewerken').click()
  await field('Toelichting').fill('Sommige klanten hebben een uiterste datum.')
  await confirmation('Toepassen')
  await page.getByText('Mag een contract worden verlengd?').click()
  await page
    .locator('dialog')
    .getByText(/uiterste datum/)
    .waitFor()
  await field('Besluit').fill('Ja, na goedkeuring.')
  await confirmation('Besluit vastleggen')
  await page.getByRole('button', { name: /Besluiten/ }).click()
  await page.getByText('Pas factureren na levering.').waitFor()
  await btn('Lijst').click()
  await shot('list')
  await page.getByPlaceholder('Zoek een functie…').fill('Contracten')
  assert.equal(await find('button.table-row').count(), 1)
  await btn('Mindmap').click()
  await page.keyboard.press('Control+k')
  await field('Zoek functie').fill('Contacten')
  await page.keyboard.press('Enter')
  assert.equal(await find('aside h1').innerText(), 'Contacten')
  await find('.prompt').first().click()
  await dialog().getByRole('checkbox').check()
  await field('Besluit').fill('Gebruik steeds het laatst bekende e-mailadres.')
  await confirmation('Besluit vastleggen')
  assert.equal((await current()).links.length, 11)
  const exportFile = async (label) => {
    await btn('Exporteren').click()
    const file = page.waitForEvent('download')
    await page.getByText(label, { exact: false }).first().click()
    const dl = await file
    const path = join(out, dl.suggestedFilename())
    await dl.saveAs(path)
    return path
  }
  const md = await readFile(await exportFile('Ontwerp als Markdown'), 'utf8')
  assert.match(md, /Pas factureren na levering/)
  assert.match(md, /src\/offerte.ts#opslaan/)
  const json = await exportFile('Project als JSON')
  const value = JSON.parse(await readFile(json, 'utf8'))
  assert.equal(value.features.length, 10)
  await find('.project-btn').click()
  await btn('Nieuw project').click()
  await field('Projectnaam').fill('Proef')
  await confirmation('Project maken')
  assert.equal(await find('.node').count(), 0)
  await page.evaluate(() => (window.nextFile = 'proef.json'))
  await find('.project-btn').click()
  await btn('Functies plakken').click()
  await field('Functies').fill(
    'Contracten | Verkoop | Contract opstellen | klant, contract\nMutaties | Beheer | Contract aanpassen | contract\n- Contracten',
  )
  await confirmation('Toevoegen')
  assert.equal((await current()).features.length, 2)
  assert.equal(await find('.nav-count').count(), 0)
  await page.locator('nav button').last().click()
  await find('.suggestion-toggle input').check()
  assert.equal(await find('.nav-count').innerText(), '1')
  await btn('Mindmap').click()
  await find('.question-dot').first().click()
  await dialog().getByRole('checkbox').check()
  await field('Besluit').fill('Mutaties hebben een contract nodig.')
  await confirmation('Besluit vastleggen')
  assert.equal((await current()).links.length, 1)
  await page.evaluate(
    async (data) => {
      window.nextFile = 'duplicaat.json'
      await window.writeDisk(data)
    },
    await readFile(json, 'utf8'),
  )
  await btn('JSON openen').click()
  await node(id).waitFor()
  assert.equal((await current()).name, 'CRM-platform')
  await btn('Functies koppelen').click()
  await node('task').click()
  await node('receipt').click()
  await confirmation('Koppelen')
  assert.equal((await current()).links.length, 12)
  await node('task').click()
  const box = await node('task').boundingBox()
  await page.mouse.move(box.x + 40, box.y + 30)
  await page.mouse.down()
  await page.mouse.move(box.x + 90, box.y + 30, { steps: 10 })
  await page.mouse.up()
  assert.ok((await current()).features.find((f) => f.id === 'task').x > -260)
  await btn('Meer opties').click()
  await btn('Functie verwijderen').click()
  await confirmation('Verwijderen')
  assert.equal((await current()).features.length, 9)
  await page.evaluate(async () => {
    const p = await window.readDisk()
    p.name = 'Extern bijgewerkt'
    await window.writeDisk(JSON.stringify(p))
  })
  await btn('Ongedaan maken').click()
  await btn('Opslaan').click()
  await page
    .getByRole('alert')
    .getByText(/buiten de app/)
    .waitFor()
  assert.equal((await page.evaluate(() => window.readDisk())).name, 'Extern bijgewerkt')
  assert.equal(await find('.node').count(), 10)
  await btn('Opnieuw inlezen').click()
  await confirmation('Opnieuw inlezen')
  await page.getByText('Extern bijgewerkt', { exact: true }).waitFor()
  assert.equal(await find('.node').count(), 9)
  await page.evaluate(async () => {
    await window.writeDisk('ongeldige tekst')
    window.dispatchEvent(new Event('focus'))
  })
  await page
    .getByRole('alert')
    .getByText(/buiten de app/)
    .waitFor()
  await btn('Opnieuw inlezen').click()
  await page
    .getByRole('alert')
    .getByText(/Ongeldige JSON/)
    .waitFor()
  assert.equal(await find('.node').count(), 9)
  await page.evaluate(() => (window.nextFile = 'hersteld.json'))
  await btn('Opslaan als…').click()
  await page.getByText('hersteld.json', { exact: true }).waitFor()
  assert.equal((await page.evaluate(() => window.readDisk())).features.length, 9)
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  const fallback = await browser.newPage()
  fallback.setDefaultTimeout(3000)
  await fallback.addInitScript(() => {
    window.showOpenFilePicker = undefined
    window.showSaveFilePicker = undefined
  })
  await fallback.goto(url)
  const chooser = fallback.waitForEvent('filechooser')
  await btn('JSON openen', fallback).click()
  await (await chooser).setFiles(json)
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  const download = fallback.waitForEvent('download')
  await btn('Opslaan', fallback).click()
  assert.deepEqual(JSON.parse(await readFile(await (await download).path(), 'utf8')), value)
  await fallback.evaluate(
    (data) =>
      localStorage.setItem('functiekaart.workspace.1', JSON.stringify({ projects: [data], active: data.id })),
    value,
  )
  await fallback.reload()
  await fallback.getByText('Vorige versie', { exact: true }).waitFor()
  await fallback.locator('[data-node="' + id + '"]').waitFor()
  console.log('JSON open, save, reload, conflict handling and fallback OK')
  assert.equal(errors.length, 0)
  console.log('Desktop flows OK')
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  phone.on('pageerror', (e) => errors.push(e))
  phone.setDefaultTimeout(3500)
  await phone.goto(url)
  await phone.locator('[data-node="quote"]').tap()
  await phone.locator('aside').waitFor()
  await phone.locator('.prompt').first().tap()
  await phone.getByLabel('Besluit', { exact: true }).fill('Na levering')
  await btn('Besluit vastleggen', phone).tap()
  await btn('Paneel sluiten', phone).tap()
  await phone.locator('.question-dot').first().tap()
  await phone.locator('dialog').waitFor()
  assert.equal(errors.length, 0)
  console.log('Touch flows OK')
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
  console.log('Responsive layout OK at seven widths')
} catch (err) {
  await shot('failed')
  console.error(errors)
  throw err
} finally {
  console.log('Test artifacts in', out)
  await browser.close()
}
