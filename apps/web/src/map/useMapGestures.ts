import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { Feature, Point } from '#design/project.ts'
import type { CanvasProps, Gesture, MapCamera, MapTools, Pinch } from '#map/types.ts'
import { pinchInfo, zoomAt } from '#map/viewport.ts'

function cardId(target: EventTarget) {
  return (target as Element).closest<HTMLElement>('[data-node]')?.dataset.node
}

export function useMapGestures(
  { p, move, select }: Pick<CanvasProps, 'p' | 'move' | 'select'>,
  { point, size, camera, layout, offset, setCamera }: MapCamera,
  { tool, panning, start, previewLink, choose, changeTool }: MapTools,
) {
  const gesture = useRef<Gesture | null>(null)
  const tap = useRef<string | null>(null)
  const touches = useRef(new Map<number, Point>())
  const pinch = useRef<Pinch | null>(null)
  const [drag, setDrag] = useState<Feature>()
  const [holding, setHolding] = useState(false)

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    tap.current = null
    const target = event.target as Element
    if (event.button > 1 || target.closest('.overlay, .edge, [role=menu]')) {
      return
    }
    if (touches.current.size >= 2) {
      return
    }
    const here = point(event)
    event.currentTarget.setPointerCapture(event.pointerId)
    touches.current.set(event.pointerId, here)
    if (touches.current.size === 2) {
      const [a, b] = touches.current.values()
      pinch.current = { ...pinchInfo(a, b), camera }
      gesture.current = null
      setDrag(undefined)
      setHolding(false)
      return
    }
    const id = cardId(target)
    const feature = panning || event.button === 1 ? undefined : p.features.find((f) => f.id === id)
    gesture.current = { id: event.pointerId, feature, start: here, camera, moved: false }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!start && !touches.current.has(event.pointerId)) {
      return
    }
    const pos = point(event)
    if (start) {
      previewLink({ x: (pos.x - offset.x) / camera.k, y: (pos.y - offset.y) / camera.k })
    }
    if (!touches.current.has(event.pointerId)) {
      return
    }
    touches.current.set(event.pointerId, pos)

    const initial = pinch.current
    if (initial) {
      const [a, b] = touches.current.values()
      const { distance, midpoint } = pinchInfo(a, b)
      const scale = (initial.camera.k * distance) / initial.distance
      setCamera(zoomAt(initial.camera, size, scale, initial.midpoint, midpoint))
      return
    }

    const current = gesture.current
    if (!current) {
      return
    }
    const dx = pos.x - current.start.x
    const dy = pos.y - current.start.y
    if (!current.moved && Math.hypot(dx, dy) < 4) {
      return
    }
    current.moved = true
    setHolding(true)
    const { feature, camera: origin } = current
    if (!feature) {
      setCamera({ ...origin, x: origin.x - dx / origin.k, y: origin.y - dy / origin.k })
    } else if (tool !== 'connect') {
      current.preview = {
        ...feature,
        x: feature.x + dx / origin.k / layout.sx,
        y: feature.y + dy / origin.k / layout.sy,
      }
      setDrag(current.preview)
    }
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    if (!touches.current.delete(event.pointerId)) {
      return
    }
    pinch.current = null
    const current = gesture.current
    if (!current || current.id !== event.pointerId) {
      return
    }
    gesture.current = null
    setHolding(false)
    setDrag(undefined)
    if (event.type !== 'pointerup') {
      return
    }

    const { feature, moved, preview } = current
    if (preview) {
      setCamera(current.camera)
      move(preview.id, { x: Math.round(preview.x), y: Math.round(preview.y) })
    } else if (!moved && event.button === 0 && !panning) {
      tap.current = feature?.id ?? ''
    }
  }

  function onClick(event: MouseEvent<HTMLDivElement>) {
    const keyboardActivation = event.detail === 0
    const id = keyboardActivation ? cardId(event.target) : tap.current
    tap.current = null
    if (id == null) {
      return
    }
    if (id) {
      choose(id)
    } else if (tool === 'connect') {
      changeTool('select')
    } else {
      select('')
    }
  }

  return {
    drag,
    holding,
    handlers: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish, onClick },
  }
}
