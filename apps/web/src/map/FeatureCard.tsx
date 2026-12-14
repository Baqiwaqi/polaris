import { Glyph } from '#design/Glyph.tsx'
import type { Feature, Point, Question } from '#design/project.ts'
import type { Layout } from '#map/geometry.ts'
import { compact } from '#map/viewport.ts'
import { cn } from '#shared/lib/utils.ts'

export function FeatureCard({
  feature,
  position,
  layout,
  selected,
  dim,
  dragging,
  technical,
  questions,
  choose,
  question,
}: {
  feature: Feature
  position: Point
  layout: Layout
  selected: boolean
  dim: boolean
  dragging: boolean
  technical: boolean
  questions?: Array<Question>
  choose: (id: string) => void
  question: (question: Question) => void
}) {
  const title = technical ? feature.component || feature.name : feature.name
  const subtitle = technical ? (feature.component ? feature.name : 'Not yet defined') : feature.group
  return (
    <div
      className={cn('node-wrap', { selected, dim, dragging })}
      style={{
        left: position.x - layout.w / 2,
        top: position.y - layout.h / 2,
        width: layout.w,
        height: layout.h,
      }}
    >
      <button
        type="button"
        data-node={feature.id}
        className="node"
        aria-pressed={selected}
        onClick={(event) => {
          // Pointer input is handled on release so a drag never also selects the card.
          if (event.detail === 0) {
            choose(feature.id)
          }
        }}
        title={title}
      >
        <Glyph name={feature.icon} size={layout === compact ? 33 : 44} selected={selected} />
        <span className="node-text">
          <strong className={technical ? 'code-name' : ''}>{title}</strong>
          <span>{subtitle}</span>
        </span>
      </button>
      {questions && (
        <button
          type="button"
          className="question-dot"
          title={questions[0].text}
          aria-label={`Design questions for ${feature.name} (${questions.length})`}
          onClick={() => question(questions[0])}
        >
          ?
        </button>
      )}
    </div>
  )
}
