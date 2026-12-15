import { expect, test } from 'vitest'
import { batchAdd, parseEntries } from '#design/paste.ts'
import {
  canLink,
  featureTags,
  hasFeaturePair,
  matchesFeature,
  moduleNames,
  removeFeature,
  removeLink,
  saveLink,
  type Project,
} from '#design/project.ts'
import { validateProject } from '#design/validation.ts'
import { crm, polaris } from '#documents/examples.ts'

test('modules keep their first appearance and exact spelling across the editor, list and map', () => {
  const [first, second] = crm().features
  expect(moduleNames([])).toEqual([])
  expect(moduleNames([first, second, first, { ...second, group: 'sales' }])).toEqual([
    'Relationships',
    'Sales',
    'sales',
  ])
})

test('linking needs another feature and an unused pair in either direction', () => {
  const project = crm()
  const link = project.links[0]
  const pair = project.features.filter((f) => f.id === link.from || f.id === link.to)
  const single = { ...project, features: pair.slice(0, 1), links: [] }
  expect(hasFeaturePair(single)).toBe(false)
  expect(canLink(single, pair[0].id)).toBe(false)

  const unlinked = { ...single, features: pair }
  expect(hasFeaturePair(unlinked)).toBe(true)
  expect(canLink(unlinked, link.from)).toBe(true)
  expect(canLink(unlinked, link.from, link.to)).toBe(true)
  expect(canLink(unlinked, link.from, link.from)).toBe(false)
  expect(canLink(unlinked, 'missing', link.to)).toBe(false)
  expect(canLink(unlinked, link.from, 'missing')).toBe(false)
  expect(canLink(unlinked, link.from, '')).toBe(false)

  const linked = saveLink(unlinked, link)
  expect(hasFeaturePair(linked)).toBe(true)
  expect(canLink(linked, link.from)).toBe(false)
  expect(canLink(linked, link.to)).toBe(false)
  expect(canLink(linked, link.to, link.from)).toBe(false)
  expect(canLink(linked, link.to, link.from, link.id)).toBe(true)
  expect(saveLink(linked, { ...link, id: 'duplicate' })).toBe(linked)
})

test('editing a link cannot take a pair that belongs to a different link', () => {
  const project = crm()
  const [first, second] = project.links
  const changed = { ...first, from: second.to, to: second.from }
  expect(canLink(project, changed.from, changed.to, first.id)).toBe(false)
  expect(saveLink(project, changed)).toBe(project)
})

function legacyProject() {
  const questions: NonNullable<Project['questions']> = [
    { id: 'accept', owner: 'quote', other: 'receipt', link: 'quote-receipt', text: 'When to invoice?' },
    {
      id: 'invoice',
      owner: 'receipt',
      other: 'payment',
      link: 'receipt-payment',
      text: 'When is an invoice paid?',
    },
  ]
  return { ...crm(), questions }
}

test('changing a link keeps its questions until its endpoints change or the link is removed', () => {
  const project = legacyProject()
  const question = project.questions.find((q) => q.id === 'accept')!
  const link = project.links.find((l) => l.id === question.link)!
  const edited = saveLink(project, { ...link, label: 'after delivery' })
  expect(edited.questions).toEqual(project.questions)

  const reversed = saveLink(edited, { ...link, from: link.to, to: link.from })
  const removed = removeLink(edited, link.id)
  for (const updated of [reversed, removed]) {
    expect(validateProject(updated).questions?.find((q) => q.id === question.id)).toEqual({
      ...question,
      link: undefined,
    })
  }
  expect(question.link).toBe('quote-receipt')
})

test('removing a feature drops its links and related questions while preserving unrelated decisions', () => {
  const p = legacyProject()
  const invoice = p.questions.find((q) => q.id === 'invoice')!
  invoice.answer = 'Require full payment.'
  p.questions.push({ id: 'delivery', owner: 'mail', link: 'quote-mail', text: 'When should we send it?' })

  const original = structuredClone(p)
  const updated = validateProject(removeFeature(p, 'quote'))
  expect(updated.features.map((f) => f.id)).not.toContain('quote')
  expect(updated.links).toHaveLength(5)
  expect(updated.questions).toEqual([invoice])
  expect(p).toEqual(original)
})

test('search matches feature names, modules, descriptions and tags', () => {
  const project = polaris()
  const search = (term: string) => project.features.filter((f) => matchesFeature(f, term)).map((f) => f.id)
  expect(search('  MIND MAP  ')).toEqual(['map', 'export'])
  expect(search('PNG')).toEqual(['export'])
  expect(search('manage')).toEqual(['project', 'files', 'export'])
  expect(search('undo changes')).toEqual(['project'])
  expect(search('keyboard shortcut')).toEqual(['features', 'links', 'files'])
  expect(search('press N')).toEqual(['features'])
  expect(search('press L')).toEqual(['links'])
  expect(search('Ctrl S')).toEqual(['files'])
  expect(search('show on map')).toEqual(['list'])
  expect(search('connections')).toEqual(['filters'])
  expect(search('questions')).toEqual([])
  expect(search('startup')).toEqual(['project'])
  expect(search('storage')).toEqual(['files'])
  expect(search('CLAUDE.md')).toEqual(['files'])
  expect(search('polaris-design')).toEqual(['files'])
  expect(search('rename a project')).toEqual(['files'])
  expect(search('missing')).toEqual([])
})

