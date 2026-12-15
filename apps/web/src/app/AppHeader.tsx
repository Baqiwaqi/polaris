import { Link } from '@tanstack/react-router'
import { useEffect, useEffectEvent, useState } from 'react'
import {
  Download,
  FileJson,
  FileText,
  FolderOpen,
  List,
  MessageCircleQuestion,
  Plus,
  Save,
  Waypoints,
} from 'lucide-react'
import logo from '#app/assets/polaris.svg?inline'
import { Button } from '#shared/ui/button.tsx'
import { ProjectMenu } from '#app/ProjectMenu.tsx'
import { useWorkspace, useWorkspaceActions, useWorkspaceState } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { hasCommandModifier, isTyping, modifierKey } from '#controls/shortcuts.ts'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '#shared/ui/dropdown-menu.tsx'

function ExportMenu() {
  const { files, project } = useWorkspace()
  return (
    <DropdownMenuContent align="end" sideOffset={10} className="exports">
      <DropdownMenuLabel>Export current project</DropdownMenuLabel>
      <DropdownMenuItem onSelect={() => files.download(project, 'md')}>
        <FileText />
        <span>
          Design as Markdown<small>Features, decisions and technical design</small>
        </span>
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => files.download(project, 'json')}>
        <FileJson />
        <span>
          Project as JSON<small>Download a separate copy</small>
        </span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}

export function AppHeader() {
  const { files, openQuestions } = useWorkspace()
  const { select, dismissPanel } = useWorkspaceActions()
  const dialogOpen = useWorkspaceState((s) => !!s.dialog)
  const { open, addFeature } = useEditor()
  const { undo, redo } = useHistory()
  const [menu, setMenu] = useState<'projects' | 'export' | null>(null)
  const closeMenu = () => setMenu(null)
  function changeView() {
    closeMenu()
    dismissPanel()
  }
  const shortcuts = useEffectEvent((event: KeyboardEvent) => {
    const modifier = hasCommandModifier(event)
    const key = event.key.toLowerCase()
    const blocked = dialogOpen || files.busy || event.defaultPrevented
    if (modifier && ((key === 'o' && !event.shiftKey) || key === 's')) {
      event.preventDefault()
      if (blocked || event.repeat) {
        return
      }
      closeMenu()
      if (key === 's') {
        void files.save(event.shiftKey)
      } else {
        void files.open()
      }
      return
    }
    if (blocked) {
      return
    }
    if (key === 'escape') {
      closeMenu()
      if (!menu) {
        select('')
      }
    }
    if (!modifier || isTyping(event)) {
      return
    }
    if (key === 'k') {
      event.preventDefault()
      closeMenu()
      open({ kind: 'search' })
    }
    if (key === 'z') {
      event.preventDefault()
      if (event.shiftKey) {
        redo?.()
      } else {
        undo?.()
      }
    }
  })
  useEffect(() => {
    function onNavigate() {
      setMenu(null)
    }
    window.addEventListener('keydown', shortcuts)
    window.addEventListener('popstate', onNavigate)
    return () => {
      window.removeEventListener('keydown', shortcuts)
      window.removeEventListener('popstate', onNavigate)
    }
  }, [])

  return (
    <header className="topbar">
      <div className="brand-group">
        <div className="brand">
          <img className="mark" src={logo} alt="" />
          <span>Polaris</span>
        </div>
        <i />
        <ProjectMenu
          expanded={menu === 'projects'}
          onOpenChange={(expanded) => setMenu(expanded ? 'projects' : null)}
        />
      </div>
      <nav aria-label="View">
        <Link to="/map" onClick={changeView}>
          <Waypoints />
          Mind map
        </Link>
        <Link to="/list" onClick={changeView}>
          <List />
          List
        </Link>
        <Link to="/questions" onClick={changeView}>
          <MessageCircleQuestion />
          Questions{' '}
          {openQuestions.length > 0 && <span className="count nav-count">{openQuestions.length}</span>}
        </Link>
      </nav>
      <div className="header-actions">
        <Button
          variant="outline"
          className="file-action"
          aria-label="Open JSON"
          title={`Open JSON (${modifierKey} O)`}
          aria-keyshortcuts="Control+O Meta+O"
          onClick={files.open}
        >
          <FolderOpen />
          <span>Open</span>
        </Button>
        <Button
          variant="outline"
          className={'file-action' + (files.dirty ? ' changed' : '')}
          aria-label="Save"
          title={`Save as JSON (${modifierKey} S)`}
          aria-keyshortcuts="Control+S Meta+S"
          onClick={() => files.save()}
        >
          <Save />
          <span>Save</span>
        </Button>
        <DropdownMenu
          open={menu === 'export'}
          onOpenChange={(expanded) => setMenu(expanded ? 'export' : null)}
          modal={false}
        >
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="export-button" title="Export" aria-label="Export">
              <Download />
            </Button>
          </DropdownMenuTrigger>
          <ExportMenu />
        </DropdownMenu>
        <Button
          className="add-feature"
          onClick={addFeature}
          aria-label="Add feature"
          title="Add feature (N)"
          aria-keyshortcuts="N"
        >
          <Plus />
          <span>Feature</span>
        </Button>
      </div>
    </header>
  )
}
