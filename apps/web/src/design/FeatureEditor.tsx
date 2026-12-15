import { useRef, useState } from 'react'
import { ChevronDown, X } from 'lucide-react'
import { IconButton } from '#controls/IconButton.tsx'
import { Modal, ModalFooter } from '#controls/Modal.tsx'
import { Glyph, symbolTitle } from '#design/Glyph.tsx'
import { featureTags, icons, key, moduleNames, replace, type Feature } from '#design/project.ts'
import type { EditorProps } from '#design/ProjectFields.tsx'
import { cn } from '#shadcn/cn.ts'
import { fieldStyles, Input } from '#shadcn/ui/input.tsx'
import { Textarea } from '#shadcn/ui/textarea.tsx'

export function FeatureEditor({ p, feature, close, save }: { feature: Feature } & EditorProps) {
  const [f, set] = useState(feature)
  const [draftTag, setDraftTag] = useState('')
  const tagInput = useRef<HTMLInputElement>(null)
  const [chooseIcon, setChooseIcon] = useState(false)
  const [error, setError] = useState('')
  const tags = featureTags(f.data)
  const exists = p.features.some((n) => n.id === f.id)
  const input =
    (k: 'name' | 'group' | 'purpose') => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      set({ ...f, [k]: e.target.value })
      setError('')
    }
  const withTags = (text: string) => featureTags(f.data + ',' + text).join(', ')
  function addTags(text: string) {
    set({ ...f, data: withTags(text) })
    setDraftTag('')
  }
  function removeTag(tag: string) {
    set({ ...f, data: tags.filter((t) => t !== tag).join(', ') })
    tagInput.current?.focus()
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
      data: draftTag.trim() ? withTags(draftTag) : f.data,
    }
    save(
      { ...p, features: replace(p.features, value) },
      exists ? 'Feature updated' : 'Feature added',
      value.id,
    )
  }
  return (
    <Modal title={exists ? 'Edit feature' : 'Add feature'} close={close}>
      <form className="feature-form" onSubmit={submit}>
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
              data-focus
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
        <div className="feature-field">
          <label htmlFor="feature-module">Module</label>
          <Input
            id="feature-module"
            aria-describedby="module-hint"
            list="modules"
            maxLength={60}
            value={f.group}
            onChange={input('group')}
            placeholder="e.g. Sales"
          />
          <datalist id="modules">
            {moduleNames(p.features).map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </datalist>
          <small id="module-hint">Shown on the map. Use it to filter the List.</small>
        </div>
        <label>
          Description
          <Textarea
            rows={4}
            value={f.purpose}
            onChange={input('purpose')}
            placeholder="What can someone do here? What happens next?"
          />
        </label>
        <div className="feature-field">
          <label htmlFor="feature-tag">Tags</label>
          <div
            className={cn(
              fieldStyles,
              'tag-input focus-within:border-primary focus-within:ring-[3px] focus-within:ring-primary/10',
            )}
          >
            {tags.map((tag) => (
              <span className="feature-tag" key={tag}>
                <span>{tag}</span>
                <IconButton label={'Remove tag ' + tag} onClick={() => removeTag(tag)}>
                  <X />
                </IconButton>
              </span>
            ))}
            <Input
              id="feature-tag"
              ref={tagInput}
              value={draftTag}
              autoComplete="off"
              placeholder={tags.length ? 'Add tag…' : 'Press Enter or comma to add a tag'}
              onChange={(e) => {
                const text = e.target.value
                if (/[,;]/.test(text)) {
                  addTags(text)
                } else {
                  setDraftTag(text)
                }
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) {
                  return
                }
                if (e.key === 'Enter') {
                  e.preventDefault()
                  addTags(draftTag)
                } else if (e.key === 'Backspace' && !draftTag && tags.length) {
                  removeTag(tags.at(-1)!)
                }
              }}
            />
          </div>
        </div>
        <ModalFooter cancel={close} submit={exists ? 'Apply' : 'Add feature'} />
      </form>
    </Modal>
  )
}
