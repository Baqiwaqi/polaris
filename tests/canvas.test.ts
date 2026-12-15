// @vitest-environment happy-dom
import { act, createElement, type ComponentProps } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { crm } from '#documents/examples.ts'
import Canvas from '#map/Canvas.tsx'
import { questionsFor } from '#review/questions.ts'

type Props = ComponentProps<typeof Canvas>

afterEach(() => vi.restoreAllMocks())

function key(key: string, type = 'keydown') {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent(type, { key, code: key === ' ' ? 'Space' : key, bubbles: true }),
    )
  })
}

function mountCanvas() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const host = document.createElement('div')
  document.body.append(host)
  const root = createRoot(host)
  const project = crm()
  const props = {
    p: project,
    busy: false,
    onLinkStart: vi.fn<Props['onLinkStart']>(),
    selected: 'quote',
    technical: false,
    focus: null,
    open: questionsFor(project).filter((q) => !q.answer),
    select: vi.fn<Props['select']>(),
    question: vi.fn<Props['question']>(),
    search: vi.fn<Props['search']>(),
    add: vi.fn<Props['add']>(),
    help: vi.fn<Props['help']>(),
    editLink: vi.fn<Props['editLink']>(),
    connect: vi.fn<Props['connect']>(),
    move: vi.fn<Props['move']>(),
    setLayer: vi.fn<Props['setLayer']>(),
    onCenter: vi.fn<Props['onCenter']>(),
  }
  function render(changes: Partial<Props> = {}) {
    act(() => root.render(createElement(Canvas, { ...props, ...changes })))
  }
  render()
  onTestFinished(() => {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  })
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
  const canvas = find('.canvas')
  // Use 1:1 coordinates regardless of the initial automatic fit.
  act(() => find('.zoom-value').click())
  const card = (id: string) => find('[data-node="' + id + '"]')
  const click = (label: string) => act(() => find('[aria-label="' + label + '"]').click())
  function pointer(type: string, x: number, y: number, target = canvas, pointerId = 1, button = 0) {
    act(() => {
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId, button }),
      )
    })
  }
  async function filter(label: string) {
    await act(async () => {
      find('.filter-btn').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))
    })
    const option = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
      (item) => item.textContent === label,
    )
    expect(option).toBeDefined()
    await act(async () => option!.click())
  }
  return { props, render, find, canvas, card, click, pointer, key, filter }
}

test('a short pointer movement selects a card, a drag previews it and commits once on release', () => {
  const { props, canvas, card, pointer } = mountCanvas()
  const quote = card('quote')
  pointer('pointerdown', 10, 10, quote)
  pointer('pointermove', 12, 12)
  pointer('pointerup', 12, 12)
  expect(props.select).toHaveBeenCalledWith('quote')
  pointer('pointerdown', 10, 10, quote)
  pointer('pointermove', 50, 30)
  expect(canvas.querySelector('.dragging .node')).toBe(quote)
  expect(props.move).not.toHaveBeenCalled()
  pointer('pointerup', 50, 30)
  expect(props.move).toHaveBeenCalledExactlyOnceWith('quote', { x: 40, y: 20 })
  expect(props.p.features.find((f) => f.id === 'quote')).toMatchObject({ x: 0, y: 0 })
  pointer('pointerdown', 10, 10, quote)
  pointer('pointermove', 100, 100)
  pointer('pointercancel', 100, 100)
  expect(props.move).toHaveBeenCalledTimes(1)
  expect(canvas.querySelector('.dragging')).toBeNull()
})

test('the link tool previews a line, edits an existing link and starts new links in pick order', () => {
  const { props, click, card, canvas, pointer, key } = mountCanvas()
  click('Link features')
  act(() => card('quote').click())
  pointer('pointermove', 270, 150)
  expect(canvas.querySelector('path[pointer-events="none"]')).not.toBeNull()
  act(() => card('people').click())
  expect(props.editLink).toHaveBeenCalledExactlyOnceWith(props.p.links[0])
  expect(props.connect).not.toHaveBeenCalled()
  click('Link features')
  act(() => card('contact').click())
  act(() => card('contact').click())
  act(() => card('receipt').click())
  act(() => card('task').click())
  expect(props.connect).toHaveBeenCalledExactlyOnceWith('receipt', 'task')
  click('Link features')
  key('Escape')
  expect(canvas.querySelector('.link-instruction')).toBeNull()
})

