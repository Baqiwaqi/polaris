import { useState } from 'react'
import { batchAdd, parseEntries } from './paste.ts'
import {
  ArrowRight,
  ArrowRightLeft,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  CornerDownRight,
  FileText,
  Link2,
  MousePointer2,
  Plus,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react'
import { Footer, Glyph, IconButton, Modal, symbolTitle } from './ui.tsx'
import {
  adjacent,
  matchesFeature,
  between,
  icons,
  key,
  recordDecision,
  replace,
  titleOf,
  uid,
  type Feature,
  type Link,
  type Project,
  type Question,
} from './model.ts'

type Commit = (p: Project, message: string, selected?: string) => void
type Base = { p: Project; close: () => void; save: Commit }
export type Deletion = { label: string; text: string; confirm: () => void }
export function Confirm({ item, close }: { item: Deletion; close: () => void }) {
  return (
    <Modal title={item.label + ' verwijderen?'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          item.confirm()
        }}
      >
        <p>{item.text}</p>
        <Footer submit="Verwijderen" danger cancel={close} />
      </form>
    </Modal>
  )
}
export function FeatureEditor({
  p,
  feature,
  close,
  save,
  technical,
}: { feature: Feature; technical: boolean } & Base) {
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
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!f.name.trim()) return setError('Vul de naam van de functie in.')
    if (p.features.some((n) => n.id !== f.id && key(n.name) === key(f.name)))
      return setError('Er is al een functie met deze naam.')
    const value = {
      ...f,
      name: f.name.trim(),
      group: f.group.trim() || 'Algemeen',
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
      exists ? 'Functie bijgewerkt' : 'Functie toegevoegd',
      value.id,
    )
  }
  return (
    <Modal title={exists ? 'Functie bewerken' : 'Functie toevoegen'} close={close}>
      <form onSubmit={submit}>
        <div className="identity">
          <button
            type="button"
            className="icon-choice"
            onClick={() => setChooseIcon(!chooseIcon)}
            title="Kies pictogram"
            aria-label="Kies pictogram"
          >
            <Glyph name={f.icon} size={44} />
            <ChevronDown />
          </button>
          <label>
            Naam
            <input
              data-focus={technical ? undefined : true}
              required
              maxLength={70}
              value={f.name}
              placeholder="Bijv. Contracten"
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
          <input
            list="modules"
            maxLength={60}
            value={f.group}
            onChange={input('group')}
            placeholder="Kies een module of typ een nieuwe naam"
          />
          <datalist id="modules">
            {[...new Set(p.features.map((n) => n.group))].map((group) => (
              <option key={group} value={group} />
            ))}
          </datalist>
        </label>
        <label>
          Wat kan de gebruiker doen?
          <textarea
            rows={3}
            value={f.purpose}
            onChange={input('purpose')}
            placeholder="Beschrijf het doel en het gewenste gedrag."
          />
        </label>
        <label>
          Gegevens
          <input value={f.data} onChange={input('data')} placeholder="Bijv. klant, offerte, e-mailadres" />
          <small>Scheid met komma’s. Gedeelde gegevens kunnen een ontwerpvraag opleveren.</small>
        </label>
        <button
          type="button"
          className="disclosure"
          aria-expanded={showTech}
          onClick={() => setShowTech(!showTech)}
        >
          Technisch ontwerp en broncode {showTech ? <ChevronUp /> : <ChevronDown />}
        </button>
        {showTech && (
          <>
            <label>
              Bronverwijzingen
              <textarea
                data-focus={technical ? true : undefined}
                rows={2}
                className="code-input"
                value={references}
                onChange={(e) => setReferences(e.target.value)}
                placeholder={'src/offertes.ts#verwerkAkkoord\ntests/offertes.test.ts'}
              />
              <small>Eén bestand per regel. Zet achter het pad eventueel # en de functienaam.</small>
            </label>
            <label>
              Hoe werkt dit in de code?
              <textarea
                rows={3}
                value={f.implementation || ''}
                onChange={input('implementation')}
                placeholder="Waar begint de verwerking en welke keuzes maakt de code?"
              />
            </label>
            <label>
              Component
              <input
                maxLength={100}
                value={f.component}
                onChange={input('component')}
                placeholder="Bijv. Contractservice"
              />
            </label>
            <label>
              Interface of gebeurtenis
              <textarea
                rows={2}
                value={f.contract}
                onChange={input('contract')}
                placeholder="Bijv. POST /contracten of ContractGetekend"
              />
            </label>
          </>
        )}
        <Footer cancel={close} submit={exists ? 'Toepassen' : 'Functie toevoegen'} />
      </form>
    </Modal>
  )
}

