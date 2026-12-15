import { useState } from 'react'
import { ArrowRightLeft, Trash2 } from 'lucide-react'
import { between, saveLink, type Link } from '#design/project.ts'
import { FeatureSelect, LinkType, type EditorProps } from '#design/ProjectFields.tsx'
import { Footer, IconButton, Modal } from '#shared/controls.tsx'
import { Input } from '#shared/ui/input.tsx'
import { Textarea } from '#shared/ui/textarea.tsx'

export function LinkEditor({
  p,
  link,
  close,
  save,
  remove,
}: EditorProps & { link: Link; remove: () => void }) {
  const [l, set] = useState(link)
  const exists = p.links.some((el) => el.id === l.id)
  const duplicate = between(p, l.from, l.to)
  const invalid = duplicate && duplicate.id !== l.id
  function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    if (invalid || !l.from || !l.to || l.from === l.to) {
      return
    }
    const newLink = { ...l, label: l.label.trim() || 'uses', note: l.note.trim() }
    save(saveLink(p, newLink), exists ? 'Link updated' : 'Features linked')
  }
  return (
    <Modal title={exists ? 'Edit link' : 'Link features'} close={close}>
      <form onSubmit={submit}>
        <div className="pair-fields">
          <FeatureSelect
            p={p}
            label="From"
            value={l.from}
            change={(from) => set({ ...l, from })}
            exclude={l.to}
          />
          <IconButton label="Reverse direction" onClick={() => set({ ...l, from: l.to, to: l.from })}>
            <ArrowRightLeft />
          </IconButton>
          <FeatureSelect p={p} label="To" value={l.to} change={(to) => set({ ...l, to })} exclude={l.from} />
        </div>
        {invalid && (
          <p className="error" role="alert">
            These features are already linked. Click the line to edit the link.
          </p>
        )}
        <label>
          Link label
          <Input
            data-focus
            maxLength={48}
            value={l.label}
            onChange={(e) => set({ ...l, label: e.target.value })}
            placeholder="e.g. supplies data"
          />
        </label>
        <LinkType kind={l.kind} change={(kind) => set({ ...l, kind })} />
        <label>
          How do the features work together?
          <Textarea
            rows={3}
            value={l.note}
            onChange={(e) => set({ ...l, note: e.target.value })}
            placeholder="What does one feature pass to the other?"
          />
        </label>
        <Footer
          cancel={close}
          submit={exists ? 'Apply' : 'Link'}
          extra={
            exists && (
              <IconButton className="red" label="Delete link" onClick={remove}>
                <Trash2 />
              </IconButton>
            )
          }
        />
      </form>
    </Modal>
  )
}
