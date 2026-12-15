import { useMemo } from 'react'
import type { Feature, Point, Project } from '#design/project.ts'
import { FeatureCard } from '#map/FeatureCard.tsx'
import type { Layout } from '#map/geometry.ts'
import { MapLinks } from '#map/MapLinks.tsx'
import type { CanvasProps, MapFilters } from '#map/types.ts'
import { normal, projectPoint } from '#map/viewport.ts'

export function MapScene({
  p,
  offset,
  scale = 1,
  layout = normal,
  filters,
  active = '',
  editLink,
  preview,
  drag,
}: {
  p: Project
  offset: Point
  scale?: number
  layout?: Layout
  filters?: MapFilters
  active?: string
  editLink?: CanvasProps['editLink']
  preview?: Point
  drag?: Feature
}) {
  const visible = filters?.visible ?? p.features
  const matches = filters?.matches
  const positions = useMemo(() => {
    const points = new Map<string, Point>()
    for (const feature of visible) {
      points.set(feature.id, projectPoint(drag?.id === feature.id ? drag : feature, layout))
    }
    return points
  }, [visible, layout, drag])
  return (
    <div className="world" style={{ transform: `translate(${offset.x}px,${offset.y}px) scale(${scale})` }}>
      <MapLinks
        links={p.links}
        positions={positions}
        active={active}
        layout={layout}
        matches={matches}
        editLink={editLink}
        preview={preview}
      />
      {visible.map((feature) => (
        <FeatureCard
          key={feature.id}
          feature={feature}
          position={positions.get(feature.id)!}
          layout={layout}
          selected={active === feature.id}
          dim={matches?.has(feature.id) === false}
          dragging={drag?.id === feature.id}
        />
      ))}
    </div>
  )
}
