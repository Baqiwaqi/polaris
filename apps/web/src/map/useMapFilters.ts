import { useMemo, useState } from 'react'
import { adjacent, moduleNames } from '#design/project.ts'
import type { CanvasProps, Filter } from '#map/types.ts'

export function useMapFilters({ p, selected, focus }: Pick<CanvasProps, 'p' | 'selected' | 'focus'>) {
  const [choice, setChoice] = useState<{ filter: Filter; focus: CanvasProps['focus'] }>({
    filter: 'all',
    focus,
  })
  const { filter } = choice
  function setFilter(value: Filter) {
    setChoice({ filter: value, focus })
  }
  const groups = useMemo(() => moduleNames(p.features), [p.features])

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
      if (filter.startsWith('group:') && 'group:' + feature.group !== filter) {
        continue
      }
      ids.add(feature.id)
    }
    return ids
  }, [visible, filter])

  return { filter, setFilter, visible, matches, groups }
}
