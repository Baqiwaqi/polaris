import { useState } from 'react'
import { CornerDownRight, Search } from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import { matchesFeature, type Project } from '#design/project.ts'
import { Modal } from '#shared/controls.tsx'
import { Input } from '#shared/ui/input.tsx'

export function FeatureSearch({
  p,
  close,
  select,
}: {
  p: Project
  close: () => void
  select: (id: string) => void
}) {
  const [value, set] = useState('')
  const results = p.features.filter((f) => matchesFeature(f, value))
  return (
    <Modal title="Find a feature" close={close}>
      <div className="input-icon">
        <Search />
        <Input
          data-focus
          aria-label="Find feature"
          value={value}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length) {
              select(results[0].id)
            }
          }}
          placeholder="Search by name, module or source file…"
        />
      </div>
      <div className="results">
        {results.map((f) => (
          <button type="button" key={f.id} onClick={() => select(f.id)}>
            <Glyph name={f.icon} size={32} />
            <b>{f.name}</b>
            <span>{f.group}</span>
            <CornerDownRight />
          </button>
        ))}
        {!results.length && <p>No features found.</p>}
      </div>
    </Modal>
  )
}
