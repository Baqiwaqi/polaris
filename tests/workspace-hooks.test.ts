// @vitest-environment happy-dom
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { act, createElement, createRef, Fragment, useImperativeHandle } from 'react'
import { createRoot } from 'react-dom/client'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { AppLayout } from '#app/AppLayout.tsx'
import { useWorkspace, useWorkspaceState } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useFeaturePanel, useSelection, useShowOnMap } from '#app/workspace/useSelection.ts'
import { blank } from '#design/project.ts'

function useSession() {
  return {
    ...useWorkspace(),
    ...useHistory(),
    selection: useFeaturePanel(),
    showOnMap: useShowOnMap(),
    editor: useEditor(),
    dialog: useWorkspaceState((s) => s.dialog),
  }
}

beforeAll(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
})
afterAll(() => vi.unstubAllGlobals())

async function workspace() {
  const session = createRef<ReturnType<typeof useSession>>()
  const renderSelection = vi.fn<(id: string) => void>()
  function Selection() {
    renderSelection(useSelection().selected)
    return null
  }
  function Session() {
    const value = useSession()
    useImperativeHandle(session, () => value)
    return null
  }
  function View() {
    return createElement(Fragment, null, createElement(Selection), createElement(Session))
  }

  const root = createRootRoute({ component: AppLayout })
  const routes = ['map', 'list'].map((path) =>
    createRoute({ getParentRoute: () => root, path, component: View }),
  )
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ['/list'] }),
    routeTree: root.addChildren(routes),
  })
  const app = createRoot(document.createElement('div'))
  await router.load()
  await act(async () => app.render(createElement(RouterProvider, { router })))
  return {
    get current() {
      return session.current!
    },
    router,
    renderSelection,
    unmount: () => act(() => app.unmount()),
  }
}

function press(key: string, options: KeyboardEventInit) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key, ...options })
  act(() => {
    document.body.dispatchEvent(event)
  })
  return event.defaultPrevented
}

test('file shortcuts open, save and save as once, respecting dialogs and other key combinations', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const open = vi.spyOn(view.current.files, 'open').mockResolvedValue()
  const save = vi.spyOn(view.current.files, 'save').mockResolvedValue()
  expect(press('o', { ctrlKey: true })).toBe(true)
  expect(press('s', { metaKey: true })).toBe(true)
  expect(press('S', { ctrlKey: true, shiftKey: true })).toBe(true)
  expect(press('s', { ctrlKey: true, repeat: true })).toBe(true)
  expect(press('o', { ctrlKey: true, altKey: true })).toBe(false)
  expect(press('o', { ctrlKey: true, shiftKey: true })).toBe(false)
  expect(press('s', { ctrlKey: true, isComposing: true })).toBe(false)
  expect(press('s', {})).toBe(false)
  act(view.current.editor.addFeature)
  expect(press('o', { metaKey: true })).toBe(true)
  expect(press('s', { ctrlKey: true })).toBe(true)
  expect(open).toHaveBeenCalledOnce()
  expect(save.mock.calls).toEqual([[false], [true]])
  expect(view.current.dialog?.kind).toBe('feature')
})

test('editor actions use the latest map center without updating the selection', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const { editor, project, store } = view.current
  view.renderSelection.mockClear()
  act(() => store.getState().actions.setCenter({ x: 5000, y: 1200 }))
  act(editor.addFeature)
  expect(view.current.dialog).toMatchObject({ kind: 'feature', value: { x: 5000, y: 1200 } })
  expect(view.renderSelection).not.toHaveBeenCalled()
  act(() => editor.connect('quote'))
  expect(view.current.dialog).toMatchObject({ kind: 'link', value: { from: 'quote', to: '' } })
  act(() => editor.editLink(project.links[0]))
  expect(view.current.dialog).toEqual({ kind: 'link', value: project.links[0] })
  act(() => editor.ask('quote'))
  expect(view.current.dialog).toEqual({ kind: 'ask', owner: 'quote' })
  act(() => editor.decide(project.questions[0]))
  expect(view.current.dialog).toEqual({ kind: 'decision', value: project.questions[0] })
  const item = { label: 'Quotes', text: 'Remove quotes?', confirm: vi.fn<() => void>() }
  act(() => editor.confirmDelete(item))
  expect(view.current.dialog).toEqual({ kind: 'confirm', item })
  act(editor.close)
  expect(view.current.dialog).toBeUndefined()
})