test('L starts at the selected feature, even with keyboard focus on a card', async () => {
  const { props, card, canvas, key, filter } = mountCanvas()
  await filter('Selection and links')
  act(() => {
    card('quote').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'l' }))
  })
  expect(canvas.querySelector('.link-instruction')?.textContent).toContain('Choose the second feature')
  act(() => card('task').click())
  expect(props.connect).toHaveBeenCalledExactlyOnceWith('quote', 'task')
  expect(canvas.querySelector('.link-instruction')).toBeNull()
  key('l')
  act(() => card('people').click())
  expect(props.editLink).toHaveBeenCalledExactlyOnceWith(props.p.links[0])
})

test('L lets you choose both features without a selection and cancels on L or Escape', () => {
  const { props, card, canvas, key, render } = mountCanvas()
  render({ selected: '' })
  key('l')
  expect(canvas.querySelector('.link-instruction')?.textContent).toContain('Choose the first feature')
  act(() => card('task').click())
  act(() => card('receipt').click())
  expect(props.connect).toHaveBeenCalledExactlyOnceWith('task', 'receipt')
  key('l')
  key('l')
  expect(canvas.querySelector('.link-instruction')).toBeNull()
  key('l')
  key('Escape')
  expect(canvas.querySelector('.link-instruction')).toBeNull()
  render({ p: { ...props.p, features: props.p.features.slice(0, 1), links: [] } })
  key('l')
  expect(canvas.querySelector('.link-instruction')).toBeNull()
})

test('N leaves the link tool and opens the feature editor once', () => {
  const { props, canvas, key } = mountCanvas()
  key('l')
  key('n')
  expect(props.add).toHaveBeenCalledOnce()
  expect(canvas.querySelector('.link-instruction')).toBeNull()
})

test('feature shortcuts leave typing, menus, dialogs and modified keystrokes alone', () => {
  const { props, canvas, key, render } = mountCanvas()
  for (const tag of ['input', 'textarea', 'select', 'div']) {
    const field = document.createElement(tag)
    if (tag === 'div') {
      field.contentEditable = 'true'
    }
    canvas.append(field)
    act(() => {
      field.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'n' }))
    })
    field.remove()
  }
  for (const role of ['menu', 'dialog']) {
    const overlay = document.createElement('div')
    overlay.setAttribute('role', role)
    canvas.append(overlay)
    key('l')
    overlay.remove()
    expect(canvas.querySelector('.link-instruction')).toBeNull()
  }
  act(() => {
    for (const flag of ['ctrlKey', 'metaKey', 'shiftKey', 'altKey', 'repeat', 'isComposing']) {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'n', [flag]: true }))
    }
    const handled = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'n' })
    handled.preventDefault()
    document.body.dispatchEvent(handled)
  })
  render({ busy: true })
  key('n')
  expect(props.add).not.toHaveBeenCalled()
})

test('starting again on the same feature discards the previous link preview', () => {
  const { click, card, canvas, pointer } = mountCanvas()
  click('Link features')
  act(() => card('quote').click())
  pointer('pointermove', 270, 150)
  expect(canvas.querySelector('path[pointer-events="none"]')).not.toBeNull()
  act(() => card('quote').click())
  act(() => card('quote').click())
  expect(canvas.querySelector('path[pointer-events="none"]')).toBeNull()
  pointer('pointermove', 350, 240)
  expect(canvas.querySelector('path[pointer-events="none"]')).not.toBeNull()
})

