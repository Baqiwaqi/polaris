import { useState } from 'react'
import { batchAdd, parseEntries } from '#design/paste.ts'
import type { EditorProps } from '#design/ProjectFields.tsx'
import { Modal } from '#shared/controls.tsx'
import { Textarea } from '#shared/ui/textarea.tsx'
import { Button } from '#shared/ui/button.tsx'

export function BatchEditor({ p, close, save }: EditorProps) {
  const [text, setText] = useState('')
  const { entries, skipped, problems } = parseEntries(text, p.features)
  const count = entries.length
  return (
    <Modal title="Paste features" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!count || problems.length) {
            return
          }
          save(batchAdd(p, entries), count === 1 ? '1 feature added' : count + ' features added')
        }}
      >
        <p>
          Paste one feature per line. You can include a module, description and data fields. Separate columns
          with vertical bars or paste directly from a spreadsheet.
        </p>
        <label>
          Features
          <Textarea
            data-focus
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={
              'Contracts | Sales | Record terms | customer, contract\nRenewals | Sales | Renew a contract | contract'
            }
          />
        </label>
        {problems.length > 0 ? (
          <p className="error" role="alert">
            {problems[0]}
          </p>
        ) : (
          <div className="batch-result">
            {count === 1 ? '1 new feature' : count + ' new features'}
            {skipped > 0 && ' · ' + skipped + ' duplicates skipped'}
          </div>
        )}
        <div className="form-end">
          <span className="spacer" />
          <Button variant="ghost" type="button" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!count || !!problems.length}>Add</Button>
        </div>
      </form>
    </Modal>
  )
}
