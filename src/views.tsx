import { useState } from 'react'
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CodeXml,
  Ellipsis,
  FileText,
  Link2,
  ListFilter,
  MessageCircleQuestion,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  adjacent,
  matchesFeature,
  labelOf,
  type Project,
  type Question,
  type Link,
  type Feature,
} from './model.ts'
import { Glyph, IconButton } from './ui.tsx'

export function Detail({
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
  qs: Question[]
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
  const [menu, setMenu] = useState(false)
  const links = adjacent(p, f.id)
  const questions = qs.filter((q) => q.owner === f.id)
  const open = questions.filter((q) => !q.answer)
  const done = questions.filter((q) => !!q.answer)
  return (
    <>
      <button className="shade" aria-label="Paneel verbergen" onClick={close} />
      <aside className="inspector" onClick={() => setMenu(false)}>
        <div className="detail-head">
          <h2>{technical ? 'Technisch ontwerp' : 'Functiedetails'}</h2>
          <span className="spacer" />
          <IconButton
            label="Meer opties"
            onClick={(e) => {
              e.stopPropagation()
              setMenu(!menu)
            }}
          >
            <Ellipsis />
          </IconButton>
          <IconButton label="Paneel sluiten" onClick={close}>
            <X />
          </IconButton>
          {menu && (
            <div className="popup detail-popup">
              <button onClick={edit}>
                <Pencil />
                Functie bewerken
              </button>
              <button onClick={addQuestion}>
                <Plus />
                Ontwerpvraag toevoegen
              </button>
              <button className="red" onClick={remove}>
                <Trash2 />
                Functie verwijderen
              </button>
            </div>
          )}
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
              <IconButton label="Functie bewerken" onClick={edit}>
                <Pencil />
              </IconButton>
            </div>
            {technical ? (
              <dl className="tech-info">
                {!f.component && (
                  <>
                    <dt>Component</dt>
                    <dd>Nog te bepalen</dd>
                  </>
                )}
                <dt>Broncode</dt>
                <dd>
                  {f.sources?.length ? (
                    <div className="code-paths">
                      {f.sources.map((path) => (
                        <code key={path}>{path}</code>
                      ))}
                    </div>
                  ) : (
                    <button className="text-button" onClick={edit}>
                      + Bronverwijzingen toevoegen
                    </button>
                  )}
                </dd>
                {f.implementation && (
                  <>
                    <dt>Werking</dt>
                    <dd>{f.implementation}</dd>
                  </>
                )}
                <dt>Gegevens</dt>
                <dd>{f.data || 'Nog te bepalen'}</dd>
                <dt>Interface of gebeurtenis</dt>
                <dd>
                  <code>{f.contract || 'Nog te bepalen'}</code>
                </dd>
              </dl>
            ) : f.purpose ? (
              <p>{f.purpose}</p>
            ) : (
              <button className="text-button" onClick={edit}>
                + Beschrijving toevoegen
              </button>
            )}
          </section>
          <section>
            <div className="section-title">
              <Link2 />
              <h3>Koppelingen</h3>
              <span className="count">{links.length}</span>
              <span className="spacer" />
              <IconButton label="Koppeling toevoegen" onClick={addLink}>
                <Plus />
              </IconButton>
            </div>
            <div className="relations">
              {!links.length && <p className="muted">Deze functie staat nog op zichzelf.</p>}
              {links.map((l) => {
                const incoming = l.to === f.id
                const other = p.features.find((n) => n.id === (incoming ? l.from : l.to))!
                return (
                  <button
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
              <h3>Ontwerpvragen</h3>
              <span className="count">{open.length}</span>
              <span className="spacer" />
              <IconButton label="Ontwerpvraag toevoegen" onClick={addQuestion}>
                <Plus />
              </IconButton>
            </div>
            <div className="prompts">
              {open.map((q) => (
                <button className="prompt" key={q.id} onClick={() => showQuestion(q)}>
                  <span className="prompt-q">?</span>
                  <span>
                    {q.text}
                    <b>
                      Beantwoorden <ArrowRight />
                    </b>
                  </span>
                </button>
              ))}
              {!open.length && (
                <p className="muted">
                  <CircleCheck />
                  Geen open vragen voor deze functie.
                </p>
              )}
              {done.map((q) => (
                <button className="prompt done" key={q.id} onClick={() => showQuestion(q)}>
                  <CircleCheck />
                  <span>
                    {q.text}
                    <b>
                      Besluit bekijken <ArrowRight />
                    </b>
                  </span>
                </button>
              ))}
            </div>
            {questions.length > 0 && qs.length > questions.length && (
              <button className="all-questions" onClick={showAll}>
                Alle ontwerpvragen <ArrowRight />
              </button>
            )}
          </section>
          <button className="switch-detail" onClick={toggle}>
            {technical ? <FileText /> : <CodeXml />}
            {technical ? 'Functioneel ontwerp' : 'Technisch ontwerp'}
            <ChevronRight />
          </button>
        </div>
      </aside>
    </>
  )
}

export function ListView({
  p,
  qs,
  select,
  selected,
}: {
  p: Project
  qs: Question[]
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
          <h1>Functies</h1>
          <span className="count">{list.length}</span>
        </div>
        <div className="list-tools">
          <div className="input-icon">
            <Search />
            <input
              aria-label="Zoeken in functies"
              placeholder="Zoek een functie…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <div className="select-icon">
            <ListFilter />
            <select aria-label="Filter op module" value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">Alle modules</option>
              {groups.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="table-box">
          <div className="table-row thead">
            <span>Functie</span>
            <span>Module</span>
            <span>Koppelingen</span>
            <span>Open vragen</span>
          </div>
          {list.map((f) => (
            <button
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
              {p.features.length ? 'Geen functies gevonden.' : 'Voeg je eerste functie toe om te beginnen.'}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}

export function QuestionsView({
  p,
  qs,
  question,
  add,
  show,
  toggleSuggestions,
}: {
  toggleSuggestions: () => void
  p: Project
  qs: Question[]
  question: (q: Question) => void
  add: () => void
  show: (id: string) => void
}) {
  const [done, setDone] = useState(false)
  const list = qs.filter((q) => !!q.answer === done)
  return (
    <section className="page questions-page">
      <div className="page-inner">
        <div className="page-heading">
          <h1>Ontwerpvragen</h1>
          <span className="spacer" />
          <button className="btn" onClick={add}>
            <Plus />
            Vraag toevoegen
          </button>
        </div>
        <div className="question-tabs">
          <button className={!done ? 'active' : ''} onClick={() => setDone(false)}>
            Open <span className="count">{qs.filter((q) => !q.answer).length}</span>
          </button>
          <button className={done ? 'active' : ''} onClick={() => setDone(true)}>
            Besluiten <span className="count">{qs.filter((q) => q.answer).length}</span>
          </button>
        </div>
        <label className="check-label suggestion-toggle">
          <input type="checkbox" checked={p.suggestions !== false} onChange={toggleSuggestions} />
          Toon ook controlevragen over koppelingen en gedeelde gegevens
        </label>
        <div className="question-list">
          {list.map((q) => {
            const f = p.features.find((n) => n.id === q.owner)!
            return (
              <article key={q.id}>
                <button className="question-owner" title="Toon op de kaart" onClick={() => show(f.id)}>
                  <Glyph name={f.icon} size={27} />
                  {f.name}
                  <ArrowUpRight />
                </button>
                {!p.questions.some((item) => item.id === q.id) && (
                  <small className="suggestion-label">Controlevraag</small>
                )}
                <button className="full-question" onClick={() => question(q)}>
                  <h3>{q.text}</h3>
                  {(q.reason || q.answer) && <p>{q.answer || q.reason}</p>}
                  <b>
                    {done ? (
                      <>
                        <Check />
                        Besluit bewerken
                      </>
                    ) : (
                      <>
                        Beantwoorden <ArrowRight />
                      </>
                    )}
                  </b>
                </button>
              </article>
            )
          })}
          {!list.length && (
            <div className="empty-list">
              <CircleCheck />
              <h2>{done ? 'Nog geen besluiten' : 'Geen open ontwerpvragen'}</h2>
              <button className="text-button" onClick={() => show('')}>
                <ArrowLeft />
                Terug naar de kaart
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
