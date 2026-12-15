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
import { IconButton } from '#controls/IconButton.tsx'
import { LinkKindLabel } from '#design/ProjectFields.tsx'
import type { CanvasProps, MapCamera, MapTools } from '#map/types.ts'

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
  undo,
  redo,
  help,
}: Pick<CanvasProps, 'undo' | 'redo' | 'help'> & {
  view: MapCamera
  tools: MapTools
}) {
  const { tool, start, panning, changeTool, canLink, toggleLink } = tools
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
          title="Link features (L starts from selection)"
          aria-keyshortcuts="L"
          aria-pressed={tool === 'connect'}
          disabled={!canLink}
          className={tool === 'connect' ? 'active' : ''}
          onClick={() => toggleLink()}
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
        <div className="overlay link-instruction floating" role="status">
          <ArrowUpRight />
          {start ? 'Choose the second feature' : 'Choose the first feature'}
          <IconButton
            label="Stop linking"
            title="Stop linking (Esc)"
            aria-keyshortcuts="Escape"
            onClick={reset}
          >
            <X />
          </IconButton>
        </div>
      )}
      <button type="button" className="overlay legend" onClick={help} title="Map help">
        <span>
          <LinkKindLabel kind="direct" />
        </span>
        <span>
          <LinkKindLabel kind="loose" />
        </span>
        <CircleHelp />
      </button>
    </>
  )
}
