import { useEffect, useEffectEvent, useState } from 'react'
import { isTyping } from '#controls/shortcuts.ts'
import { between, hasFeaturePair, type Point } from '#design/project.ts'
import { useFeatureShortcuts } from '#design/useFeatureShortcuts.ts'
import type { CanvasProps, MapCamera, MapFilters, Tool, ToolState } from '#map/types.ts'

export function useMapTools(
  { p, selected, select, editLink, connect, add, busy, onLinkStart }: CanvasProps,
  view: MapCamera,
  { visible, setFilter }: MapFilters,
) {
  const [{ tool, start, pointer }, setTool] = useState<ToolState>({ tool: 'select' })
  const [space, setSpace] = useState(false)

  const canLink = hasFeaturePair(p)
  if (tool === 'connect' && (!canLink || (start && !visible.some((feature) => feature.id === start)))) {
    setTool({ tool: 'select' })
  }

  function changeTool(next: Exclude<Tool, 'connect'>) {
    setTool({ tool: next })
  }
  function toggleLink(from?: string) {
    if (!canLink) {
      return
    }
    if (tool === 'connect') {
      return changeTool('select')
    }
    onLinkStart()
    setFilter('all')
    setTool({ tool: 'connect', start: from })
  }
  useFeatureShortcuts({
    busy,
    add() {
      changeTool('select')
      add()
    },
    link: () => toggleLink(p.features.find((feature) => feature.id === selected)?.id),
  })
  function previewLink(point: Point) {
    setTool({ tool: 'connect', start, pointer: point })
  }
  function choose(id: string) {
    if (tool !== 'connect') {
      return select(id)
    }
    if (!start || start === id) {
      return setTool({ tool, start: start ? undefined : id })
    }
    const current = between(p, start, id)
    if (current) {
      editLink(current)
    } else {
      connect(start, id)
    }
    changeTool('select')
  }

  const keydown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.defaultPrevented ||
      event.isComposing ||
      event.ctrlKey ||
      event.metaKey ||
      document.querySelector('[role="dialog"], [role="menu"]')
    ) {
      return
    }
    if (event.key === 'Escape') {
      return changeTool('select')
    }
    const target = event.target as Element | null
    if (isTyping(event) || target?.closest?.('button')) {
      return
    }
    if (event.code === 'Space') {
      event.preventDefault()
      setSpace(true)
    }
    if (event.key === '0') {
      view.reset()
    }
    if (event.key === '+' || event.key === '=') {
      view.zoomIn()
    }
    if (event.key === '-') {
      view.zoomOut()
    }
  })
  useEffect(() => {
    const clear = () => setSpace(false)
    const keyup = (event: KeyboardEvent) => {
      if (event.code === 'Space') {
        clear()
      }
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', clear)
    }
  }, [])

  return {
    tool,
    panning: space || tool === 'pan',
    start,
    pointer,
    previewLink,
    changeTool,
    choose,
    canLink,
    toggleLink,
  }
}
