import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { Feature, Point } from '#design/project.ts'
import type { CanvasProps, Gesture, MapCamera, MapTools, Pinch } from '#map/types.ts'
import { pinchInfo, zoomAt } from '#map/viewport.ts'

export function useMapGestures(
  { p, move, select }: Pick<CanvasProps, 'p' | 'move' | 'select'>,
  { box, point, size, camera, layout, offset, setCamera }: MapCamera,
  { tool, panning, start, previewLink, choose, changeTool }: MapTools,
) {
  const gesture = useRef<Gesture | null>(null)
  const touches = useRef(new Map<number, Point>())
  const pinch = useRef<Pinch | null>(null)
  const [drag, setDrag] = useState<Feature>()
  const [holding, setHolding] = useState(false)

  useEffect(() => {
    const element = box.current!
    // Opening the drawer on pointerup can put a different control under the finger.
    function stopTap(event: TouchEvent) {
      const target = event.target as Element
      if (event.cancelable && (target === element || target.closest('.node'))) {
        event.preventDefault()
      }
    }
    element.addEventListener('touchend', stopTap, { passive: false })
    return () => element.removeEventListener('touchend', stopTap)
  }, [box])

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as Element
    if (event.button > 1 || target.closest('.overlay, .edge, .question-dot, [role=menu]')) {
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
    const id = target.closest<HTMLElement>('[data-node]')?.dataset.node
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
    if (feature && !moved) {
      choose(feature.id)
    } else if (preview) {
      setCamera(current.camera)
      move(preview.id, { x: Math.round(preview.x), y: Math.round(preview.y) })
    } else if (!moved && tool === 'connect') {
      changeTool('select')
    } else if (!moved && !panning) {
      select('')
    }
  }

  return {
    drag,
    holding,
    handlers: { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish },
  }
}
