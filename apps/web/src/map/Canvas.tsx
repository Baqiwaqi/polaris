import { MapControls } from '#map/MapControls.tsx'
import { MapScene } from '#map/MapScene.tsx'
import { MapToolbar } from '#map/MapToolbar.tsx'
import type { CanvasProps } from '#map/types.ts'
import { useMapCamera } from '#map/useMapCamera.ts'
import { useMapFilters } from '#map/useMapFilters.ts'
import { useMapGestures } from '#map/useMapGestures.ts'
import { useMapTools } from '#map/useMapTools.ts'
import { compact } from '#map/viewport.ts'
import { cn } from '#shared/lib/utils.ts'

export default function Canvas(props: CanvasProps) {
  const filters = useMapFilters(props)
  const view = useMapCamera(props, filters)
  const tools = useMapTools(props, view, filters)
  const { drag, pointer, holding, handlers } = useMapGestures(props, view, tools)
  const grid = Math.max(view.camera.k * 22, 12)

  return (
    <div
      ref={view.box}
      className={cn(
        'canvas',
        view.layout === compact && 'small-map',
        holding ? 'holding' : tools.panning ? 'pan' : tools.tool === 'connect' && 'linking',
      )}
      {...handlers}
      style={{
        backgroundSize: `${grid}px ${grid}px`,
        backgroundPosition: `${view.offset.x}px ${view.offset.y}px`,
      }}
    >
      <MapScene
        p={props.p}
        selected={props.selected}
        technical={props.technical}
        question={props.question}
        editLink={props.editLink}
        view={view}
        filters={filters}
        tools={tools}
        drag={drag}
        pointer={pointer}
      />
      <MapControls
        p={props.p}
        selected={props.selected}
        technical={props.technical}
        setLayer={props.setLayer}
        search={props.search}
        add={props.add}
        filters={filters}
        fit={view.reset}
      />
      <MapToolbar
        view={view}
        tools={tools}
        canLink={props.p.features.length >= 2}
        undo={props.undo}
        redo={props.redo}
        help={props.help}
      />
    </div>
  )
}
