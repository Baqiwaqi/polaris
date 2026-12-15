import { FolderOpen, Plus, Settings } from 'lucide-react'
import { useEffect, useEffectEvent, useState } from 'react'
import { hasCommandModifier, modifierKey } from '#controls/shortcuts.ts'
import { ProjectEditor } from '#design/ProjectEditor.tsx'
import { DocumentControls } from '#documents/DocumentControls.tsx'
import { ProjectList } from '#documents/ProjectList.tsx'
import { StorageSettings } from '#documents/StorageSettings.tsx'
import type { Documents } from '#documents/types.ts'
import { Button } from '#shadcn/ui/button.tsx'
import '#documents/project-picker.css'

export function ProjectPicker({
  files,
  logo,
  create,
}: {
  files: Documents
  logo: string
  create: (name: string) => void
}) {
  const [dialog, setDialog] = useState<'new' | 'settings'>()
  const close = () => setDialog(undefined)
  const openShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      hasCommandModifier(event) &&
      !event.shiftKey &&
      !event.defaultPrevented &&
      event.key.toLowerCase() === 'o'
    ) {
      event.preventDefault()
      if (!dialog && !files.busy && !event.repeat) {
        void files.open()
      }
    }
  })
  useEffect(() => {
    window.addEventListener('keydown', openShortcut)
    return () => window.removeEventListener('keydown', openShortcut)
  }, [])

  return (
    <>
      <DocumentControls files={files} />
      <main className="project-picker">
        <div className="picker-panel">
          <div className="picker-brand">
            <div className="brand">
              <img src={logo} className="mark" alt="" />
              Polaris
            </div>
            {files.storage.supported && (
              <Button variant="ghost" onClick={() => setDialog('settings')}>
                <Settings /> Settings
              </Button>
            )}
          </div>
          <div className="picker-heading">
            <h1>Choose a project</h1>
            <Button
              variant="outline"
              onClick={files.open}
              title={`Open JSON (${modifierKey} O)`}
              aria-keyshortcuts="Control+O Meta+O"
            >
              <FolderOpen /> Open JSON
            </Button>
            <Button onClick={() => setDialog('new')}>
              <Plus /> New project
            </Button>
          </div>
          <ProjectList files={files} />
        </div>
      </main>
      {dialog === 'new' && <ProjectEditor close={close} save={create} />}
      {dialog === 'settings' && <StorageSettings storage={files.storage} open={files.open} close={close} />}
    </>
  )
}