test('zoom, space to pan and fit change the view without changing the design', () => {
  const { props, find, key, canvas, card, pointer, click } = mountCanvas()
  const zoom = () => find('.zoom-value').textContent
  const initial = zoom()
  key('+')
  expect(zoom()).toBe('120%')
  key('-')
  expect(zoom()).toBe(initial)
  key(' ')
  pointer('pointerdown', 20, 20, card('people'))
  pointer('pointermove', 70, 50)
  pointer('pointerup', 70, 50)
  key(' ', 'keyup')
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: -50, y: -30 })
  act(() => {
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, cancelable: true }))
  })
  expect(zoom()).not.toBe(initial)
  key('0')
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: 0, y: 0 })
  act(() => find('.zoom-value').click())
  click('Zoom in')
  expect(zoom()).toBe('120%')
  click('Fit to screen')
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: 0, y: 0 })
  expect(props.move).not.toHaveBeenCalled()
})

test('a two-finger pinch changes zoom without committing a card movement', () => {
  const { props, canvas, find, card, pointer } = mountCanvas()
  pointer('pointerdown', 80, 50, card('people'), 1)
  pointer('pointermove', 100, 50, canvas, 1)
  expect(canvas.classList.contains('holding')).toBe(true)
  pointer('pointerdown', 200, 50, canvas, 2)
  expect(canvas.classList.contains('holding')).toBe(false)
  expect(canvas.querySelector('.dragging')).toBeNull()
  pointer('pointerdown', 400, 50, canvas, 3)
  pointer('pointerup', 400, 50, canvas, 3)
  pointer('pointermove', 300, 50, canvas, 2)
  pointer('pointerup', 300, 50, canvas, 2)
  pointer('pointermove', 105, 50, canvas, 1)
  pointer('pointerup', 100, 50, canvas, 1)
  expect(find('.zoom-value').textContent).toBe('200%')
  expect(props.move).not.toHaveBeenCalled()
  expect(props.select).not.toHaveBeenCalled()
})

const release = (target: HTMLElement) =>
  target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true }))

test('only background taps clear a selection, and touch release cannot click through a card', () => {
  const { canvas, card, pointer, click, props, find } = mountCanvas()
  expect(release(card('people'))).toBe(false)
  expect(release(canvas)).toBe(false)
  expect(release(find('.question-dot'))).toBe(true)
  pointer('pointerdown', 10, 10, find('.question-dot'))
  pointer('pointerup', 10, 10)
  pointer('pointerdown', 10, 10, card('quote'), 1, 2)
  pointer('pointerup', 10, 10)
  pointer('pointermove', 10, 10)
  click('Link features')
  pointer('pointerdown', 10, 10)
  pointer('pointerup', 10, 10)
  expect(canvas.querySelector('.link-instruction')).toBeNull()
  expect(props.select).not.toHaveBeenCalled()
  pointer('pointerdown', 10, 10)
  pointer('pointerup', 10, 10)
  expect(props.select).toHaveBeenCalledExactlyOnceWith('')
})

test('a compact viewport converts drag distance back to saved project coordinates', () => {
  let resize!: (width: number, height: number) => void
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: (entries: Array<{ contentRect: { width: number; height: number } }>) => void) {
        resize = (width, height) => callback([{ contentRect: { width, height } }])
      }
      observe() {}
      disconnect() {}
    },
  )
  const { canvas, pointer, card, find, props } = mountCanvas()
  act(() => resize(390, 600))
  expect(canvas.classList.contains('small-map')).toBe(true)
  expect(find('.zoom-value').textContent).not.toBe('100%')
  act(() => find('.zoom-value').click())
  pointer('pointerdown', 10, 10, card('quote'))
  pointer('pointermove', 55, 95)
  pointer('pointerup', 55, 95)
  expect(props.move).toHaveBeenCalledExactlyOnceWith('quote', { x: 100, y: 100 })
})

test('a module filter is cleared when its last feature disappears', async () => {
  const { filter, card, render, props, canvas } = mountCanvas()
  await filter('Sales')
  expect(card('quote').closest('.dim')).toBeNull()
  expect(card('task').closest('.dim')).not.toBeNull()
  render({ p: { ...props.p, features: props.p.features.filter((f) => f.group !== 'Sales') } })
  expect(canvas.querySelector('.dim')).toBeNull()
  render({ p: props.p })
  expect(canvas.querySelector('.filtered')).toBeNull()
})

