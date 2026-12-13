import test from 'node:test'
import assert from 'node:assert/strict'
import { crm } from '../src/crm.ts'
import {
  between,
  freePosition,
  markdown,
  questionsFor,
  recordDecision,
  removeFeature,
  removeLink,
  validateProject,
  type Link,
} from '../src/model.ts'

test('CRM has five relevant questions, with one inferred from the data', () => {
  const all = questionsFor(crm())
  assert.equal(all.length, 5)
  assert.equal(all.filter((q) => q.owner === 'quote').length, 2)
  assert.match(all.at(-1)!.text, /e-mailadres/)
})
test('a question can change coupling and retain the decision through export', () => {
  const p = crm(),
    q = questionsFor(p)[0]
  const next = recordDecision(p, q, 'Wacht op levering.', 'loose')
  const restored = validateProject(JSON.parse(JSON.stringify(next)))
  assert.equal(questionsFor(restored).filter((q) => !q.answer).length, 4)
  assert.equal(between(restored, 'quote', 'receipt')?.kind, 'loose')
  assert.match(markdown(restored), /Wacht op levering\./)
  assert.match(markdown(restored), /Los → Facturatie/)
  assert.equal(between(p, 'quote', 'receipt')?.kind, 'direct')
})
test('a suggested dependency disappears when resolved, the decision remains', () => {
  const p = crm()
  const q = questionsFor(p).find((q) => q.other === 'mail')!
  const link: Link = { id: 'link', from: q.owner, to: q.other!, kind: 'loose', label: 'gebruikt', note: '' }
  const next = recordDecision(p, q, 'Laat het adresboek de adressen beheren.', 'connect', link)
  assert.equal(questionsFor(next).length, 5)
  assert.ok(questionsFor(next).find((a) => a.id === q.id)?.answer)
  assert.equal(between(next, 'mail', 'contact')!.id, 'link')
  assert.equal(
    questionsFor(removeFeature(next, 'mail')).some((a) => a.id === q.id),
    false,
  )
})
test('new direct links between modules prompt a question, loose links do not', () => {
  const p = crm()
  p.links.push({ id: 'extra', from: 'task', to: 'quote', label: 'start', note: '', kind: 'direct' })
  assert.equal(questionsFor(p).find((q) => q.link === 'extra')?.owner, 'task')
  p.links.at(-1)!.kind = 'loose'
  assert.equal(
    questionsFor(p).some((q) => q.link === 'extra'),
    false,
  )
  const next = removeLink(crm(), 'people-task')
  assert.ok(questionsFor(next).some((q) => q.id === 'alone:task'))
  assert.doesNotThrow(() => validateProject(removeLink(p, 'quote-receipt')))
})
test('invalid backups, dangling endpoints, unsafe coordinates and duplicate links are rejected', () => {
  const p = crm()
  assert.throws(() => validateProject({}))
  assert.throws(() => validateProject({ ...p, features: p.features.slice(1) }))
  assert.throws(() => validateProject({ ...p, links: [...p.links, { ...p.links[0], id: 'copy' }] }))
  p.features[0].x = Infinity
  assert.throws(() => validateProject(p))
})
test('new positions do not overlap existing cards', () => {
  const p = crm()
  for (let i = 0; i < 35; i++) {
    const pt = freePosition(p.features, { x: 0, y: 0 })
    assert.ok(p.features.every((n) => Math.abs(pt.x - n.x) > 245 || Math.abs(pt.y - n.y) > 110))
    p.features.push({ ...p.features[0], ...pt })
  }
})

import { batchAdd, parseEntries } from '../src/paste.ts'
import { blank } from '../src/model.ts'
test('a pasted list preserves the existing design and skips duplicate names', () => {
  const p = crm()
  const { entries, skipped, problems } = parseEntries(
    'Naam | Module | Doel | Gegevens\n- Klanten\n- Contracten\n2. contracten\nLeden\tBeheer\tBeheer leden\tlid, adres',
    p.features,
  )
  assert.equal(skipped, 2)
  assert.equal(problems.length, 0)
  const result = batchAdd(p, entries)
  assert.equal(result.features.length, 11)
  assert.equal(result.features.find((n) => n.name === 'Leden')?.data, 'lid, adres')
  assert.equal(p.features.length, 9)
})
test('many functions sharing a single term generate at most one question per new function', () => {
  const p = blank('Proef')
  const result = batchAdd(
    p,
    Array.from({ length: 50 }, (_, i) => ({ name: 'Unit ' + i, group: 'X', purpose: '', data: 'klant' })),
  )
  assert.equal(questionsFor(result).length, 0)
  assert.equal(questionsFor({ ...result, suggestions: true }).length, 49)
})
import { curve } from '../src/geometry.ts'
test('a connection across an occupied row or column goes around the middle card', () => {
  const layout = { w: 216, h: 88, sx: 1, sy: 1 }
  const obstacles = [{ x: 0, y: 0 }]
  assert.ok(Math.abs(curve({ x: -360, y: 0 }, { x: 360, y: 0 }, layout, obstacles).label.y) > 44)
  assert.ok(Math.abs(curve({ x: 0, y: 200 }, { x: 0, y: -200 }, layout, obstacles).label.x) > 108)
})
