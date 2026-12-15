import {
  Check,
  ChevronDown,
  ClipboardList,
  FileX,
  FolderClosed,
  FolderOpen,
  Pencil,
  Plus,
  RotateCw,
  Save,
  Settings,
} from 'lucide-react'
import { useWorkspace } from '#app/workspace/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { hasChanges } from '#documents/documentState.ts'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '#shadcn/ui/dropdown-menu.tsx'

export function ProjectMenu({
  expanded,
  onOpenChange,
}: {
  expanded: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { files } = useWorkspace()
  const { open, fileAction } = useEditor()
  const { active, dirty } = files
  return (
    <div className="header-menu">
      <DropdownMenu open={expanded} onOpenChange={onOpenChange} modal={false}>
        <DropdownMenuTrigger className="project-btn">
          <span className="document-label">
            <strong>{active.project.name}</strong>
            <small className={dirty ? 'unsaved' : ''}>
              {dirty ? '• ' : ''}
              {active.disk?.handle.name || active.label}
              {dirty ? ' · unsaved' : ''}
            </small>
          </span>
          <ChevronDown />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" alignOffset={-9} sideOffset={1} className="projects">
          <DropdownMenuItem onSelect={() => open({ kind: 'new' })}>
            <Plus />
            New project
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={files.open}>
            <FolderOpen />
            Open JSON
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => files.save(true)}>
            <Save />
            Save as…
          </DropdownMenuItem>
          {active.disk && (
            <DropdownMenuItem onSelect={() => fileAction('reload')}>
              <RotateCw />
              Reload file
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => open({ kind: 'rename' })}>
            <Pencil />
            Rename project
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => open({ kind: 'batch' })}>
            <ClipboardList />
            Paste features
          </DropdownMenuItem>
          {files.docs.length > 1 && (
            <DropdownMenuItem onSelect={() => fileAction('close')}>
              <FileX />
              Close project
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => open({ kind: 'settings' })}>
            <Settings />
            Settings
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Open in this session</DropdownMenuLabel>
          {files.docs.map((item) => (
            <DropdownMenuItem
              key={item.key}
              onSelect={() => {
                if (active.key !== item.key) {
                  files.activate(item)
                }
              }}
            >
              <FolderClosed />
              <span className="document-label">
                <strong>{item.project.name}</strong>
                <small>
                  {hasChanges(item) ? '• ' : ''}
                  {item.disk?.handle.name || item.label}
                </small>
              </span>
              {active.key === item.key && <Check className="end" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
