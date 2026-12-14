import { useState } from 'react'
import { ChevronRight, CircleHelp, Link2, ListFilter, Search } from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import { adjacent, matchesFeature, type Project, type Question } from '#design/project.ts'
import { Input } from '#shared/ui/input.tsx'
import { NativeSelect } from '#shared/ui/native-select.tsx'

export function FeatureList({
  p,
  qs,
  select,
  selected,
}: {
  p: Project
  qs: Array<Question>
  select: (id: string) => void
  selected: string
}) {
  const [filter, setFilter] = useState('')
  const [group, setGroup] = useState('')
  const list = p.features.filter((f) => (!group || group === f.group) && matchesFeature(f, filter))
  const groups = [...new Set(p.features.map((f) => f.group))]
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
            <span>Open questions</span>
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
                {f.name}
              </b>
              <span>{f.group}</span>
              <span>
                <Link2 />
                {adjacent(p, f.id).length}
              </span>
              <span>
                <CircleHelp />
                {qs.filter((q) => q.owner === f.id && !q.answer).length}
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
