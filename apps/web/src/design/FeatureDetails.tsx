import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Ellipsis,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Waypoints,
  X,
} from 'lucide-react'
import { IconButton } from '#controls/IconButton.tsx'
import { Glyph } from '#design/Glyph.tsx'
import { adjacent, featureTags, labelOf, type Project, type Link, type Feature } from '#design/project.ts'
import { Button } from '#shadcn/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '#shadcn/ui/dropdown-menu.tsx'

export function FeatureDetails({
  p,
  f,
  edit,
  remove,
  editLink,
  addLink,
  showOnMap,
  close,
}: {
  p: Project
  f: Feature
  edit: () => void
  remove: () => void
  editLink: (l: Link) => void
  addLink: () => void
  showOnMap?: () => void
  close: () => void
}) {
  const links = adjacent(p, f.id)
  const tags = featureTags(f.data)
  return (
    <>
      <button type="button" className="shade" aria-label="Hide panel" onClick={close} />
      <aside className="inspector">
        <div className="detail-head">
          <h2>Feature details</h2>
          <span className="spacer" />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <IconButton label="More options">
                <Ellipsis />
              </IconButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={edit}>
                <Pencil />
                Edit feature
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={remove}>
                <Trash2 />
                Delete feature
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <IconButton label="Close panel" onClick={close}>
            <X />
          </IconButton>
        </div>
        <div className="inspector-scroll">
          <section className="detail-intro">
            <div className="detail-title">
              <Glyph name={f.icon} size={48} />
              <div>
                <h1>{f.name}</h1>
                <span>{f.group}</span>
              </div>
              <IconButton label="Edit feature" onClick={edit}>
                <Pencil />
              </IconButton>
            </div>
            {f.purpose ? (
              <p>{f.purpose}</p>
            ) : (
              <Button variant="link" onClick={edit}>
                + Add description
              </Button>
            )}
            {tags.length > 0 && (
              <ul className="detail-tags" aria-label="Tags">
                {tags.map((tag) => (
                  <li className="feature-tag" key={tag}>
                    {tag}
                  </li>
                ))}
              </ul>
            )}
            {showOnMap && (
              <Button variant="outline" className="mt-[16px]" onClick={showOnMap}>
                <Waypoints /> Show on map
              </Button>
            )}
          </section>
          <section>
            <div className="section-title">
              <Link2 />
              <h3>Links</h3>
              <span className="count">{links.length}</span>
              <span className="spacer" />
              <IconButton
                label="Add link"
                title={showOnMap ? 'Add link (L)' : 'Add link'}
                aria-keyshortcuts={showOnMap ? 'L' : undefined}
                onClick={addLink}
              >
                <Plus />
              </IconButton>
            </div>
            <div className="relations">
              {!links.length && <p className="muted">This feature has no links yet.</p>}
              {links.map((l) => {
                const incoming = l.to === f.id
                const other = p.features.find((n) => n.id === (incoming ? l.from : l.to))!
                return (
                  <button
                    type="button"
                    className="relation"
                    key={l.id}
                    onClick={() => editLink(l)}
                    title={'Edit ' + labelOf(l).toLowerCase() + ' link'}
                  >
                    <Glyph name={other.icon} size={30} />
                    <span className="relation-text">
                      <span className="relation-name">
                        <b>{other.name}</b>
                        <span className="description">
                          {incoming ? (
                            <ArrowDownLeft aria-label="Incoming" />
                          ) : (
                            <ArrowUpRight aria-label="Outgoing" />
                          )}
                          {l.label}
                        </span>
                      </span>
                      {l.note && <span className="relation-note">{l.note}</span>}
                    </span>
                    <ChevronRight />
                  </button>
                )
              })}
            </div>
          </section>
        </div>
      </aside>
    </>
  )
}
