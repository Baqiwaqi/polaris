import { expect, test } from 'vitest'
import { crm } from '#documents/examples.ts'
import { curve, freePosition } from '#map/geometry.ts'
import { compact, fit, imageFrame, normal, projectPoint, zoomAt } from '#map/viewport.ts'

const layout = { w: 216, h: 88, sx: 1, sy: 1 }

test('the exported image frames the whole design at double resolution, including detours', () => {
  const points = [
    { x: -600, y: -300 },
    { x: -600, y: -100 },
    { x: -600, y: 100 },
  ]
  const { w, h, width, height, offset } = imageFrame(points)
  expect(width).toBe(w * 2)
  expect(height).toBe(h * 2)
  expect(points[0].x + offset.x).toBe(w / 2)
  expect(points[1].y + offset.y).toBe(h / 2)
  const { label } = curve(points[0], points[2], normal, points)
  expect(label.x + offset.x).toBeGreaterThan(70)
  expect(label.x + offset.x).toBeLessThan(w - 70)
  expect(() => imageFrame([])).toThrow('empty')
})

test('large images stay within the pixel and side limits without cropping', () => {
  for (const point of [
    { x: 9000, y: 9000 },
    { x: 50_000, y: 0 },
    { x: 0, y: 50_000 },
  ]) {
    const { width, height, w, h } = imageFrame([{ x: 0, y: 0 }, point])
    expect(width * height).toBeLessThanOrEqual(16_000_000)
    expect(Math.max(width, height)).toBeLessThanOrEqual(8192)
    expect(Math.min(width, height)).toBeGreaterThan(0)
    expect(Math.abs(width / w - height / h)).toBeLessThan(1 / Math.min(w, h))
  }
})

test('fitting the viewport keeps cards in view on both compact and large screens', () => {
  const features = crm().features
  for (const [size, card] of [
    [{ w: 390, h: 500 }, compact],
    [{ w: 1440, h: 900 }, normal],
  ] as const) {
    const camera = fit(features, size, card)
    for (const feature of features) {
      const { x, y } = projectPoint(feature, card)
      expect((Math.abs(x - camera.x) + card.w / 2) * camera.k).toBeLessThan(size.w / 2)
      expect((Math.abs(y - camera.y) + card.h / 2) * camera.k).toBeLessThan(size.h / 2)
    }
    expect(fit([], size, card)).toEqual({ x: 0, y: 0, k: 1 })
  }
})

test('zoom keeps the anchor under a moving pinch and clamps extreme zoom levels', () => {
  const size = { w: 400, h: 400 }
  const camera = { x: 100, y: 50, k: 1 }
  const anchor = { x: 300, y: 120 }
  const destination = { x: 220, y: 180 }
  const next = zoomAt(camera, size, 2, anchor, destination)
  expect(next).toEqual({ x: 190, y: -20, k: 2 })
  expect(zoomAt(next, size, 1, destination, anchor)).toEqual(camera)
  expect(zoomAt(camera, size, 10).k).toBe(2.5)
  expect(zoomAt(camera, size, 0).k).toBe(0.05)
})

test('new positions do not overlap existing cards', () => {
  const p = crm()
  for (let i = 0; i < 35; i++) {
    const pt = freePosition(p.features, { x: 0, y: 0 })
    const collisions = p.features.filter((n) => Math.abs(pt.x - n.x) <= 245 && Math.abs(pt.y - n.y) <= 110)
    expect(collisions).toEqual([])
    p.features.push({ ...p.features[0], ...pt })
  }
})

test('a connection across an occupied row or column goes around the middle card', () => {
  const obstacles = [{ x: 0, y: 0 }]
  const row = curve({ x: -360, y: 0 }, { x: 360, y: 0 }, layout, obstacles)
  const column = curve({ x: 0, y: 200 }, { x: 0, y: -200 }, layout, obstacles)
  expect(Math.abs(row.label.y)).toBeGreaterThan(44)
  expect(Math.abs(column.label.x)).toBeGreaterThan(108)
})

test.each([
  { direction: 'right', x: 360, y: 0, angle: 0 },
  { direction: 'left', x: -360, y: 0, angle: 180 },
  { direction: 'down', x: 0, y: 200, angle: 90 },
  { direction: 'up', x: 0, y: -200, angle: 270 },
])('an unobstructed link points $direction with the label between its cards', ({ x, y, angle }) => {
  const path = curve({ x: -x, y: -y }, { x, y }, layout)
  expect(path.label).toEqual({ x: 0, y: 0 })
  expect(path.angle).toBe(angle)
  expect(Math.sign(path.headX)).toBe(Math.sign(x))
  expect(Math.sign(path.headY)).toBe(Math.sign(y))
  expect(Math.abs(path.headX - x) > 108 || Math.abs(path.headY - y) > 44).toBe(true)
})

test('a detour uses the clear side of a blocked row', () => {
  const obstacles = [
    { x: 0, y: 0 },
    { x: 0, y: -80 },
  ]
  const path = curve({ x: -360, y: 0 }, { x: 360, y: 0 }, layout, obstacles)
  expect(path.label.y).toBeGreaterThan(44)
  expect(path.angle).toBe(270)
})
