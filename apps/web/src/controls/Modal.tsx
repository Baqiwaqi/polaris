import { useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from '#controls/IconButton.tsx'
import { Button } from '#shadcn/ui/button.tsx'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '#shadcn/ui/dialog.tsx'

function modalOpener() {
  const focused = document.querySelector<HTMLElement>(':focus')
  const menuTriggerId = focused?.closest('[role="menu"]')?.getAttribute('aria-labelledby')
  return menuTriggerId ? document.getElementById(menuTriggerId) : focused
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          close()
        }
      }}
    >
      <DialogContent
        className="modal"
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          opener.current = modalOpener()
          const field = (event.target as HTMLElement).querySelector<HTMLElement>('[data-focus]')
          if (!field) {
            return
          }
          event.preventDefault()
          field.focus()
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (document.activeElement === document.body) {
            opener.current?.focus({ preventScroll: true })
          }
        }}
      >
        <div className="modal-heading">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose asChild>
            <IconButton label="Close">
              <X />
            </IconButton>
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function ModalFooter({
  cancel,
  submit,
  danger = false,
  disabled,
  extra,
}: {
  cancel: () => void
  submit: string
  danger?: boolean
  disabled?: boolean
  extra?: ReactNode
}) {
  return (
    <div className="modal-footer">
      {extra}
      <span className="spacer" />
      <Button type="button" variant="ghost" onClick={cancel}>
        Cancel
      </Button>
      <Button type="submit" variant={danger ? 'destructive' : 'default'} disabled={disabled}>
        {submit}
      </Button>
    </div>
  )
}
