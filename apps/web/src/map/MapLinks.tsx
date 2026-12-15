import { memo } from 'react'
import type { Link, Point } from '#design/project.ts'
import { curve, type Layout } from '#map/geometry.ts'
import { normal } from '#map/viewport.ts'

function Edge({
  a,
  b,
  link,
  selected,
  layout,
  edit,
  dim,
  points,
}: {
  points: Array<Point>
  a: Point
  b: Point
  link: Link
  selected: boolean
  layout: Layout
  edit?: (link: Link) => void
  dim: boolean
}) {
  const c = curve(a, b, layout, points)
  const text = link.label.length > 18 ? link.label.slice(0, 17) + '…' : link.label
  const showLabel =
    (selected || !edit) &&
    layout === normal &&
    text &&
    (Math.abs(c.dotX - c.headX) > text.length * 6.3 + 26 || Math.abs(c.dotY - c.headY) > 56)
  return (
    <g
      className={'edge ' + (selected ? 'emphasis ' : '') + (dim ? 'dim' : '')}
      onClick={(e) => {
        e.stopPropagation()
        edit?.(link)
      }}
    >
      <title>
        {link.label} · {link.kind === 'direct' ? 'Direct' : 'Loose'} link
      </title>
      <path d={c.d} className="edge-stroke" strokeDasharray={link.kind === 'loose' ? '7 6' : undefined} />
      <path d={c.d} stroke="transparent" strokeWidth="18" fill="none" style={{ pointerEvents: 'stroke' }} />
      <circle cx={c.dotX} cy={c.dotY} r={3.7} />
      <path
        d="M -6 -4 L -1 0 L -6 4"
        transform={`translate(${c.headX},${c.headY}) rotate(${c.angle})`}
        className="edge-stroke"
      />
      {showLabel && (
        <g transform={`translate(${c.label.x},${c.label.y})`}>
          <rect x={-(text.length * 6.4 + 19) / 2} y="-12" height="24" rx="7" width={text.length * 6.4 + 19} />
          <text y=".35em" textAnchor="middle">
            {text}
          </text>
        </g>
      )}
    </g>
  )
}

export const MapLinks = memo(function MapLinks({
  links,
  positions,
  active,
  layout,
  matches,
  editLink,
  preview,
}: {
  links: Array<Link>
  positions: Map<string, Point>
  active: string
  layout: Layout
  matches?: Set<string>
  editLink?: (link: Link) => void
  preview?: Point
}) {
  const points = [...positions.values()]
  const emphasized = (link: Link) => link.from === active || link.to === active
  const visible = links
    .filter((link) => positions.has(link.from) && positions.has(link.to))
    .sort((a, b) => Number(emphasized(a)) - Number(emphasized(b)))
  const start = positions.get(active)
  return (
    <svg className="lines" width="1" height="1" aria-hidden="true">
      {visible.map((link) => (
        <Edge
          key={link.id}
          link={link}
          points={points}
          layout={layout}
          a={positions.get(link.from)!}
          b={positions.get(link.to)!}
          edit={editLink}
          selected={emphasized(link)}
          dim={!!matches && !matches.has(link.from) && !matches.has(link.to)}
        />
      ))}
      {start && preview && (
        <path
          d={curve(start, preview, layout).d}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2"
          strokeDasharray="6 4"
          pointerEvents="none"
        />
      )}
    </svg>
  )
})
