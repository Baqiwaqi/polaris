import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Glyph, symbolTitle } from '#design/Glyph.tsx'
import { icons, key, replace, type Feature } from '#design/project.ts'
import type { EditorProps } from '#design/ProjectFields.tsx'
import { Footer, Modal } from '#shared/controls.tsx'
import { Input } from '#shared/ui/input.tsx'
import { Textarea } from '#shared/ui/textarea.tsx'

export function FeatureEditor({
  p,
  feature,
  close,
  save,
  technical,
}: { feature: Feature; technical: boolean } & EditorProps) {
  const [f, set] = useState(feature)
  const [references, setReferences] = useState((feature.sources ?? []).join('\n'))
  const [showTech, setShowTech] = useState(technical)
  const [chooseIcon, setChooseIcon] = useState(false)
  const [error, setError] = useState('')
  const exists = p.features.some((n) => n.id === f.id)
  const input = (k: keyof Feature) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    set({ ...f, [k]: e.target.value })
    setError('')
  }
  const submit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!f.name.trim()) {
      return setError('Enter a feature name.')
    }
    if (p.features.some((n) => n.id !== f.id && key(n.name) === key(f.name))) {
      return setError('A feature with this name already exists.')
    }
    const value = {
      ...f,
      name: f.name.trim(),
      group: f.group.trim() || 'General',
      purpose: f.purpose.trim(),
      component: f.component.trim(),
      data: f.data.trim(),
      contract: f.contract.trim(),
      implementation: f.implementation?.trim() || undefined,
      sources: references.trim()
        ? [
            ...new Set(
              references
                .split('\n')
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ]
        : undefined,
    }
    save(
      { ...p, features: replace(p.features, value) },
      exists ? 'Feature updated' : 'Feature added',
      value.id,
    )
  }
  return (
    <Modal title={exists ? 'Edit feature' : 'Add feature'} close={close}>
      <form onSubmit={submit}>
        <div className="identity">
          <button
            type="button"
            className="icon-choice"
            onClick={() => setChooseIcon(!chooseIcon)}
            title="Choose icon"
            aria-label="Choose icon"
          >
            <Glyph name={f.icon} size={44} />
            <ChevronDown />
          </button>
          <label>
            Name
            <Input
              data-focus={technical ? undefined : true}
              required
              maxLength={70}
              value={f.name}
              placeholder="e.g. Contracts"
              onChange={input('name')}
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {chooseIcon && (
          <div className="pictograms">
            {icons.map((name) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  set({ ...f, icon: name })
                  setChooseIcon(false)
                }}
                title={symbolTitle(name)}
              >
                <Glyph name={name} size={36} />
              </button>
            ))}
          </div>
        )}
        <label>
          Module
          <Input
            list="modules"
            maxLength={60}
            value={f.group}
            onChange={input('group')}
            placeholder="Select a module or enter a new name"
          />
          <datalist id="modules">
            {[...new Set(p.features.map((n) => n.group))].map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </datalist>
        </label>
        <label>
          What can the user do?
          <Textarea
            rows={3}
            value={f.purpose}
            onChange={input('purpose')}
            placeholder="Describe the goal and expected behavior."
          />
        </label>
        <label>
          Data
          <Input value={f.data} onChange={input('data')} placeholder="e.g. customer, quote, email address" />
          <small>Separate fields with commas. Shared fields can prompt a design question.</small>
        </label>
        <button
          type="button"
          className="disclosure"
          aria-expanded={showTech}
          onClick={() => setShowTech(!showTech)}
        >
          Technical design and source code {showTech ? <ChevronUp /> : <ChevronDown />}
        </button>
        {showTech && (
          <>
            <label>
              Source references
              <Textarea
                data-focus={technical ? true : undefined}
                rows={2}
                className="code-input"
                value={references}
                onChange={(e) => setReferences(e.target.value)}
                placeholder={'src/quotes.ts#acceptQuote\ntests/quotes.test.ts'}
              />
              <small>One path per line. Append # and a function name to point to a specific function.</small>
            </label>
            <label>
              How does the code work?
              <Textarea
                rows={3}
                value={f.implementation || ''}
                onChange={input('implementation')}
                placeholder="Where does processing start? What decisions does the code make?"
              />
            </label>
            <label>
              Component
              <Input
                maxLength={100}
                value={f.component}
                onChange={input('component')}
                placeholder="e.g. ContractService"
              />
            </label>
            <label>
              Interface or event
              <Textarea
                rows={2}
                value={f.contract}
                onChange={input('contract')}
                placeholder="e.g. POST /contracts or ContractSigned"
              />
            </label>
          </>
        )}
        <Footer cancel={close} submit={exists ? 'Apply' : 'Add feature'} />
      </form>
    </Modal>
  )
}
