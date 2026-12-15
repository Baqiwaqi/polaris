import { ChevronRight, Folder } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Glyph } from '#design/Glyph.tsx'
import type { SymbolName } from '#design/project.ts'
import { listProjects, type SavedProject } from '#documents/storage.ts'
import type { Documents } from '#documents/types.ts'
import { Button } from '#shadcn/ui/button.tsx'

function ProjectChoice({
  name,
  detail,
  icon = 'folder',
  open,
}: {
  name: string
  detail: string
  icon?: SymbolName
  open: () => void
}) {
  return (
    <button className="project-choice" type="button" onClick={open}>
      <Glyph name={icon} />
      <span>
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
      <ChevronRight />
    </button>
  )
}

export function ProjectList({ files }: { files: Documents }) {
  const examples = files.docs.filter((doc) => doc.label === 'Example')
  const recovered = files.docs.filter((doc) => doc.label === 'Previous version')
  return (
    <>
      {files.storage.supported && <SavedProjects files={files} />}
      {recovered.length > 0 && (
        <section>
          <h2>Recovered projects</h2>
          {recovered.map((doc) => (
            <ProjectChoice
              key={doc.key}
              name={doc.project.name}
              detail={doc.label}
              open={() => files.activate(doc)}
            />
          ))}
        </section>
      )}
      <section>
        <h2>Examples</h2>
        <div className="picker-examples">
          {examples.map((doc) => (
            <ProjectChoice
              key={doc.key}
              name={doc.project.name}
              detail={doc.project.features.length + ' features · ' + doc.project.links.length + ' links'}
              icon={doc.project.features[0]?.icon}
              open={() => files.activate(doc)}
            />
          ))}
        </div>
      </section>
    </>
  )
}

function SavedProjects({ files }: { files: Documents }) {
  const { pending, error, settings, choose, permissionRequired, allowAccess } = files.storage
  return (
    <section>
      <h2>Saved projects</h2>
      {error && <p role="alert">{error}</p>}
      {pending ? (
        <p>Loading folder…</p>
      ) : settings.folder ? (
        <>
          <p className="flex items-center gap-[8px]">
            <Folder /> {settings.folder}
          </p>
          {permissionRequired ? (
            <div className="flex flex-wrap items-center justify-between gap-[10px]">
              <p>Allow access to see projects and create missing agent instructions.</p>
              <Button variant="outline" onClick={allowAccess}>
                Allow access
              </Button>
            </div>
          ) : (
            <FolderProjects files={files} />
          )}
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <p>Choose a folder for saved projects and AI instructions.</p>
          <Button variant="outline" onClick={choose}>
            <Folder /> Choose folder
          </Button>
        </div>
      )}
    </section>
  )
}

function FolderProjects({ files }: { files: Documents }) {
  const { settings } = files.storage
  const [projects, setProjects] = useState<Array<SavedProject> | 'error'>()

  useEffect(() => {
    let current = true
    void listProjects(settings).then(
      (result) => {
        if (current) {
          setProjects(result)
        }
      },
      () => {
        if (current) {
          setProjects('error')
        }
      },
    )
    return () => {
      current = false
    }
  }, [settings])

  if (!projects) {
    return <p role="status">Looking for projects…</p>
  }
  if (projects === 'error') {
    return (
      <p role="alert">Could not read this folder. Choose another folder in Settings or open a JSON file.</p>
    )
  }
  if (!projects.length) {
    return <p>No Polaris projects in this folder yet.</p>
  }
  return projects.map(({ name, handle }) => (
    <ProjectChoice key={handle.name} name={name} detail={handle.name} open={() => files.openFile(handle)} />
  ))
}
