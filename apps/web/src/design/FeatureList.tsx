import { useState } from 'react'
import { ChevronRight, Link2, ListFilter, Search } from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import { adjacent, matchesFeature, moduleNames, type Project } from '#design/project.ts'
import { Input } from '#shadcn/ui/input.tsx'
import { NativeSelect } from '#shadcn/ui/native-select.tsx'

export function FeatureList({
  p,
  select,
  selected,
}: {
  p: Project
  select: (id: string) => void
  selected: string
}) {
  const [filter, setFilter] = useState('')
  const [group, setGroup] = useState('')
  const list = p.features.filter((f) => (!group || group === f.group) && matchesFeature(f, filter))
  const groups = moduleNames(p.features)
  return (
    <section className="page list-page">
      <div className="page-inner">
        <div className="page-heading">
          <h1>Features</h1>
          <span className="count">{list.length}</span>
        </div>
        <div className="list-tools">
          <div className="input-icon">
            <Search />
            <Input
              aria-label="Search features"
              placeholder="Search features…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="select-icon">
            <ListFilter />
            <NativeSelect
              aria-label="Filter by module"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
            >
              <option value="">All modules</option>
              {groups.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </NativeSelect>
          </div>
        </div>
        <div className="table-box">
          <div className="table-row thead">
            <span>Feature</span>
            <span>Module</span>
            <span>Links</span>
          </div>
          {list.map((f) => (
            <button
              type="button"
              className={'table-row ' + (selected === f.id ? 'selected' : '')}
              key={f.id}
              onClick={() => select(f.id)}
            >
              <b>
                <Glyph name={f.icon} size={34} />
                <span className="min-w-0">
                  {f.name}
                  {f.purpose && <span className="list-description">{f.purpose}</span>}
                </span>
              </b>
              <span>{f.group}</span>
              <span>
                <Link2 />
                {adjacent(p, f.id).length}
              </span>
              <ChevronRight />
            </button>
          ))}
          {!list.length && (
            <p className="no-results">
              {p.features.length ? 'No features found.' : 'Add your first feature to get started.'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
