import { useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '#shared/ui/button.tsx'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '#shared/ui/dialog.tsx'
import { cn } from '#shared/lib/utils.ts'

export function IconButton({
  label,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn('icon-button', className)}
      title={label}
      aria-label={label}
      {...props}
    />
  )
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const returnFocus = useRef<HTMLElement | null>(null)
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
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          // A menu item disappears when it opens an editor. Return to its trigger.
          const current = document.querySelector<HTMLElement>(':focus')
          if (current) {
            const trigger = current.closest('[role="menu"]')?.getAttribute('aria-labelledby')
            returnFocus.current = trigger ? document.getElementById(trigger) : current
          }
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
            returnFocus.current?.focus({ preventScroll: true })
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

export function Footer({
  cancel,
  submit,
  danger = false,
  extra,
}: {
  cancel: () => void
  submit: string
  danger?: boolean
  extra?: ReactNode
}) {
  return (
    <div className="form-end">
      {extra}
      <span className="spacer" />
      <Button type="button" variant="ghost" onClick={cancel}>
        Cancel
      </Button>
      <Button type="submit" variant={danger ? 'destructive' : 'default'}>
        {submit}
      </Button>
    </div>
  )
}

export type Deletion = { label: string; text: string; confirm: () => void }
export function Confirm({ item, close }: { item: Deletion; close: () => void }) {
  return (
    <Modal title={'Delete ' + item.label + '?'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          item.confirm()
        }}
      >
        <p>{item.text}</p>
        <Footer submit="Delete" danger cancel={close} />
      </form>
    </Modal>
  )
}
