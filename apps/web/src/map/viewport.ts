import type { Point } from '#design/project.ts'
import type { Layout, Size } from '#map/geometry.ts'
import type { Camera } from '#map/types.ts'

export const normal: Layout = { w: 216, h: 88, sx: 1, sy: 1 }
export const compact: Layout = { w: 110, h: 84, sx: 0.45, sy: 0.85 }

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function projectPoint(point: Point, layout: Layout): Point {
  return { x: point.x * layout.sx, y: point.y * layout.sy }
}

function bounds(features: Array<Point>, layout: Layout) {
  const xs = features.map((feature) => feature.x * layout.sx)
  const ys = features.map((feature) => feature.y * layout.sy)
  const left = Math.min(...xs) - layout.w / 2
  const top = Math.min(...ys) - layout.h / 2
  const w = Math.max(...xs) + layout.w / 2 - left
  const h = Math.max(...ys) + layout.h / 2 - top
  return { left, top, w, h }
}

export function imageFrame(features: Array<Point>) {
  if (!features.length) {
    throw new Error('The mind map is empty.')
  }
  const box = bounds(features, normal)
  // Leave room for links routed around the outer cards and their labels.
  const padding = { x: 120, y: 64 }
  const w = Math.ceil(box.w + padding.x * 2)
  const h = Math.ceil(box.h + padding.y * 2)
  const scale = Math.min(2, 8192 / Math.max(w, h), Math.sqrt(16_000_000 / (w * h)))
  return {
    offset: { x: padding.x - box.left, y: padding.y - box.top },
    w,
    h,
    width: Math.max(1, Math.floor(w * scale)),
    height: Math.max(1, Math.floor(h * scale)),
  }
}

export function fit(features: Array<Point>, size: Size, layout: Layout): Camera {
  if (!features.length) {
    return { x: 0, y: 0, k: 1 }
  }
  const { left, top, w, h } = bounds(features, layout)
  const padding = size.w < 600 ? 26 : Math.min(104, size.w * 0.092)
  const k = Math.min((size.w - padding) / w, (size.h - (size.h > 580 ? 185 : 135)) / h)
  return { x: left + w / 2, y: top + h / 2, k: clamp(k, 0.05, size.w > 1260 ? 1.18 : 1) }
}

export function wheelScale(k: number, deltaY: number) {
  return k * Math.exp(-clamp(deltaY, -150, 150) * 0.002)
}

export function zoomAt(
  camera: Camera,
  size: Size,
  scale: number,
  anchor = { x: size.w / 2, y: size.h / 2 },
  destination = anchor,
): Camera {
  const k = clamp(scale, 0.05, 2.5)
  return {
    k,
    x: camera.x + (anchor.x - size.w / 2) / camera.k - (destination.x - size.w / 2) / k,
    y: camera.y + (anchor.y - size.h / 2) / camera.k - (destination.y - size.h / 2) / k,
  }
}

export function pinchInfo(a: Point, b: Point) {
  return {
    distance: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1),
    midpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  }
}