test('adding a link uses the current selection and checks for available targets', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const { project, selection, editor } = view.current
  act(editor.addLink)
  expect(view.current.dialog).toMatchObject({ kind: 'link', value: { from: 'quote', to: '' } })
  act(editor.close)
  act(() => selection.select(''))
  act(editor.addLink)
  expect(view.current.dialog).toMatchObject({ kind: 'link', value: { from: '', to: '' } })
  const [link] = project.links
  const pair = project.features.filter((feature) => feature.id === link.from || feature.id === link.to)
  act(() => view.current.commit({ ...project, features: pair, links: [link] }, ''))
  act(() => selection.select(link.from))
  act(view.current.editor.addLink)
  expect(view.current.dialog).toBeUndefined()
  act(() => view.current.commit(blank('Empty'), ''))
  act(view.current.editor.addLink)
  expect(view.current.dialog).toBeUndefined()
})

test('one project keeps its history across routes and resets when a new one opens', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const { project, commit } = view.current
  const next = { ...project, name: 'Updated' }
  act(() => commit(next, 'Renamed'))
  expect(view.current.files.dirty).toBe(true)
  expect(view.current.redo).toBeUndefined()
  await act(async () => {
    view.current.showOnMap('people')
  })
  expect(view.router.state.location.pathname).toBe('/map')
  expect(view.current.selection.inspected?.id).toBe('people')
  act(() => view.current.showOnMap('contact'))
  expect(view.current.selection.inspected?.id).toBe('contact')
  act(() => view.current.undo!())
  expect(view.current.project).toBe(project)
  expect(view.current.files.dirty).toBe(false)
  act(() => view.current.redo!())
  expect(view.current.project).toBe(next)
  act(() => view.current.commit({ ...next, name: 'Saved edit' }, ''))
  act(() => view.current.files.add(blank('New project')))
  expect(view.current.undo).toBeUndefined()
  expect(view.current.selection.inspected).toBeUndefined()
  act(() => view.current.editor.ask())
  expect(view.current.dialog).toBeUndefined()
  act(() => view.current.editor.fileAction('close'))
  expect(view.current.dialog).toEqual({ kind: 'discard', action: 'close' })
})

test('two undo requests before the next render cannot consume an empty history', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const { project, commit } = view.current
  const updated = { ...project, name: 'Updated' }
  act(() => commit(updated, 'Renamed'))
  act(() => {
    view.current.undo!()
    view.current.undo!()
  })
  expect(view.current.project).toBe(project)
  expect(view.current.undo).toBeUndefined()
  act(() => view.current.redo!())
  expect(view.current.project).toBe(updated)
  expect(view.current.redo).toBeUndefined()
})

function warnsOnExit() {
  const event = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(event)
  return event.defaultPrevented
}

test('leaving the page warns about unsaved changes in any open project', async () => {
  const view = await workspace()
  try {
    expect(warnsOnExit()).toBe(false)
    act(() => view.current.commit({ ...view.current.project, name: 'Updated' }, ''))
    expect(warnsOnExit()).toBe(true)
    act(() => view.current.undo!())
    expect(warnsOnExit()).toBe(false)
    act(() => view.current.redo!())
    await act(async () => {
      view.current.files.activate(view.current.files.docs[1])
    })
    expect(view.current.files.dirty).toBe(false)
    expect(warnsOnExit()).toBe(true)
  } finally {
    view.unmount()
  }
  expect(warnsOnExit()).toBe(false)
})

test('closing a clean project switches immediately without a discard dialog', async ({ onTestFinished }) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const { files, editor } = view.current
  await act(async () => {
    editor.fileAction('close')
  })
  expect(view.current.files.docs).toHaveLength(files.docs.length - 1)
  expect(view.current.dialog).toBeUndefined()
})

function resize(innerWidth: number) {
  act(() => {
    Object.assign(window, { innerWidth })
    window.dispatchEvent(new Event('resize'))
  })
}

test('resizing and browser history hide a compact panel without losing the selection', async ({
  onTestFinished,
}) => {
  const view = await workspace()
  onTestFinished(view.unmount)
  const initialWidth = window.innerWidth
  try {
    resize(390)
    expect(view.current.selection.inspected).toBeUndefined()
    act(() => view.current.selection.select('people'))
    expect(view.current.selection.inspected?.id).toBe('people')
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    expect(view.current.selection.inspected).toBeUndefined()
    resize(1440)
    expect(view.current.selection.inspected?.id).toBe('people')
  } finally {
    resize(initialWidth)
  }
})
