import { useEffect, useEffectEvent, useState } from 'react'
import { between, type Point } from '#design/project.ts'
import type { CanvasProps, MapCamera, MapFilters, Tool, ToolState } from '#map/types.ts'

export function useMapTools(
  { p, select, editLink, connect }: Pick<CanvasProps, 'p' | 'select' | 'editLink' | 'connect'>,
  view: MapCamera,
  { visible, setFilter }: MapFilters,
) {
  const [{ tool, start, pointer }, setTool] = useState<ToolState>({ tool: 'select' })
  const [space, setSpace] = useState(false)

  if (start && !visible.some((feature) => feature.id === start)) {
    setTool({ tool: 'select' })
  }

  function changeTool(next: Tool) {
    if (next === 'connect') {
      setFilter('all')
    }
    setTool({ tool: next })
  }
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
    if (document.querySelector('[role="dialog"], [role="menu"]') || event.ctrlKey || event.metaKey) {
      return
    }
    if (event.key === 'Escape') {
      return changeTool('select')
    }
    const target = event.target as Element | null
    if (target?.closest?.('input,textarea,select,button')) {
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

  return { tool, panning: space || tool === 'pan', start, pointer, previewLink, changeTool, choose }
}
