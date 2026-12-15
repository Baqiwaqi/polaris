import { Outlet, useMatchRoute, useNavigate } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppHeader } from '#app/AppHeader.tsx'
import { EditorDialogs } from '#app/EditorDialogs.tsx'
import logo from '#app/assets/polaris.svg?inline'
import { WorkspaceProvider, useWorkspace } from '#app/workspace/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { IconButton } from '#controls/IconButton.tsx'
import { blank } from '#design/project.ts'
import { DocumentControls } from '#documents/DocumentControls.tsx'
import { ProjectPicker } from '#documents/ProjectPicker.tsx'
import { useDocuments } from '#documents/useDocuments.ts'

const noticeDurationMs = 3200

export function AppLayout() {
  const navigate = useNavigate()
  const matchRoute = useMatchRoute()
  const [session, setSession] = useState(0)
  const [notice, setNotice] = useState<{ message: string }>()
  const files = useDocuments(onLoad, announce)
  const choosing = session === 0
  const title = choosing ? 'Choose a project' : (files.dirty ? '• ' : '') + files.active.project.name
  useEffect(() => {
    document.title = title + ' · Polaris'
  }, [title])

  function showMap() {
    if (!matchRoute({ to: '/map' })) {
      void navigate({ to: '/map', replace: true })
    }
  }
  function onLoad() {
    setSession((version) => version + 1)
    if (!choosing) {
      showMap()
    }
  }
  function createProject(name: string) {
    files.add(blank(name))
    showMap()
  }
  function announce(message: string) {
    setNotice({ message })
  }
  useEffect(() => {
    if (!notice) {
      return
    }
    const timer = window.setTimeout(() => setNotice(undefined), noticeDurationMs)
    return () => window.clearTimeout(timer)
  }, [notice])

  return (
    <div className="app" inert={files.blocking} aria-busy={files.busy}>
      {choosing ? (
        <ProjectPicker files={files} logo={logo} create={createProject} />
      ) : (
        <WorkspaceProvider key={session} files={files} announce={announce}>
          <AppHeader />
          <ProjectView />
          <EditorDialogs />
        </WorkspaceProvider>
      )}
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