function LinkType({ kind, change }: { kind: Link['kind']; change: (kind: Link['kind']) => void }) {
  return (
    <fieldset>
      <legend>Koppeling</legend>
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
              <i className={value === 'loose' ? 'dash' : ''} />
              {value === 'direct' ? 'Direct' : 'Los'}
              {kind === value && <Check />}
            </b>
            <small>{value === 'direct' ? 'Nodig in dezelfde stap' : 'Kan apart of later'}</small>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
function FeatureSelect({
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
      <select required value={value} onChange={(e) => change(e.target.value)}>
        <option value="" disabled>
          Kies functie
        </option>
        {p.features.map((f) => (
          <option disabled={f.id === exclude} key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
    </label>
  )
}
export function LinkEditor({ p, link, close, save, remove }: Base & { link: Link; remove: () => void }) {
  const [l, set] = useState(link)
  const exists = p.links.some((el) => el.id === l.id)
  const duplicate = between(p, l.from, l.to)
  const invalid = duplicate && duplicate.id !== l.id
  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (invalid || !l.from || !l.to || l.from === l.to) return
    const newLink = { ...l, label: l.label.trim() || 'gebruikt', note: l.note.trim() }
    let questions = p.questions
    if (exists && (l.from !== link.from || l.to !== link.to)) {
      questions = questions.map((q) => (q.link === l.id ? { ...q, link: undefined } : q))
    }
    save(
      { ...p, links: replace(p.links, newLink), questions },
      exists ? 'Koppeling bijgewerkt' : 'Functies gekoppeld',
    )
  }
  return (
    <Modal title={exists ? 'Koppeling bewerken' : 'Functies koppelen'} close={close}>
      <form onSubmit={submit}>
        <div className="pair-fields">
          <FeatureSelect
            p={p}
            label="Van"
            value={l.from}
            change={(from) => set({ ...l, from })}
            exclude={l.to}
          />
          <IconButton label="Richting omdraaien" onClick={() => set({ ...l, from: l.to, to: l.from })}>
            <ArrowRightLeft />
          </IconButton>
          <FeatureSelect
            p={p}
            label="Naar"
            value={l.to}
            change={(to) => set({ ...l, to })}
            exclude={l.from}
          />
        </div>
        {invalid && (
          <p className="error" role="alert">
            Deze functies zijn al gekoppeld. Klik op de lijn om de koppeling te bewerken.
          </p>
        )}
        <label>
          Relatie op de kaart
          <input
            maxLength={48}
            value={l.label}
            onChange={(e) => set({ ...l, label: e.target.value })}
            placeholder="Bijv. levert gegevens"
          />
        </label>
        <LinkType kind={l.kind} change={(kind) => set({ ...l, kind })} />
        <label>
          Hoe werken de functies samen?
          <textarea
            rows={3}
            value={l.note}
            onChange={(e) => set({ ...l, note: e.target.value })}
            placeholder="Wat geeft de ene functie aan de andere door?"
          />
        </label>
        <Footer
          cancel={close}
          submit={exists ? 'Toepassen' : 'Koppelen'}
          extra={
            exists && (
              <IconButton className="red" label="Koppeling verwijderen" onClick={remove}>
                <Trash2 />
              </IconButton>
            )
          }
        />
      </form>
    </Modal>
  )
}

export function QuestionEditor({
  p,
  owner,
  question,
  close,
  save,
}: Base & { owner: string; question?: Question }) {
  const [id, setId] = useState(owner)
  const [linkId, setLink] = useState(question?.link || '')
  const links = adjacent(p, id)
  const link = links.find((l) => l.id === linkId)
  const [text, setText] = useState(question?.text || '')
  const [reason, setReason] = useState(question?.reason || '')
  return (
    <Modal title={question ? 'Ontwerpvraag bewerken' : 'Ontwerpvraag toevoegen'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!id || !text.trim()) return
          const updated = {
            ...question,
            id: question?.id ?? uid(),
            owner: id,
            text: text.trim(),
            reason: reason.trim() || undefined,
            link: link?.id,
            other: link
              ? link.from === id
                ? link.to
                : link.from
              : question?.owner === id && !question.link
                ? question.other
                : undefined,
          }
          save(
            { ...p, questions: replace(p.questions, updated) },
            question ? 'Ontwerpvraag bijgewerkt' : 'Ontwerpvraag toegevoegd',
          )
        }}
      >
        <FeatureSelect
          p={p}
          label="Functie"
          value={id}
          change={(value) => {
            setId(value)
            setLink('')
          }}
        />
        {links.length > 0 && (
          <label>
            Bij welke koppeling?
            <select value={linkId} onChange={(e) => setLink(e.target.value)}>
              <option value="">Alleen deze functie</option>
              {links.map((l) => (
                <option key={l.id} value={l.id}>
                  {titleOf(p, l.from)} → {titleOf(p, l.to)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          Ontwerpvraag
          <textarea
            data-focus
            required
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Waarover moeten we nog een besluit nemen?"
          />
        </label>
        <label>
          Toelichting (optioneel)
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Wat viel je op in de code? Welke aanname wil je toetsen?"
          />
        </label>
        <Footer cancel={close} submit={question ? 'Toepassen' : 'Vraag toevoegen'} />
      </form>
    </Modal>
  )
}

export function DecisionEditor({
  p,
  q,
  close,
  save,
  edit,
  remove,
}: Base & { q: Question; edit: () => void; remove: () => void }) {
  const [answer, setAnswer] = useState(q.answer || '')
  const [action, setAction] = useState<'keep' | 'direct' | 'loose' | 'connect'>('keep')
  const [added, setAdded] = useState<Link>({
    id: uid(),
    from: q.owner,
    to: q.other || '',
    kind: 'loose',
    label: 'deelt gegevens',
    note: '',
  })
  const [error, setError] = useState('')
  const current = p.links.find((l) => l.id === q.link)
  const canConnect =
    !current &&
    p.features.some((n) => n.id !== q.owner && (!q.other || q.other === n.id) && !between(p, q.owner, n.id))
  const opposite = current?.kind === 'direct' ? 'loose' : 'direct'
  const f = p.features.find((n) => n.id === q.owner)!
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!answer.trim()) return setError('Schrijf op wat je hebt besloten.')
    if (action === 'connect' && (!added.to || between(p, added.from, added.to)))
      return setError('Kies een functie die nog niet gekoppeld is.')
    save(
      recordDecision(p, q, answer, action, { ...added, label: added.label.trim() || 'deelt gegevens' }),
      action === 'keep' ? 'Besluit vastgelegd' : 'Besluit en koppeling bijgewerkt',
    )
  }
  return (
    <Modal title={q.answer ? 'Ontwerpbesluit' : 'Ontwerpvraag'} close={close}>
      <form onSubmit={onSubmit}>
        <div className="context">
          <Glyph name={f.icon} size={26} />
          {f.name}
          {q.other && (
            <>
              {' '}
              <Link2 /> {titleOf(p, q.other)}
            </>
          )}
          {!/^(alone|direct|data):/.test(q.id) && !q.answer && (
            <>
              <span className="spacer" />
              <IconButton label="Vraag bewerken" onClick={edit}>
                <Pencil />
              </IconButton>
            </>
          )}
        </div>
        <h3 className="question-title">{q.text}</h3>
        {q.reason && <p className="reason">{q.reason}</p>}
        <label>
          Besluit
          <textarea
            data-focus
            required
            rows={4}
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value)
              setError('')
            }}
            placeholder="Leg vast wat je besluit en waarom."
          />
        </label>
        {current && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={action !== 'keep'}
              onChange={(e) => setAction(e.target.checked ? opposite : 'keep')}
            />
            Maak de koppeling{' '}
            {opposite === 'loose' ? 'los (verwerking mag later)' : 'direct (in dezelfde stap)'}
          </label>
        )}
        {canConnect && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={action === 'connect'}
              onChange={(e) => setAction(e.target.checked ? 'connect' : 'keep')}
            />
            Voeg ook een koppeling toe
          </label>
        )}
        {action === 'connect' && (
          <>
            {!q.other && (
              <FeatureSelect
                p={p}
                label="Naar"
                value={added.to}
                change={(to) => setAdded({ ...added, to })}
                exclude={q.owner}
              />
            )}
            <label>
              Relatie op de kaart
              <input
                maxLength={48}
                value={added.label}
                onChange={(e) => setAdded({ ...added, label: e.target.value })}
              />
            </label>
            <LinkType kind={added.kind} change={(kind) => setAdded({ ...added, kind })} />
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <Footer
          cancel={close}
          submit="Besluit vastleggen"
          extra={
            <>
              {q.answer && (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    const values = p.questions.filter((item) => item.id !== q.id)
                    const isRule = /^(alone|direct|data):/.test(q.id)
                    save(
                      { ...p, questions: isRule ? values : [...values, { ...q, answer: undefined }] },
                      'Besluit ingetrokken',
                    )
                  }}
                >
                  Intrekken
                </button>
              )}
              {!/^(alone|direct|data):/.test(q.id) && !q.answer && (
                <IconButton className="red" label="Vraag verwijderen" onClick={remove}>
                  <Trash2 />
                </IconButton>
              )}
            </>
          }
        />
      </form>
    </Modal>
  )
}

export function ProjectEditor({
  p,
  rename,
  close,
  save,
}: {
  p: Project
  rename: boolean
  close: () => void
  save: (name: string) => void
}) {
  const [value, setValue] = useState(rename ? p.name : '')
  return (
    <Modal title={rename ? 'Projectnaam wijzigen' : 'Nieuw project'} close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (value.trim()) save(value.trim())
        }}
      >
        <label>
          Projectnaam
          <input
            data-focus
            required
            value={value}
            maxLength={80}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Naam van je applicatie"
          />
        </label>
        <Footer cancel={close} submit={rename ? 'Toepassen' : 'Project maken'} />
      </form>
    </Modal>
  )
}
export function SearchBox({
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
    <Modal title="Functie zoeken" close={close}>
      <div className="input-icon">
        <Search />
        <input
          data-focus
          aria-label="Zoek functie"
          value={value}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length) select(results[0].id)
          }}
          placeholder="Zoek op naam, module of bronbestand…"
        />
      </div>
      <div className="results">
        {results.map((f) => (
          <button key={f.id} onClick={() => select(f.id)}>
            <Glyph name={f.icon} size={32} />
            <b>{f.name}</b>
            <span>{f.group}</span>
            <CornerDownRight />
          </button>
        ))}
        {!results.length && <p>Geen functies gevonden.</p>}
      </div>
    </Modal>
  )
}
export function Help({ close }: { close: () => void }) {
  return (
    <Modal title="Werken met de functiekaart" close={close}>
      <div className="guide">
        <p>
          <MousePointer2 />
          Klik op een functie voor details. Sleep een functie om te ordenen of sleep op de achtergrond om de
          kaart te verschuiven.
        </p>
        <p>
          <Link2 />
          Kies het kettingpictogram en klik op twee functies om ze te koppelen. Klik op een lijn om die te
          bewerken.
        </p>
        <p>
          <ArrowRight />
          Een doorgetrokken lijn is direct. Een stippellijn is een losse koppeling waarbij de verwerking later
          mag plaatsvinden.
        </p>
        <p>
          <CircleHelp />
          De gele vraagtekens openen ontwerpvragen. Voeg een eigen vraag toe bij een functie of koppeling. Bij
          Ontwerpvragen kun je ook controlevragen aanzetten.
        </p>
        <p>
          <FileText />
          Kies Technisch en beschrijf met het potlood wat er in de code gebeurt. Noteer de bestanden en
          functienamen die je hebt nagelezen.
        </p>
        <p>
          <Plus />
          Gebruik Opslaan (Ctrl S of ⌘ S) om je kaart naar JSON te schrijven. Met Openen lees je een bestaand
          bestand in. Kies Opnieuw inlezen als het JSON-bestand is bijgewerkt.
        </p>
        <p>
          <Search />
          Zoom met het scrollwiel en druk op 0 om alle functies te zien. Zoek met Ctrl K of ⌘ K. Herstel een
          wijziging met Ctrl Z of ⌘ Z.
        </p>
      </div>
      <div className="form-end">
        <span className="spacer" />
        <button className="btn primary" onClick={close}>
          Begrepen
        </button>
      </div>
    </Modal>
  )
}

