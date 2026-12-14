import { expect, test } from 'vitest'
import { batchAdd } from '#design/paste.ts'
import { between, blank, removeFeature, removeLink, type Link } from '#design/project.ts'
import { validateProject } from '#design/validation.ts'
import { crm } from '#documents/examples.ts'
import { parseProject, serializeProject } from '#documents/files.ts'
import { markdown } from '#documents/markdown.ts'
import { questionsFor, recordDecision, withdrawDecision } from '#review/questions.ts'

test('CRM has five relevant questions, with one inferred from the data', () => {
  const all = questionsFor(crm())
  expect(all).toHaveLength(5)
  expect(all.filter((q) => q.owner === 'quote')).toHaveLength(2)
  expect(all.find((q) => q.other === 'mail')?.text).toMatch(/email address/)
})

test.each(['manual', 'suggested'])('withdrawing a decision reopens a %s question', (kind) => {
  const project = crm()
  const question =
    kind === 'manual' ? project.questions[0] : questionsFor(project).find((q) => q.other === 'mail')!
  const saved = recordDecision(project, question, 'Later', 'keep')
  const decision = saved.questions.find((q) => q.id === question.id)!
  const reopened = withdrawDecision(saved, decision)
  expect(question.answer).toBeUndefined()
  expect(decision.answer).toBe('Later')
  expect(reopened.questions.some((q) => q.id === question.id)).toBe(kind === 'manual')
  expect(questionsFor(reopened).find((q) => q.id === question.id)).toEqual(question)
})

test('a question can change coupling and retain the decision through export', () => {
  const p = crm()
  const q = questionsFor(p)[0]
  const next = recordDecision(p, q, 'Wait for delivery.', 'loose')
  const restored = parseProject(serializeProject(next))
  expect(questionsFor(restored).filter((q) => !q.answer)).toHaveLength(4)
  expect(between(restored, 'quote', 'receipt')?.kind).toBe('loose')
  expect(markdown(restored)).toContain('Wait for delivery.')
  expect(markdown(restored)).toContain('Loose → Billing')
  expect(between(p, 'quote', 'receipt')?.kind).toBe('direct')
})

test('a suggested dependency disappears when resolved, the decision remains', () => {
  const p = crm()
  const q = questionsFor(p).find((q) => q.other === 'mail')!
  const link: Link = { id: 'link', from: q.owner, to: q.other!, kind: 'loose', label: 'uses', note: '' }
  const answer = 'Let the address book manage the addresses.'
  const next = recordDecision(p, q, answer, 'connect', link)
  expect(questionsFor(next)).toHaveLength(5)
  expect(questionsFor(next).find((a) => a.id === q.id)).toMatchObject({ answer, link: 'link' })
  expect(between(next, 'mail', 'contact')).toEqual(link)
  expect(questionsFor(removeFeature(next, 'mail')).some((a) => a.id === q.id)).toBe(false)
})

test('new direct links between modules prompt a question, loose links do not', () => {
  const p = crm()
  p.links.push({ id: 'extra', from: 'task', to: 'quote', label: 'start', note: '', kind: 'direct' })
  expect(questionsFor(p).find((q) => q.link === 'extra')?.owner).toBe('task')
  p.links.at(-1)!.kind = 'loose'
  expect(questionsFor(p).some((q) => q.link === 'extra')).toBe(false)
})

test('a feature that loses its last link gets a question about working on its own', () => {
  const next = validateProject(removeLink(crm(), 'people-task'))
  expect(questionsFor(next)).toContainEqual(expect.objectContaining({ id: 'alone:task', owner: 'task' }))
})

test('many features sharing a single term generate at most one question per new feature', () => {
  const p = blank('Demo')
  const result = batchAdd(
    p,
    Array.from({ length: 50 }, (_, i) => ({ name: 'Unit ' + i, group: 'X', purpose: '', data: 'customer' })),
  )
  expect(questionsFor(result)).toHaveLength(0)
  expect(questionsFor({ ...result, suggestions: true })).toHaveLength(49)
})

test('turning off suggested questions retains manual questions and prior decisions', () => {
  const p = crm()
  const pending = questionsFor(p).at(-1)!
  const resolved = recordDecision(p, pending, 'Keep a single source.', 'keep')
  const manual = { ...resolved, suggestions: false }
  expect(questionsFor(manual)).toHaveLength(5)
  expect(questionsFor(manual).at(-1)?.answer).toBe('Keep a single source.')
  expect(questionsFor({ ...p, suggestions: false })).toHaveLength(4)
})

test('older projects without a suggestions setting still get one question per pair sharing data', () => {
  const p = crm()
  delete p.suggestions
  p.features.find((f) => f.id === 'mail')!.data = ' CONTACT ; Email Address\ncontact'
  const shared = questionsFor(p).filter((q) => q.owner === 'contact' && q.other === 'mail')
  expect(shared).toHaveLength(1)
  expect(shared[0].text).toContain('“CONTACT”')
})

test('withdrawing a decision drops a suggestion that no longer applies', () => {
  const p = crm()
  const question = questionsFor(p).find((q) => q.other === 'mail')!
  const saved = recordDecision(p, question, 'Share the address book.', 'keep')
  saved.features.find((f) => f.id === 'mail')!.data = 'attachment'
  const decision = questionsFor(saved).find((q) => q.id === question.id)!
  expect(decision.answer).toBe('Share the address book.')
  const reopened = withdrawDecision(saved, decision)
  expect(questionsFor(reopened)).toEqual(p.questions)
})

test('a decision cannot add a second link in the opposite direction', () => {
  const p = crm()
  const question = { id: 'updates', owner: 'quote', other: 'people', text: 'Send updates to customers?' }
  const link: Link = { id: 'reverse', from: 'quote', to: 'people', kind: 'loose', label: '', note: '' }
  const saved = validateProject(recordDecision(p, question, '  Use existing data.  ', 'connect', link))
  expect(saved.links).toEqual(p.links)
  expect(saved.questions).toContainEqual({ ...question, answer: 'Use existing data.' })
})
