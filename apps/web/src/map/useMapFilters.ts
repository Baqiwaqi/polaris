import { useMemo, useState } from 'react'
import { adjacent, type Question } from '#design/project.ts'
import type { CanvasProps, Filter } from '#map/types.ts'

export function useMapFilters({
  p,
  selected,
  open,
  focus,
}: Pick<CanvasProps, 'p' | 'selected' | 'open' | 'focus'>) {
  const [choice, setChoice] = useState<{ filter: Filter; focus: CanvasProps['focus'] }>({
    filter: 'all',
    focus,
  })
  const { filter } = choice
  function setFilter(value: Filter) {
    setChoice({ filter: value, focus })
  }
  const groups = useMemo(() => [...new Set(p.features.map((feature) => feature.group))], [p.features])
  const questions = useMemo(() => {
    const byOwner = new Map<string, Array<Question>>()
    for (const question of open) {
      const current = byOwner.get(question.owner)
      if (current) {
        current.push(question)
      } else {
        byOwner.set(question.owner, [question])
      }
    }
    return byOwner
  }, [open])

  // Drop invalid choices permanently so undo cannot bring a stale filter back.
  const missingSelection = filter === 'nearby' && !p.features.some((f) => f.id === selected)
  const missingGroup = filter.startsWith('group:') && !groups.some((group) => 'group:' + group === filter)
  if (filter !== 'all' && ((focus && focus !== choice.focus) || missingSelection || missingGroup)) {
    setFilter('all')
  }

  const visible = useMemo(() => {
    if (filter !== 'nearby' || !selected) {
      return p.features
    }
    const connected = new Set([selected, ...adjacent(p, selected).flatMap((link) => [link.from, link.to])])
    return p.features.filter((feature) => connected.has(feature.id))
  }, [filter, p, selected])

  const matches = useMemo(() => {
    const ids = new Set<string>()
    for (const feature of visible) {
      if (filter === 'questions' && !questions.has(feature.id)) {
        continue
      }
      if (filter.startsWith('group:') && 'group:' + feature.group !== filter) {
        continue
      }
      ids.add(feature.id)
    }
    return ids
  }, [visible, filter, questions])

  return { filter, setFilter, visible, matches, groups, questions }
}