export function BatchEditor({ p, close, save }: Base) {
  const [text, setText] = useState('')
  const { entries, skipped, problems } = parseEntries(text, p.features)
  const count = entries.length
  return (
    <Modal title="Functies plakken" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!count || problems.length) return
          save(batchAdd(p, entries), count === 1 ? '1 functie toegevoegd' : count + ' functies toegevoegd')
        }}
      >
        <p>
          Plak één functienaam per regel. Je kunt ook een module, beschrijving en gegevens meegeven. Gebruik
          verticale strepen of plak kolommen uit een spreadsheet.
        </p>
        <label>
          Functies
          <textarea
            data-focus
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={
              'Contracten | Verkoop | Bewaar afspraken | klant, contract\nVerlengingen | Verkoop | Verleng een contract | contract'
            }
          />
        </label>
        {problems.length > 0 ? (
          <p className="error" role="alert">
            {problems[0]}
          </p>
        ) : (
          <div className="batch-result">
            {count === 1 ? '1 nieuwe functie' : count + ' nieuwe functies'}
            {skipped > 0 && ' · ' + skipped + ' al aanwezig of dubbel'}
          </div>
        )}
        <div className="form-end">
          <span className="spacer" />
          <button className="btn quiet" type="button" onClick={close}>
            Annuleren
          </button>
          <button className="btn primary" disabled={!count || !!problems.length}>
            Toevoegen
          </button>
        </div>
      </form>
    </Modal>
  )
}
