import { useMemo } from 'react'
import type { Feature, Point } from '#design/project.ts'
import { FeatureCard } from '#map/FeatureCard.tsx'
import { MapLinks } from '#map/MapLinks.tsx'
import type { CanvasProps, MapCamera, MapFilters, MapTools } from '#map/types.ts'
import { projectPoint } from '#map/viewport.ts'

export function MapScene({
  p,
  selected,
  technical,
  question,
  editLink,
  view,
  filters,
  tools,
  drag,
  pointer,
}: Pick<CanvasProps, 'p' | 'selected' | 'technical' | 'question' | 'editLink'> & {
  view: MapCamera
  filters: MapFilters
  tools: MapTools
  drag?: Feature
  pointer?: Point
}) {
  const { offset, camera, layout } = view
  const { visible, matches, questions } = filters
  const active = tools.start || selected
  // Panning and zooming transform the world without changing link geometry.
  const positions = useMemo(() => {
    const points = new Map<string, Point>()
    for (const feature of visible) {
      points.set(feature.id, projectPoint(drag?.id === feature.id ? drag : feature, layout))
    }
    return points
  }, [visible, layout, drag])
  return (
    <div className="world" style={{ transform: `translate(${offset.x}px,${offset.y}px) scale(${camera.k})` }}>
      <MapLinks
        links={p.links}
        positions={positions}
        active={active}
        layout={layout}
        matches={matches}
        editLink={editLink}
        preview={tools.start ? pointer : undefined}
      />
      {visible.map((feature) => (
        <FeatureCard
          key={feature.id}
          feature={feature}
          position={positions.get(feature.id)!}
          layout={layout}
          selected={active === feature.id}
          dim={!matches.has(feature.id)}
          dragging={drag?.id === feature.id}
          technical={technical}
          questions={questions.get(feature.id)}
          choose={tools.choose}
          question={question}
        />
      ))}
    </div>
  )
}
