import { useState } from 'react'
import type { Project } from '#design/project.ts'
import { Footer, Modal } from '#shared/controls.tsx'
import { Input } from '#shared/ui/input.tsx'

export function ProjectEditor({
  p,
  rename,
  close,
  save,
}: {
  p: Project
  rename: boolean
  close: () => void
  save: (name: string) => void
}) {
  const [value, setValue] = useState(rename ? p.name : '')
  return (
    <Modal title={rename ? 'Rename project' : 'New project'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) {
            save(value.trim())
          }
        }}
      >
        <label>
          Project name
          <Input
            data-focus
            required
            value={value}
            maxLength={80}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Application name"
          />
        </label>
        <Footer cancel={close} submit={rename ? 'Apply' : 'Create project'} />
      </form>
    </Modal>
  )
}
