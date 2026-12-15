import { Folder, FolderOpen, HardDrive } from 'lucide-react'
import { useState } from 'react'
import { Modal } from '#controls/Modal.tsx'
import type { Storage } from '#documents/useStorage.ts'
import { Button } from '#shadcn/ui/button.tsx'
import { Checkbox } from '#shadcn/ui/checkbox.tsx'

export function StorageSettings({
  storage,
  open,
  close,
}: {
  storage: Storage
  open: () => Promise<void>
  close: () => void
}) {
  const { settings, supported, pending, error } = storage
  const { folder, autoSave } = settings
  const [folderError, setFolderError] = useState('')
  const desktop = window.polarisStorage

  async function showFolder() {
    if (!desktop) {
      close()
      await open()
      return
    }
    setFolderError('')
    try {
      await desktop.show()
    } catch {
      setFolderError('Could not open this folder. Choose another storage folder.')
    }
  }

  return (
    <Modal title="Settings" close={close}>
      <section aria-labelledby="storage-heading" className="mb-[22px] grid gap-[16px]">
        <h3 id="storage-heading" className="flex items-center gap-[8px]">
          <HardDrive className="text-primary" /> Storage
        </h3>
        {supported ? (
          <>
            <div className="grid gap-[8px]">
              <strong>Default folder</strong>
              <div className="flex min-w-0 items-center gap-[10px] rounded-md border border-border bg-muted px-[12px] py-[10px]">
                <Folder className="text-muted-foreground" />
                <span className="min-w-0 wrap-anywhere">{folder || 'Ask where to save'}</span>
              </div>
              <div className="flex flex-wrap gap-[6px]">
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    setFolderError('')
                    void storage.choose()
                  }}
                >
                  {folder ? 'Change folder' : 'Choose folder'}
                </Button>
                {folder && (
                  <Button type="button" variant="ghost" disabled={pending} onClick={showFolder}>
                    <FolderOpen /> {desktop ? 'Open folder' : 'Open JSON…'}
                  </Button>
                )}
              </div>
              <p>
                {folder
                  ? 'Save creates a JSON file named after the project. Existing files stay in their original location.'
                  : 'Choose a folder to save new projects without a file dialog.'}
              </p>
              <p>
                Polaris adds AGENTS.md, CLAUDE.md and a design skill to this folder. Existing instructions
                stay unchanged.
              </p>
              {settings.directory && (
                <Button
                  type="button"
                  variant="link"
                  className="justify-self-start"
                  onClick={storage.forget}
                  disabled={pending}
                >
                  Ask where to save again
                </Button>
              )}
            </div>
            <div className="grid gap-[6px] border-t border-border pt-[16px]">
              <label className="flex-row items-center gap-[9px]">
                <Checkbox
                  checked={autoSave}
                  disabled={pending || !folder}
                  onCheckedChange={(checked) => storage.autoSave(checked === true)}
                />
                Auto-save
              </label>
              <p>
                {folder
                  ? 'Save changes to all open projects after a second of inactivity.'
                  : 'Choose a folder to enable auto-save.'}
              </p>
            </div>
          </>
        ) : (
          <p>
            This browser cannot remember a folder. Save still lets you choose a file or download a JSON copy.
          </p>
        )}
        {(error || folderError) && (
          <p role="alert" className="text-destructive">
            {error || folderError}
          </p>
        )}
      </section>
      <div className="modal-footer justify-end">
        <Button type="button" onClick={close} disabled={pending}>
          Done
        </Button>
      </div>
    </Modal>
  )
}
