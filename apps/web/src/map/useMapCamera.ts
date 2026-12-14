import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { Point } from '#design/project.ts'
import type { Size } from '#map/geometry.ts'
import type { Camera, CanvasProps, MapFilters } from '#map/types.ts'
import { compact, fit, normal, projectPoint, wheelScale, zoomAt } from '#map/viewport.ts'

export function useMapCamera(
  { p, selected, focus, onCenter }: Pick<CanvasProps, 'p' | 'selected' | 'focus' | 'onCenter'>,
  { visible, filter }: MapFilters,
) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ w: 1000, h: 800 })
  const [manual, setCamera] = useState<Camera | null>(null)
  const layout = size.w < 570 ? compact : normal
  const camera = manual ?? fit(visible, size, layout)
  const offset = { x: size.w / 2 - camera.x * camera.k, y: size.h / 2 - camera.y * camera.k }

  function point(event: { clientX: number; clientY: number }) {
    const rect = box.current!.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  function zoom(scale: number, anchor?: Point) {
    setCamera(zoomAt(camera, size, scale, anchor))
  }
  function reset() {
    setCamera(null)
  }

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect
      setSize({ w, h })
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(reset, [layout])
  useEffect(() => {
    if (filter === 'nearby') reset()
  }, [filter, selected, p.features.length])
  useEffect(() => {
    onCenter({ x: camera.x / layout.sx, y: camera.y / layout.sy })
  }, [camera.x, camera.y, layout, onCenter])

  // Only an explicit focus request should interrupt a manual pan or zoom.
  const focusFeature = useEffectEvent((id: string) => {
    const feature = p.features.find((f) => f.id === id)
    if (!feature) return reset()
    if (!manual && fit(p.features, size, layout).k >= 0.7) return
    setCamera({ ...projectPoint(feature, layout), k: Math.max(camera.k, 1) })
  })
  useEffect(() => {
    if (focus) focusFeature(focus.id)
  }, [focus])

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
