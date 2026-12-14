import { useEffect, useMemo, useState } from 'react'
import { adjacent, type Question } from '#design/project.ts'
import type { CanvasProps, Filter } from '#map/types.ts'

export function useMapFilters({
  p,
  selected,
  open,
  focus,
}: Pick<CanvasProps, 'p' | 'selected' | 'open' | 'focus'>) {
  const [filter, setFilter] = useState<Filter>('all')
  const groups = useMemo(() => [...new Set(p.features.map((feature) => feature.group))], [p.features])
  const questions = useMemo(() => {
    const byOwner = new Map<string, Question[]>()
    for (const question of open) {
      const current = byOwner.get(question.owner)
      if (current) current.push(question)
      else byOwner.set(question.owner, [question])
    }
    return byOwner
  }, [open])

  useEffect(() => {
    if (focus) setFilter('all')
  }, [focus])
  useEffect(() => {
    if (filter === 'nearby' && !p.features.some((f) => f.id === selected)) setFilter('all')
    if (filter.startsWith('group:') && !groups.some((group) => 'group:' + group === filter)) setFilter('all')
  }, [filter, groups, p.features, selected])

  const visible = useMemo(() => {
    if (filter !== 'nearby' || !selected) return p.features
    const connected = new Set([selected, ...adjacent(p, selected).flatMap((link) => [link.from, link.to])])
    return p.features.filter((feature) => connected.has(feature.id))
  }, [filter, p, selected])

  const matches = useMemo(() => {
    const ids = new Set<string>()
    for (const feature of visible) {
      if (filter === 'questions' && !questions.has(feature.id)) continue
      if (filter.startsWith('group:') && 'group:' + feature.group !== filter) continue
      ids.add(feature.id)
    }
    return ids
  }, [visible, filter, questions])

  return { filter, setFilter, visible, matches, groups, questions }
}
