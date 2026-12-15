import { expect, test } from 'vitest'
import { batchAdd, parseEntries } from '#design/paste.ts'
import { matchesFeature, removeFeature, removeLink, saveLink } from '#design/project.ts'
import { validateProject } from '#design/validation.ts'
import { crm, polaris } from '#documents/examples.ts'

test('changing a link keeps its questions until its endpoints change or the link is removed', () => {
  const project = crm()
  const question = project.questions.find((q) => q.id === 'accept')!
  const link = project.links.find((l) => l.id === question.link)!
  const edited = saveLink(project, { ...link, label: 'after delivery' })
  expect(edited.questions).toEqual(project.questions)

  const reversed = saveLink(edited, { ...link, from: link.to, to: link.from })
  const removed = removeLink(edited, link.id)
  for (const updated of [reversed, removed]) {
    expect(validateProject(updated).questions.find((q) => q.id === question.id)).toEqual({
      ...question,
      link: undefined,
    })
  }
  expect(question.link).toBe('quote-receipt')
})

test('removing a feature drops its links and related questions while preserving unrelated decisions', () => {
  const p = crm()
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

test('search finds a feature by its source symbol and implementation notes', () => {
  const project = polaris()
  const search = (term: string) => project.features.filter((f) => matchesFeature(f, term)).map((f) => f.id)
  expect(search('  GEOMETRY.TS#Curve  ')).toEqual(['map'])
  expect(search('temporary position')).toEqual(['map'])
  expect(search('apps/web/src/routes/_features/map.tsx')).toEqual(['map'])
  expect(search('apps/web/src/map/useMapGestures.ts#useMapGestures')).toEqual(['map'])
  expect(search('apps/web/src/map/MapLinks.tsx#Edge')).toEqual(['map'])
  expect(search('apps/web/src/routes/_features/list.tsx')).toEqual(['features'])
  expect(search('apps/web/src/shared/ui/dialog.tsx#DialogContent')).toEqual(['features'])
  expect(search('apps/web/src/app/styles/theme.css')).toEqual(['project'])
  expect(search('apps/web/src/app/assets/polaris.svg')).toEqual(['project'])
  expect(search('apps/web/src/app/workspace/useHistory.ts#useHistory')).toEqual(['project'])
  expect(search('apps/web/src/app/workspace/useSelection.ts#useSelection')).toEqual(['features'])
  expect(search('apps/web/src/documents/useOpenDocuments.ts')).toEqual(['project'])
  expect(search('apps/web/src/documents/useFileOperations.ts#useFileConflict')).toEqual(['files'])
  expect(search('apps/web/src/documents/browserFiles.ts#download')).toEqual(['export'])
  expect(search('apps/web/src/app/AppLayout.tsx')).toEqual(['project'])
  expect(search('apps/desktop/src/main.ts#openWindow')).toEqual(['project'])
  expect(search('keyboard shortcut')).toEqual(['features', 'links', 'files'])
  expect(search('press N')).toEqual(['features'])
  expect(search('press L')).toEqual(['links'])
  expect(search('Ctrl S')).toEqual(['files'])
  expect(search('missing.ts')).toEqual([])
})

test('a pasted list preserves the existing design and skips duplicate names', () => {
  const p = crm()
  const { entries, skipped, problems } = parseEntries(
    'Name | Module | Purpose | Data\n- Customers\n- Contracts\n2. contracts\nMembers\tAdmin\tManage members\tmember, address',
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
  ['a string in suggestions', { ...crm(), suggestions: 'false' }, /suggestions/],
  ['a missing link list', { ...crm(), links: null }, /links must be an array/],
  ['a null feature', { ...crm(), features: [null] }, /features\[0\].+id/],
  ['a dangling link', { ...crm(), features: crm().features.slice(1) }, /people-contact.+contact/],
])('rejects %s', (_, project, message) => {
  expect(() => validateProject(project)).toThrow(message)
})

test.each(['features', 'links', 'questions'] as const)('rejects duplicate IDs in %s', (field) => {
  const p = crm()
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
  [{ implementation: null }, /implementation/],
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
  const p = crm()
  Object.assign(p.questions[0], fields)
  expect(() => validateProject(p)).toThrow(message)
})
