import { Check } from 'lucide-react'
import type { Link, Project } from '#design/project.ts'
import { NativeSelect } from '#shadcn/ui/native-select.tsx'

type Commit = (p: Project, message: string, selected?: string) => void
export type EditorProps = { p: Project; close: () => void; save: Commit }

export function LinkKindLabel({ kind }: { kind: Link['kind'] }) {
  return (
    <>
      <i className={`link-line ${kind}`} />
      {kind === 'direct' ? 'Direct' : 'Loose'}
    </>
  )
}

export function LinkType({ kind, change }: { kind: Link['kind']; change: (kind: Link['kind']) => void }) {
  return (
    <fieldset>
      <legend>Link</legend>
      <div className="kinds">
        {(['direct', 'loose'] as const).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={kind === value}
            className={kind === value ? 'selected' : ''}
            onClick={() => change(value)}
          >
            <b>
              <LinkKindLabel kind={value} />
              {kind === value && <Check />}
            </b>
            <small>{value === 'direct' ? 'Required in this step' : 'Can run later'}</small>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
export function FeatureSelect({
  p,
  value,
  label,
  change,
  exclude,
}: {
  p: Project
  value: string
  label: string
  change: (id: string) => void
  exclude?: string
}) {
  return (
    <label>
      {label}
      <NativeSelect
        required
        data-focus={!value || undefined}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="" disabled>
          Choose feature
        </option>
        {p.features.map((f) => (
          <option disabled={f.id === exclude} key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </NativeSelect>
    </label>
  )
}
