import { Check, CodeXml, Layers3, Plus, Search, SlidersHorizontal } from 'lucide-react'
import { modifierKey } from '#controls/shortcuts.ts'
import type { CanvasProps, Filter, MapFilters } from '#map/types.ts'
import { Button } from '#shared/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '#shared/ui/dropdown-menu.tsx'

function FilterMenu({ filters, selected, fit }: { filters: MapFilters; selected: string; fit: () => void }) {
  const { filter, matches, groups, setFilter } = filters
  const options: Array<[Filter, string]> = [['all', 'All features']]
  if (selected) {
    options.push(['nearby', 'Selection and links'])
  }
  options.push(['questions', 'With open questions'])
  for (const group of groups) {
    options.push([`group:${group}`, group])
  }
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        className={'floating filter-btn' + (filter === 'all' ? '' : ' filtered')}
        aria-label="Filter"
        title="Filter"
      >
        <SlidersHorizontal />
        {filter !== 'all' && <span>{matches.size}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8}>
        <DropdownMenuLabel>Highlight on map</DropdownMenuLabel>
        {options.map(([value, label]) => (
          <DropdownMenuItem
            key={value}
            onSelect={() => {
              fit()
              setFilter(value)
            }}
          >
            {label}
            {filter === value && <Check className="ml-auto text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function MapControls({
  p,
  selected,
  technical,
  setLayer,
  search,
  add,
  filters,
  fit,
}: Pick<CanvasProps, 'p' | 'selected' | 'technical' | 'setLayer' | 'search' | 'add'> & {
  filters: MapFilters
  fit: () => void
}) {
  return (
    <>
      {!filters.visible.length && (
        <div className="overlay empty">
          <Layers3 />
          <h2>Start with one feature</h2>
          <p>What can a user do in {p.name}?</p>
          <Button onClick={add} title="Add feature (N)" aria-keyshortcuts="N">
            <Plus />
            Add feature
          </Button>
        </div>
      )}
      <div className="overlay layers floating">
        <button type="button" className={!technical ? 'active' : ''} onClick={() => setLayer('function')}>
          <Layers3 />
          Functional
        </button>
        <button type="button" className={technical ? 'active' : ''} onClick={() => setLayer('tech')}>
          <CodeXml />
          Technical
        </button>
      </div>
      <div className="overlay map-find">
        <button type="button" className="floating search-btn" onClick={search} aria-label="Find feature">
          <Search />
          <span>Search</span>
          <kbd>{modifierKey} K</kbd>
        </button>
        <FilterMenu filters={filters} selected={selected} fit={fit} />
      </div>
    </>
  )
}
