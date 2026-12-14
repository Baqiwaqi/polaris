import { Outlet, useMatchRoute, useNavigate } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppHeader } from '#app/AppHeader.tsx'
import { EditorDialogs } from '#app/EditorDialogs.tsx'
import { WorkspaceProvider, useWorkspace } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { DocumentControls } from '#documents/DocumentControls.tsx'
import { useDocuments } from '#documents/useDocuments.ts'
import { IconButton } from '#shared/controls.tsx'

export function AppLayout() {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const [session, setSession] = useState(0)
  const [notice, setNotice] = useState<{ message: string }>()
  const files = useDocuments(onLoad, announce)

  function onLoad() {
    // Switching or reloading a project starts fresh. Changing views keeps the session.
    setSession((version) => version + 1)
    if (!matchRoute({ to: '/map' })) {
      void navigate({ to: '/map', replace: true })
    }
  }
  function announce(message: string) {
    setNotice({ message })
  }
  useEffect(() => {
    if (!notice) {
      return
    }
    const timer = window.setTimeout(() => setNotice(undefined), 3200)
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <div className="app" inert={files.busy} aria-busy={files.busy}>
      <WorkspaceProvider key={session} files={files} announce={announce}>
        <AppHeader />
        <ProjectView />
        <EditorDialogs />
      </WorkspaceProvider>
      {notice && (
        <output className="toast">
          {notice.message}
          <IconButton label="Dismiss notification" onClick={() => setNotice(undefined)}>
            <X />
          </IconButton>
        </output>
      )}
    </div>
  )
}

function ProjectView() {
  const { files } = useWorkspace()
  const { fileAction } = useEditor()
  return (
    <>
      <DocumentControls files={files} reload={() => fileAction('reload')} />
      <main>
        <Outlet />
      </main>
    </>
  )
}
