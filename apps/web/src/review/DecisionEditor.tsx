import { useState } from 'react'
import { Link2, Pencil, Trash2 } from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import { between, titleOf, uid, type Link, type Question } from '#design/project.ts'
import { FeatureSelect, LinkType, type EditorProps } from '#design/ProjectFields.tsx'
import { isSuggestedQuestion, recordDecision, withdrawDecision } from '#review/questions.ts'
import { Footer, IconButton, Modal } from '#shared/controls.tsx'
import { Button } from '#shared/ui/button.tsx'
import { Input } from '#shared/ui/input.tsx'
import { Textarea } from '#shared/ui/textarea.tsx'
import { Checkbox } from '#shared/ui/checkbox.tsx'

export function DecisionEditor({
  p,
  q,
  close,
  save,
  edit,
  remove,
}: EditorProps & { q: Question; edit: () => void; remove: () => void }) {
  const [answer, setAnswer] = useState(q.answer || '')
  const [action, setAction] = useState<'keep' | 'direct' | 'loose' | 'connect'>('keep')
  const [added, setAdded] = useState<Link>({
    id: uid(),
    from: q.owner,
    to: q.other || '',
    kind: 'loose',
    label: 'shares data',
    note: '',
  })
  const [error, setError] = useState('')
  const current = p.links.find((l) => l.id === q.link)
  const canEdit = !isSuggestedQuestion(q) && !q.answer
  const canConnect =
    !current &&
    p.features.some((n) => n.id !== q.owner && (!q.other || q.other === n.id) && !between(p, q.owner, n.id))
  const opposite = current?.kind === 'direct' ? 'loose' : 'direct'
  const f = p.features.find((n) => n.id === q.owner)!
  const onSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!answer.trim()) {
      return setError('Describe what you decided.')
    }
    if (action === 'connect' && (!added.to || between(p, added.from, added.to))) {
      return setError('Choose a feature that is not already linked.')
    }
    save(
      recordDecision(p, q, answer, action, { ...added, label: added.label.trim() || 'shares data' }),
      action === 'keep' ? 'Decision recorded' : 'Decision and link updated',
    )
  }
  return (
    <Modal title={q.answer ? 'Design decision' : 'Design question'} close={close}>
      <form onSubmit={onSubmit}>
        <div className="context">
          <Glyph name={f.icon} size={26} />
          {f.name}
          {q.other && (
            <>
              {' '}
              <Link2 /> {titleOf(p, q.other)}
            </>
          )}
          {canEdit && (
            <>
              <span className="spacer" />
              <IconButton label="Edit question" onClick={edit}>
                <Pencil />
              </IconButton>
            </>
          )}
        </div>
        <h3 className="question-title">{q.text}</h3>
        {q.reason && <p className="reason">{q.reason}</p>}
        <label>
          Decision
          <Textarea
            data-focus
            required
            rows={4}
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value)
              setError('')
            }}
            placeholder="Explain what you decided and why."
          />
        </label>
        {current && (
          <label className="check-label">
            <Checkbox
              checked={action !== 'keep'}
              onCheckedChange={(checked) => setAction(checked ? opposite : 'keep')}
            />
            Make this link{' '}
            {opposite === 'loose' ? 'loose (the next step can wait)' : 'direct (process immediately)'}
          </label>
        )}
        {canConnect && (
          <label className="check-label">
            <Checkbox
              checked={action === 'connect'}
              onCheckedChange={(checked) => setAction(checked ? 'connect' : 'keep')}
            />
            Also add a link
          </label>
        )}
        {action === 'connect' && (
          <>
            {!q.other && (
              <FeatureSelect
                p={p}
                label="To"
                value={added.to}
                change={(to) => setAdded({ ...added, to })}
                exclude={q.owner}
              />
            )}
            <label>
              Link label
              <Input
                maxLength={48}
                value={added.label}
                onChange={(e) => setAdded({ ...added, label: e.target.value })}
              />
            </label>
            <LinkType kind={added.kind} change={(kind) => setAdded({ ...added, kind })} />
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <Footer
          cancel={close}
          submit="Record decision"
          extra={
            <>
              {q.answer && (
                <Button
                  type="button"
                  variant="link"
                  onClick={() => save(withdrawDecision(p, q), 'Decision withdrawn')}
                >
                  Withdraw
                </Button>
              )}
              {canEdit && (
                <IconButton className="red" label="Delete question" onClick={remove}>
                  <Trash2 />
                </IconButton>
              )}
            </>
          }
        />
      </form>
    </Modal>
  )
}
