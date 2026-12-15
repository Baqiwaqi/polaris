import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  CircleCheck,
  CodeXml,
  Ellipsis,
  FileText,
  Link2,
  MessageCircleQuestion,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { Glyph } from '#design/Glyph.tsx'
import { adjacent, labelOf, type Project, type Question, type Link, type Feature } from '#design/project.ts'
import { IconButton } from '#shared/controls.tsx'
import { Button } from '#shared/ui/button.tsx'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '#shared/ui/dropdown-menu.tsx'

export function FeatureDetails({
  p,
  f,
  qs,
  technical,
  edit,
  remove,
  editLink,
  addLink,
  showQuestion,
  addQuestion,
  showAll,
  close,
  toggle,
}: {
  p: Project
  f: Feature
  qs: Array<Question>
  technical: boolean
  edit: () => void
  remove: () => void
  editLink: (l: Link) => void
  addLink: () => void
  showQuestion: (q: Question) => void
  addQuestion: () => void
  showAll: () => void
  close: () => void
  toggle: () => void
}) {
  const links = adjacent(p, f.id)
  const questions = qs.filter((q) => q.owner === f.id)
  const open = questions.filter((q) => !q.answer)
  const done = questions.filter((q) => !!q.answer)
  return (
    <>
      <button type="button" className="shade" aria-label="Hide panel" onClick={close} />
      <aside className="inspector">
        <div className="detail-head">
          <h2>{technical ? 'Technical design' : 'Feature details'}</h2>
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
              <DropdownMenuItem onSelect={addQuestion}>
                <Plus />
                Add design question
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
                <h1>{technical ? f.component || f.name : f.name}</h1>
                <span>
                  {technical ? f.name + ' · ' : ''}
                  {f.group}
                </span>
              </div>
              <IconButton label="Edit feature" onClick={edit}>
                <Pencil />
              </IconButton>
            </div>
            {technical ? (
              <dl className="tech-info">
                {!f.component && (
                  <>
                    <dt>Component</dt>
                    <dd>To be decided</dd>
                  </>
                )}
                <dt>Source code</dt>
                <dd>
                  {f.sources?.length ? (
                    <div className="code-paths">
                      {f.sources.map((path) => (
                        <code key={path}>{path}</code>
                      ))}
                    </div>
                  ) : (
                    <Button variant="link" onClick={edit}>
                      + Add source references
                    </Button>
                  )}
                </dd>
                {f.implementation && (
                  <>
                    <dt>Implementation</dt>
                    <dd>{f.implementation}</dd>
                  </>
                )}
                <dt>Data</dt>
                <dd>{f.data || 'To be decided'}</dd>
                <dt>Interface or event</dt>
                <dd>
                  <code>{f.contract || 'To be decided'}</code>
                </dd>
              </dl>
            ) : f.purpose ? (
              <p>{f.purpose}</p>
            ) : (
              <Button variant="link" onClick={edit}>
                + Add description
              </Button>
            )}
          </section>
          <section>
            <div className="section-title">
              <Link2 />
              <h3>Links</h3>
              <span className="count">{links.length}</span>
              <span className="spacer" />
              <IconButton label="Add link" title="Link from this feature (L)" onClick={addLink}>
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
                    title={labelOf(l) + ' · ' + l.note}
                  >
                    <Glyph name={other.icon} size={30} />
                    <b>{technical ? other.component || other.name : other.name}</b>
                    <span className="description">
                      {incoming ? <ArrowDownLeft /> : <ArrowUpRight />}
                      {technical ? labelOf(l) : l.label}
                    </span>
                    <ChevronRight />
                  </button>
                )
              })}
            </div>
          </section>
          <section>
            <div className="section-title">
              <MessageCircleQuestion />
              <h3>Design questions</h3>
              <span className="count">{open.length}</span>
              <span className="spacer" />
              <IconButton label="Add design question" onClick={addQuestion}>
                <Plus />
              </IconButton>
            </div>
            <div className="prompts">
              {open.map((q) => (
                <button type="button" className="prompt" key={q.id} onClick={() => showQuestion(q)}>
                  <span className="prompt-q">?</span>
                  <span>
                    {q.text}
                    <b>
                      Answer <ArrowRight />
                    </b>
                  </span>
                </button>
              ))}
              {!open.length && (
                <p className="muted">
                  <CircleCheck />
                  No open questions for this feature.
                </p>
              )}
              {done.map((q) => (
                <button type="button" className="prompt done" key={q.id} onClick={() => showQuestion(q)}>
                  <CircleCheck />
                  <span>
                    {q.text}
                    <b>
                      View decision <ArrowRight />
                    </b>
                  </span>
                </button>
              ))}
            </div>
            {questions.length > 0 && qs.length > questions.length && (
              <Button variant="link" className="all-questions" onClick={showAll}>
                All design questions <ArrowRight />
              </Button>
            )}
          </section>
          <button type="button" className="switch-detail" onClick={toggle}>
            {technical ? <FileText /> : <CodeXml />}
            {technical ? 'Functional design' : 'Technical design'}
            <ChevronRight />
          </button>
        </div>
      </aside>
    </>
  )
}
