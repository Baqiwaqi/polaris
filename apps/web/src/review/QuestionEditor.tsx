import { useState } from 'react'
import { adjacent, replace, titleOf, uid, type Question } from '#design/project.ts'
import { FeatureSelect, type EditorProps } from '#design/ProjectFields.tsx'
import { Footer, Modal } from '#shared/controls.tsx'
import { Textarea } from '#shared/ui/textarea.tsx'
import { NativeSelect } from '#shared/ui/native-select.tsx'

export function QuestionEditor({
  p,
  owner,
  question,
  close,
  save,
}: EditorProps & { owner: string; question?: Question }) {
  const [id, setId] = useState(owner)
  const [linkId, setLink] = useState(question?.link || '')
  const links = adjacent(p, id)
  const link = links.find((l) => l.id === linkId)
  const [text, setText] = useState(question?.text || '')
  const [reason, setReason] = useState(question?.reason || '')
  return (
    <Modal title={question ? 'Edit design question' : 'Add design question'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!id || !text.trim()) {
            return
          }
          const updated = {
            ...question,
            id: question?.id ?? uid(),
            owner: id,
            text: text.trim(),
            reason: reason.trim() || undefined,
            link: link?.id,
            other: link
              ? link.from === id
                ? link.to
                : link.from
              : question?.owner === id && !question.link
                ? question.other
                : undefined,
          }
          save(
            { ...p, questions: replace(p.questions, updated) },
            question ? 'Design question updated' : 'Design question added',
          )
        }}
      >
        <FeatureSelect
          p={p}
          label="Feature"
          value={id}
          change={(value) => {
            setId(value)
            setLink('')
          }}
        />
        {links.length > 0 && (
          <label>
            Which link?
            <NativeSelect value={linkId} onChange={(e) => setLink(e.target.value)}>
              <option value="">Just this feature</option>
              {links.map((l) => (
                <option key={l.id} value={l.id}>
                  {titleOf(p, l.from)} → {titleOf(p, l.to)}
                </option>
              ))}
            </NativeSelect>
          </label>
        )}
        <label>
          Design question
          <Textarea
            data-focus
            required
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="What do we still need to decide?"
          />
        </label>
        <label>
          Context (optional)
          <Textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What did you notice in the code? Which assumption do you want to test?"
          />
        </label>
        <Footer cancel={close} submit={question ? 'Apply' : 'Add question'} />
      </form>
    </Modal>
  )
}
