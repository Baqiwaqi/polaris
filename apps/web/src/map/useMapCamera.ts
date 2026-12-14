import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { Point } from '#design/project.ts'
import type { Size } from '#map/geometry.ts'
import type { Camera, CameraState, CanvasProps, MapFilters } from '#map/types.ts'
import { compact, fit, normal, projectPoint, wheelScale, zoomAt } from '#map/viewport.ts'

export function useMapCamera(
  { p, selected, focus, onCenter }: Pick<CanvasProps, 'p' | 'selected' | 'focus' | 'onCenter'>,
  { visible, filter }: MapFilters,
) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ w: 1000, h: 800 })
  const layout = size.w < 570 ? compact : normal
  const featureCount = p.features.length
  const [view, setView] = useState<CameraState>({ manual: null, focus: null, layout, selected, featureCount })
  const camera = view.manual ?? fit(visible, size, layout)
  const offset = { x: size.w / 2 - camera.x * camera.k, y: size.h / 2 - camera.y * camera.k }

  function setCamera(manual: Camera | null) {
    setView({ manual, focus, layout, selected, featureCount })
  }
  function reset() {
    setCamera(null)
  }

  // Each focus request has its own identity, even when it targets the same card.
  const neighborhoodChanged =
    filter === 'nearby' && (selected !== view.selected || featureCount !== view.featureCount)
  if (focus && focus !== view.focus) {
    const feature = p.features.find((f) => f.id === focus.id)
    if (feature && (view.manual || fit(p.features, size, layout).k < 0.7)) {
      setCamera({ ...projectPoint(feature, layout), k: Math.max(camera.k, 1) })
    } else {
      reset()
    }
  } else if (view.manual && (layout !== view.layout || neighborhoodChanged)) {
    reset()
  }

  function point(event: { clientX: number; clientY: number }) {
    const rect = box.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  function zoom(scale: number, anchor?: Point) {
    setCamera(zoomAt(camera, size, scale, anchor))
  }
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      setSize({ w, h })
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    onCenter({ x: camera.x / layout.sx, y: camera.y / layout.sy })
  }, [camera.x, camera.y, layout, onCenter])

  const onWheel = useEffectEvent((event: WheelEvent) => {
    event.preventDefault()
    zoom(wheelScale(camera.k, event.deltaY), point(event))
  })
  useEffect(() => {
    const element = box.current!
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [])

  const zoomIn = () => zoom(camera.k * 1.2)
  const zoomOut = () => zoom(camera.k / 1.2)
  return { box, size, layout, camera, offset, point, setCamera, reset, zoom, zoomIn, zoomOut }
}
