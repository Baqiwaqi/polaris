import { expect, test } from 'vitest'
import { createWorkspaceStore } from '#app/workspace/store.ts'
import { blank } from '#design/project.ts'
import { crm, polaris } from '#documents/examples.ts'

test('each workspace starts with its own selection, map settings, dialog and history', () => {
  const project = crm()
  const first = createWorkspaceStore(project, false)
  const { select, setLayer, setCenter, record, open } = first.getState().actions
  expect(first.getState().selected).toBe('quote')
  select('contact')
  setLayer('tech')
  setCenter({ x: 25, y: 45 })
  record(project)
  open({ kind: 'search' })

  const second = createWorkspaceStore(polaris(), true)
  expect(second.getState()).toMatchObject({
    selected: 'map',
    details: false,
    layer: 'function',
    center: { x: 0, y: 0 },
    past: [],
    future: [],
  })
  expect(second.getState().dialog).toBeUndefined()
  expect(createWorkspaceStore(blank('New project'), false).getState().selected).toBe('')
  expect(first.getState()).toMatchObject({ selected: 'contact', layer: 'tech', dialog: { kind: 'search' } })
})

test('closing a compact panel keeps the selection and closing the desktop panel clears it', () => {
  const { getState } = createWorkspaceStore(crm(), true)
  const { select, closePanel, dismissPanel, setCompact } = getState().actions
  select('contact')
  expect(getState().details).toBe(true)
  closePanel()
  expect(getState()).toMatchObject({ selected: 'contact', details: false })
  select('people')
  dismissPanel()
  expect(getState()).toMatchObject({ selected: 'people', details: false })
  setCompact(false)
  dismissPanel()
  expect(getState()).toMatchObject({ selected: 'people', details: true })
  closePanel()
  expect(getState()).toMatchObject({ selected: '', details: false })
  setCompact(true)
  expect(getState().details).toBe(false)
})

test('repeating a search requests focus again, even for the same feature', () => {
  const { getState } = createWorkspaceStore(crm(), true)
  const { focusFeature } = getState().actions
  focusFeature('quote')
  const previous = getState().focus
  focusFeature('quote')
  expect(getState().focus).not.toBe(previous)
  expect(getState()).toMatchObject({ selected: 'quote', focus: { id: 'quote' }, details: true })
})

test('undo and redo restore versions in order and a new edit discards redo', () => {
  const first = blank('First')
  const second = { ...first, name: 'Second' }
  const third = { ...first, name: 'Third' }
  const { getState } = createWorkspaceStore(first, false)
  const { record, undo, redo, open, close } = getState().actions
  expect(undo(first)).toBeUndefined()
  open({ kind: 'rename' })
  close()
  expect(getState().dialog).toBeUndefined()
  open({ kind: 'rename' })
  record(first)
  expect(getState().dialog).toBeUndefined()
  record(second)
  expect(undo(third)).toBe(second)
  expect(undo(second)).toBe(first)
  expect(redo(first)).toBe(second)
  expect(redo(second)).toBe(third)
  expect(undo(third)).toBe(second)
  record(second)
  expect(redo({ ...second, name: 'Fourth' })).toBeUndefined()
})

test('only the last 60 edits can be undone', () => {
  const project = blank('First')
  const { record, undo } = createWorkspaceStore(project, false).getState().actions
  let current = project
  for (let i = 1; i <= 61; i++) {
    record(current)
    current = { ...project, name: String(i) }
  }
  for (let i = 60; i > 0; i--) {
    current = undo(current)!
    expect(current.name).toBe(String(i))
  }
  expect(undo(current)).toBeUndefined()
})
