import type { Feature, Point } from '#design/project.ts'

export type Size = { w: number; h: number }
export type Layout = Size & { sx: number; sy: number }
type Path = {
  d: string
  dotX: number
  dotY: number
  headX: number
  headY: number
  angle: number
  label: Point
}

const str = (p: Point) => p.x + ' ' + p.y

// If an intervening card would cover a line across a row or column, leave
// both cards on an adjacent side and route the label into the gap instead.
function bypass(a: Point, b: Point, l: Layout, points: Array<Point>, horizontal: boolean): Path | undefined {
  const u = horizontal ? 'x' : 'y',
    v = horizontal ? 'y' : 'x'
  const width = horizontal ? l.w : l.h
  const height = horizontal ? l.h : l.w
  const mid = (a[v] + b[v]) / 2
  if (Math.abs(a[v] - b[v]) > height * 0.7 || Math.abs(a[u] - b[u]) < width * 1.8) {
    return
  }
  const inRange = points.filter((p) => Math.min(a[u], b[u]) < p[u] && p[u] < Math.max(a[u], b[u]))
  const blockers = inRange.filter((p) => Math.abs(p[v] - mid) < height / 2 + 16)
  if (!blockers.length) {
    return
  }
  const point = (x: number, y: number): Point => (horizontal ? { x, y } : { x: y, y: x })
  const candidates = [-1, 1].map((side) => {
    const distance = Math.max(...[a, b, ...blockers].map((p) => side * (p[v] - mid))) + height / 2 + 36
    const lane = mid + distance * side
    const cost = distance + inRange.filter((p) => Math.abs(p[v] - lane) < height / 2 + 15).length * 1000
    return { side, lane, cost }
  })
  const { side, lane } = candidates.sort((a, b) => a.cost - b.cost)[0]
  const sign = Math.sign(b[u] - a[u])
  const p1 = point(a[u] + sign * width * 0.24, a[v] + side * (height / 2 + 3))
  const p2 = point(b[u] - sign * width * 0.24, b[v] + side * (height / 2 + 3))
  const label = point((p1[u] + p2[u]) / 2, lane)
  const d = `M${str(p1)} Q${str(point(p1[u], lane))} ${str(point(p1[u] + sign * 26, lane))} L${str(point(p2[u] - sign * 26, lane))} Q${str(point(p2[u], lane))} ${str(p2)}`
  return {
    d,
    dotX: p1.x,
    dotY: p1.y,
    headX: p2.x,
    headY: p2.y,
    angle: horizontal ? (side < 0 ? 90 : 270) : side < 0 ? 0 : 180,
    label,
  }
}

export function curve(a: Point, b: Point, l: Layout, points: Array<Point> = []): Path {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const side = Math.abs(dx) / l.w > Math.abs(dy) / l.h || Math.abs(dy) < l.h + 12
  const detour = bypass(a, b, l, points, side)
  if (detour) {
    return detour
  }
  const tx = side ? (Math.sign(dx) * l.w) / 2 : 0,
    ty = side ? 0 : (Math.sign(dy) * l.h) / 2
  const x1 = a.x + tx,
    x2 = b.x - tx,
    y1 = a.y + ty,
    y2 = b.y - ty
  const bend = side ? Math.max(14, Math.abs(x2 - x1) * 0.52) : Math.max(14, Math.abs(y2 - y1) * 0.52)
  const cx = side ? bend * Math.sign(dx) : 0,
    cy = side ? 0 : bend * Math.sign(dy)
  const dotX = x1 + Math.sign(tx) * 3,
    dotY = y1 + Math.sign(ty) * 3
  const headX = x2 - Math.sign(tx) * 3,
    headY = y2 - Math.sign(ty) * 3
  const angle = side ? (dx >= 0 ? 0 : 180) : dy >= 0 ? 90 : 270
  const label = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
  return {
    label,
    dotX,
    dotY,
    headX,
    headY,
    angle,
    d: `M${x1} ${y1} C${x1 + cx} ${y1 + cy} ${x2 - cx} ${y2 - cy} ${headX} ${headY}`,
  }
}

export function freePosition(features: Array<Feature>, center: Point): Point {
  for (let ring = 0; ring <= features.length + 1; ring++) {
    for (let i = -ring; i <= ring; i++) {
      for (let j = ring; j >= -ring; j--) {
        if (Math.max(Math.abs(j), Math.abs(i)) !== ring) {
          continue
        }
        const x = Math.round(center.x + 325 * j),
          y = Math.round(center.y + 165 * i)
        if (!features.some((f) => Math.abs(f.x - x) < 254 && Math.abs(f.y - y) < 124)) {
          return { x, y }
        }
      }
    }
  }
  return center
}