test('tags keep the first spelling and accept separators from older designs', () => {
  expect(featureTags(' Customer, email address; customer\nEmail Address, , Quote ')).toEqual([
    'Customer',
    'email address',
    'Quote',
  ])
  expect(featureTags('')).toEqual([])
})

test('a pasted list preserves the existing design and skips duplicate names', () => {
  const p = crm()
  const { entries, skipped, problems } = parseEntries(
    'Name | Module | Description | Tags\n- Customers\n- Contracts\n2. contracts\nMembers\tAdmin\tManage members\tmember, address',
    p.features,
  )
  expect(skipped).toBe(2)
  expect(problems).toEqual([])
  const result = batchAdd(p, entries)
  expect(validateProject(result).features).toHaveLength(11)
  expect(result.features.find((n) => n.name === 'Members')?.data).toBe('member, address')
  expect(p.features).toHaveLength(9)
})

test('pasting a Markdown table reports original line numbers and keeps usable rows', () => {
  const input = [
    '| Feature | Module | Purpose | Data |',
    '| --- | --- | --- | --- |',
    '| Quotes | Sales | Prepare an offer | price, tax |',
    '| Missing | Sales | Extra | data | column |',
    '',
    '• Orders',
    'x'.repeat(71),
    'Reports\t' + 'y'.repeat(61),
  ].join('\r\n')
  const result = parseEntries(input, [])
  expect(result.entries).toEqual([
    { name: 'Quotes', group: 'Sales', purpose: 'Prepare an offer', data: 'price, tax' },
    { name: 'Orders', group: 'General', purpose: '', data: '' },
  ])
  expect(result.problems).toEqual([
    expect.stringContaining('line 4.'),
    expect.stringContaining('line 7.'),
    expect.stringContaining('line 8.'),
  ])
})

test.each([
  ['a null project', null, /does not contain a project/],
  ['an empty object', {}, /id and a name/],
  ['invalid legacy questions', { ...crm(), questions: null }, /questions must be an array/],
  ['a string in suggestions', { ...crm(), suggestions: 'false' }, /suggestions/],
  ['a missing link list', { ...crm(), links: null }, /links must be an array/],
  ['a null feature', { ...crm(), features: [null] }, /features\[0\].+id/],
  ['a dangling link', { ...crm(), features: crm().features.slice(1) }, /people-contact.+contact/],
])('rejects %s', (_, project, message) => {
  expect(() => validateProject(project)).toThrow(message)
})

test.each(['features', 'links', 'questions'] as const)('rejects duplicate IDs in %s', (field) => {
  const p = legacyProject()
  expect(() => validateProject({ ...p, [field]: [...p[field], p[field][0]] })).toThrow(
    'Duplicate id in ' + field,
  )
})

test.each([
  [{ x: Infinity }, /position/],
  [{ y: -1_000_000 }, /position/],
  [{ icon: 'missing' }, /icon/],
  [{ group: '  ' }, /name and a group/],
  [{ purpose: 42 }, /purpose/],
  [{ data: null }, /data/],
])('rejects invalid feature fields %o', (fields, message) => {
  const p = crm()
  Object.assign(p.features[0], fields)
  expect(() => validateProject(p)).toThrow(message)
})

test.each([
  ['self-referencing', 'people', 'people'],
  ['duplicate', 'people', 'quote'],
  ['reversed', 'quote', 'people'],
])('rejects a %s link', (id, from, to) => {
  const p = crm()
  p.links.push({ ...p.links[0], id, from, to })
  expect(() => validateProject(p)).toThrow(/distinct features/)
})

test.each([
  [{ kind: 'optional' }, /kind/],
  [{ note: null }, /label and note/],
  [{ from: 'missing' }, /unknown feature missing/],
])('rejects invalid link fields %o', (fields, message) => {
  const p = crm()
  Object.assign(p.links[0], fields)
  expect(() => validateProject(p)).toThrow(message)
})

test.each([
  [{ owner: 'missing' }, /owner and other/],
  [{ other: 'quote' }, /owner and other/],
  [{ other: 'people' }, /link does not match/],
  [{ link: 'missing' }, /link does not match/],
  [{ answer: false }, /optional fields/],
])('rejects invalid question fields %o', (fields, message) => {
  const p = legacyProject()
  Object.assign(p.questions[0], fields)
  expect(() => validateProject(p)).toThrow(message)
})