test('the question filter highlights cards and explicit focus clears it', async () => {
  const { filter, render, props, canvas, click } = mountCanvas()
  await filter('With open questions')
  expect(canvas.querySelectorAll('.node-wrap:not(.dim)')).toHaveLength(
    new Set(props.open.map((q) => q.owner)).size,
  )
  render({ focus: { id: 'people' } })
  expect(canvas.querySelector('.dim')).toBeNull()
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: 0, y: 0 })
  click('Zoom in')
  render({ focus: { id: 'people' } })
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: -358, y: 0 })
  render({ focus: { id: 'missing' } })
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: 0, y: 0 })
})

test('a focus request changes the view once and a fresh request can target the same feature', async () => {
  const { click, filter, render, canvas, find, props } = mountCanvas()
  const focus = { id: 'people' }
  render({ focus })
  await filter('With open questions')
  click('Zoom in')
  const zoom = find('.zoom-value').textContent
  render({ focus, technical: true })
  expect(canvas.querySelector('.filtered')).not.toBeNull()
  expect(find('.zoom-value').textContent).toBe(zoom)
  render({ focus: { id: 'people' } })
  expect(canvas.querySelector('.filtered')).toBeNull()
  expect(props.onCenter).toHaveBeenLastCalledWith({ x: -358, y: 0 })
})

test('the neighborhood follows selection and resets if the selected feature disappears', async () => {
  const { canvas, filter, render, props } = mountCanvas()
  await filter('Selection and links')
  expect(canvas.querySelectorAll('.node')).toHaveLength(5)
  render({ selected: 'contact' })
  expect(canvas.querySelectorAll('.node')).toHaveLength(2)
  render({ selected: '' })
  expect(canvas.querySelectorAll('.node')).toHaveLength(props.p.features.length)
  expect(canvas.querySelector('.filtered')).toBeNull()
})

test('manual zoom in a neighborhood survives edits but resets when the number of features changes', async () => {
  const { filter, render, props, click, find } = mountCanvas()
  await filter('Selection and links')
  const fitted = find('.zoom-value').textContent
  click('Zoom in')
  render({ p: { ...props.p, name: 'Renamed' } })
  expect(find('.zoom-value').textContent).not.toBe(fitted)
  render({ p: { ...props.p, features: props.p.features.filter((f) => f.id !== 'task') } })
  expect(find('.zoom-value').textContent).toBe(fitted)
})

test('keyboard shortcuts respect dialogs, focused controls and a lost space key release', () => {
  const { canvas, key, card, find } = mountCanvas()
  const zoom = find('.zoom-value')
  const dialog = document.createElement('div')
  dialog.setAttribute('role', 'dialog')
  canvas.append(dialog)
  key('+')
  dialog.remove()
  act(() => {
    card('people').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: '+' }))
    document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: '+', ctrlKey: true }))
  })
  expect(zoom.textContent).toBe('100%')
  key(' ')
  expect(canvas.classList.contains('pan')).toBe(true)
  act(() => {
    window.dispatchEvent(new Event('blur'))
  })
  expect(canvas.classList.contains('pan')).toBe(false)
})

test('dragging while linking never moves a card and deleting the source cancels the link', () => {
  const { click, card, props, canvas, render, pointer } = mountCanvas()
  click('Link features')
  act(() => card('task').click())
  pointer('pointerdown', 5, 5, card('receipt'))
  pointer('pointermove', 40, 50)
  pointer('pointerup', 40, 50)
  expect(props.move).not.toHaveBeenCalled()
  expect(props.connect).not.toHaveBeenCalled()
  expect(canvas.querySelector('.link-instruction')).not.toBeNull()
  render({ p: { ...props.p, features: props.p.features.filter((f) => f.id !== 'task') } })
  expect(canvas.querySelector('.link-instruction')).toBeNull()
  render({ p: props.p })
  expect(canvas.querySelector('.link-instruction')).toBeNull()
})
