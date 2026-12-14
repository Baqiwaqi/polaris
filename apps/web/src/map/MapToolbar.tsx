import {
  ArrowUpRight,
  CircleHelp,
  Hand,
  Link2,
  Maximize,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  Undo2,
  X,
} from 'lucide-react'
import type { CanvasProps, MapCamera, MapTools } from '#map/types.ts'
import { IconButton } from '#shared/controls.tsx'

function ZoomControls({ view }: { view: MapCamera }) {
  return (
    <div className="overlay floating scale-tools">
      <IconButton label="Zoom out" onClick={view.zoomOut}>
        <Minus />
      </IconButton>
      <button type="button" className="zoom-value" title="Reset to 100%" onClick={() => view.zoom(1)}>
        {Math.round(view.camera.k * 100)}%
      </button>
      <IconButton label="Zoom in" onClick={view.zoomIn}>
        <Plus />
      </IconButton>
      <i />
      <IconButton label="Fit to screen" onClick={view.reset}>
        <Maximize />
      </IconButton>
    </div>
  )
}

export function MapToolbar({
  view,
  tools,
  canLink,
  undo,
  redo,
  help,
}: Pick<CanvasProps, 'undo' | 'redo' | 'help'> & {
  view: MapCamera
  tools: MapTools
  canLink: boolean
}) {
  const { tool, start, panning, changeTool } = tools
  const reset = () => changeTool('select')
  return (
    <>
      <ZoomControls view={view} />
      <div className="overlay floating toolbelt">
        <IconButton label="Select" className={tool === 'select' && !panning ? 'active' : ''} onClick={reset}>
          <MousePointer2 fill={tool === 'select' ? 'currentColor' : 'none'} />
        </IconButton>
        <IconButton label="Pan map" className={panning ? 'active' : ''} onClick={() => changeTool('pan')}>
          <Hand />
        </IconButton>
        <IconButton
          label="Link features"
          disabled={!canLink}
          className={tool === 'connect' ? 'active' : ''}
          onClick={() => changeTool(tool === 'connect' ? 'select' : 'connect')}
        >
          <Link2 />
        </IconButton>
        <i />
        <IconButton disabled={!undo} label="Undo" onClick={undo}>
          <Undo2 />
        </IconButton>
        <IconButton disabled={!redo} label="Redo" onClick={redo}>
          <Redo2 />
        </IconButton>
      </div>
      {tool === 'connect' && (
        <div className="overlay link-instruction floating">
          <ArrowUpRight />
          {start ? 'Choose the second feature' : 'Choose the first feature'}
          <IconButton label="Stop linking" onClick={reset}>
            <X />
          </IconButton>
        </div>
      )}
      <button type="button" className="overlay legend" onClick={help} title="Map help">
        <span>
          <i />
          Direct
        </span>
        <span>
          <i className="dash" />
          Loose
        </span>
        <CircleHelp />
      </button>
    </>
  )
}
