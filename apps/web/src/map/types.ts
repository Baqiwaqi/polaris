import type { Feature, Link, Point, Project, Question } from '#design/project.ts'
import type { Layout } from '#map/geometry.ts'
import type { useMapCamera } from '#map/useMapCamera.ts'
import type { useMapFilters } from '#map/useMapFilters.ts'
import type { useMapTools } from '#map/useMapTools.ts'

export type Layer = 'function' | 'tech'
export type Tool = 'select' | 'pan' | 'connect'
export type ToolState = { tool: Tool; start?: string; pointer?: Point }
export type MapFocus = { id: string }
export type Filter = 'all' | 'nearby' | 'questions' | `group:${string}`
export type Camera = Point & { k: number }
export type CameraState = {
  manual: Camera | null
  focus: MapFocus | null
  layout: Layout
  selected: string
  featureCount: number
}
export type Gesture = {
  id: number
  feature?: Feature
  preview?: Feature
  start: Point
  camera: Camera
  moved: boolean
}
export type Pinch = { distance: number; midpoint: Point; camera: Camera }
export type MapCamera = ReturnType<typeof useMapCamera>
export type MapFilters = ReturnType<typeof useMapFilters>
export type MapTools = ReturnType<typeof useMapTools>

export type CanvasProps = {
  p: Project
  busy: boolean
  onLinkStart: () => void
  selected: string
  select: (id: string) => void
  technical: boolean
  setLayer: (layer: Layer) => void
  open: Array<Question>
  question: (question: Question) => void
  search: () => void
  add: () => void
  editLink: (link: Link) => void
  connect: (from: string, to: string) => void
  move: (id: string, point: Point) => void
  undo?: () => void
  redo?: () => void
  help: () => void
  focus: MapFocus | null
  onCenter: (point: Point) => void
}
