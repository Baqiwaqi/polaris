import { useState } from 'react'
import { Modal, ModalFooter } from '#controls/Modal.tsx'
import { Input } from '#shadcn/ui/input.tsx'

export function ProjectEditor({
  name,
  close,
  save,
}: {
  name?: string
  close: () => void
  save: (name: string) => void
}) {
  const [value, setValue] = useState(name ?? '')
  const rename = name !== undefined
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
        <ModalFooter cancel={close} submit={rename ? 'Apply' : 'Create project'} />
      </form>
    </Modal>
  )
}
