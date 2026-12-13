import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Check,
  Save,
  RotateCw,
  FolderOpen,
  ClipboardList,
  ChevronDown,
  CircleAlert,
  Download,
  FileJson,
  FileText,
  FolderClosed,
  List,
  MessageCircleQuestion,
  Pencil,
  Plus,
  FileX,
  Waypoints,
  X,
} from 'lucide-react'
import { useDocuments, hasChanges } from './documents.ts'
import {
  adjacent,
  between,
  blank,
  freePosition,
  questionsFor,
  removeFeature,
  removeLink,
  titleOf,
  uid,
  type Project,
  type Feature,
  type Link,
  type Point,
  type Question,
} from './model.ts'
import { Mark, IconButton, Modal, Footer } from './ui.tsx'
import Canvas, { type Layer } from './Map.tsx'
import {
  BatchEditor,
  Confirm,
  DecisionEditor,
  FeatureEditor,
  Help,
  LinkEditor,
  ProjectEditor,
  QuestionEditor,
  SearchBox,
  type Deletion,
} from './forms.tsx'
import { Detail, ListView, QuestionsView } from './views.tsx'

type View = 'map' | 'list' | 'questions'
type Dialog =
  | { kind: 'feature'; value: Feature }
  | { kind: 'link'; value: Link }
  | { kind: 'decision'; value: Question }
  | { kind: 'ask'; owner: string; question?: Question }
  | { kind: 'confirm'; item: Deletion }
  | { kind: 'discard'; action: 'reload' | 'close' }
  | { kind: 'search' | 'new' | 'rename' | 'help' | 'batch' }
const tablet = () => matchMedia('(max-width: 1030px)').matches
function App() {
  const timer = useRef<number>(undefined)
  const [notice, setNotice] = useState('')
  function announce(message: string) {
    window.clearTimeout(timer.current)
    setNotice(message)
    timer.current = window.setTimeout(() => setNotice(''), 3200)
  }
  const files = useDocuments(onLoad, announce)
  const { active, dirty, update } = files
  const p = active.project
  const [before, setBefore] = useState<Project[]>([])
  const [after, setAfter] = useState<Project[]>([])
  const [view, setView] = useState<View>('map')
  const [layer, setLayer] = useState<Layer>('function')
  const [details, setDetails] = useState(!tablet())
  const [selected, storeSelection] = useState(
    () => p.features.find((f) => f.id === 'quote')?.id || p.features[0]?.id || '',
  )
  function setSelected(id: string) {
    storeSelection(id)
    setDetails(!!id)
  }
  const [dialog, setDialog] = useState<Dialog>()
  const [menu, setMenu] = useState<'projects' | 'export' | null>(null)
  const [focus, setFocus] = useState<{ id: string; stamp: number } | null>(null)
  const center = useRef<Point>({ x: 0, y: 0 })
  const questions = useMemo(() => questionsFor(p), [p])
  const open = questions.filter((q) => !q.answer)
  const f = p.features.find((n) => n.id === selected)
  const close = () => setDialog(undefined)
  function changeView(next: View) {
    setView(next)
    setMenu(null)
    if (tablet()) setDetails(false)
  }
  function show(id: string) {
    close()
    setView('map')
    setSelected(id)
    setFocus({ id, stamp: Date.now() })
  }
  function onLoad(next: Project) {
    setBefore([])
    setAfter([])
    close()
    setLayer('function')
    setMenu(null)
    setView('map')
    storeSelection(next.features.find((n) => n.id === 'quote')?.id || next.features[0]?.id || '')
    setDetails(!tablet())
    setFocus(null)
    center.current = { x: 0, y: 0 }
  }
  const commit = (next: Project, message: string, id?: string) => {
    setBefore([...before.slice(-59), p])
    setAfter([])
    update(next)
    close()
    if (id && !p.features.some((n) => n.id === id)) show(id)
    if (message) announce(message)
  }
  function undo() {
    if (!before.length) return
    setAfter([p, ...after])
    update(before.at(-1)!)
    setBefore(before.slice(0, -1))
    announce('Wijziging ongedaan gemaakt')
  }
  function redo() {
    if (!after.length) return
    setBefore([...before, p])
    update(after[0])
    setAfter(after.slice(1))
    announce('Wijziging opnieuw toegepast')
  }
  const add = () =>
    setDialog({
      kind: 'feature',
      value: {
        id: uid(),
        name: '',
        group: '',
        purpose: '',
        icon: 'folder',
        component: '',
        data: '',
        contract: '',
        ...freePosition(p.features, center.current),
      },
    })
  const batch = () => {
    setMenu(null)
    setDialog({ kind: 'batch' })
  }
  const connect = (from: string, to = '') =>
    setDialog({ kind: 'link', value: { id: uid(), from, to, kind: 'direct', label: '', note: '' } })
  const editLink = (l: Link) => setDialog({ kind: 'link', value: l })
  const decide = (q: Question) => setDialog({ kind: 'decision', value: q })
  const ask = (owner = '') =>
    p.features.length ? setDialog({ kind: 'ask', owner }) : announce('Voeg eerst een functie toe.')
  const newLink = () => {
    if (!f) return
    if (p.features.length < 2) return announce('Voeg eerst een tweede functie toe.')
    if (!p.features.some((n) => f.id !== n.id && !between(p, n.id, f.id)))
      return announce('Deze functie is al met alle andere functies gekoppeld.')
    connect(f.id)
  }
  function fileAction(action: 'reload' | 'close', confirmed = false) {
    setMenu(null)
    if (dirty && !confirmed) {
      setDialog({ kind: 'discard', action })
      return
    }
    close()
    if (action === 'close') files.close()
    else void files.reload()
  }
  function saveFile(as = false) {
    setMenu(null)
    void files.save(as)
  }
  function openFile() {
    setMenu(null)
    void files.open()
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && ['o', 's'].includes(e.key.toLowerCase())) {
        e.preventDefault()
        if (!dialog && !files.busy) {
          if (e.key.toLowerCase() === 's') saveFile(e.shiftKey)
          else openFile()
        }
        return
      }
      if (dialog || files.busy || e.defaultPrevented) return
      if (e.key === 'Escape') {
        setMenu(null)
        if (!menu) setSelected('')
      }
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenu(null)
        setDialog({ kind: 'search' })
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        e.shiftKey ? redo() : undo()
      }
    }
    const media = matchMedia('(max-width: 1030px)')
    const resize = () => setDetails(!media.matches)
    media.addEventListener('change', resize)
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest('.header-menu')) setMenu(null)
    }
    window.addEventListener('keydown', keys)
    window.addEventListener('pointerdown', dismiss)
    return () => {
      media.removeEventListener('change', resize)
      window.removeEventListener('keydown', keys)
      window.removeEventListener('pointerdown', dismiss)
    }
  })
  const base = { p, close, save: commit }
  const del = (label: string, text: string, confirm: () => void) =>
    setDialog({ kind: 'confirm', item: { label, text, confirm } })
  const openProject = (rename = false) => {
    setMenu(null)
    setDialog({ kind: rename ? 'rename' : 'new' })
  }
  return (
    <div className="app" inert={files.busy} aria-busy={files.busy}>
      <header className="topbar">
        <div className="brand-group">
          <div className="brand">
            <Mark />
            <span>Functiekaart</span>
          </div>
          <i />
          <div className="header-menu">
            <button
              className="project-btn"
              aria-expanded={menu === 'projects'}
              onClick={() => setMenu(menu === 'projects' ? null : 'projects')}
            >
              <span className="document-label">
                <strong>{p.name}</strong>
                <small className={dirty ? 'unsaved' : ''}>
                  {dirty ? '• ' : ''}
                  {active.disk?.handle.name || active.label}
                  {dirty ? ' · gewijzigd' : ''}
                </small>
              </span>
              <ChevronDown />
            </button>
            {menu === 'projects' && (
              <div className="popup projects">
                <button onClick={() => openProject()}>
                  <Plus />
                  Nieuw project
                </button>
                <button onClick={openFile}>
                  <FolderOpen />
                  JSON openen
                </button>
                <button onClick={() => saveFile(true)}>
                  <Save />
                  Opslaan als…
                </button>
                {active.disk && (
                  <button onClick={() => fileAction('reload')}>
                    <RotateCw />
                    Opnieuw inlezen
                  </button>
                )}
                <hr />
                <button onClick={() => openProject(true)}>
                  <Pencil />
                  Projectnaam wijzigen
                </button>
                <button onClick={batch}>
                  <ClipboardList />
                  Functies plakken
                </button>
                {files.docs.length > 1 && (
                  <button onClick={() => fileAction('close')}>
                    <FileX />
                    Project sluiten
                  </button>
                )}
                <hr />
                <h4>Geopend in deze sessie</h4>
                {files.docs.map((item) => (
                  <button
                    key={item.key}
                    onClick={() => {
                      setMenu(null)
                      if (active.key !== item.key) files.activate(item)
                    }}
                  >
                    <FolderClosed />
                    <span className="document-label">
                      <strong>{item.project.name}</strong>
                      <small>
                        {hasChanges(item) ? '• ' : ''}
                        {item.disk?.handle.name || item.label}
                      </small>
                    </span>
                    {active.key === item.key && <Check className="end" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <nav aria-label="Weergave">
          <button className={view === 'map' ? 'active' : ''} onClick={() => changeView('map')}>
            <Waypoints />
            Mindmap
          </button>
          <button className={view === 'list' ? 'active' : ''} onClick={() => changeView('list')}>
            <List />
            Lijst
          </button>
          <button className={view === 'questions' ? 'active' : ''} onClick={() => changeView('questions')}>
            <MessageCircleQuestion />
            Ontwerpvragen {open.length > 0 && <span className="nav-count">{open.length}</span>}
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="btn file-action"
            aria-label="JSON openen"
            title="JSON openen (Ctrl O)"
            onClick={openFile}
          >
            <FolderOpen />
            <span>Openen</span>
          </button>
          <button
            className={'btn file-action' + (dirty ? ' changed' : '')}
            aria-label="Opslaan"
            title="Opslaan als JSON (Ctrl S)"
            onClick={() => saveFile()}
          >
            <Save />
            <span>Opslaan</span>
          </button>
          <div className="header-menu">
            <button
              className="btn export-button"
              title="Exporteren"
              aria-label="Exporteren"
              aria-expanded={menu === 'export'}
              onClick={() => setMenu(menu === 'export' ? null : 'export')}
            >
              <Download />
            </button>
            {menu === 'export' && (
              <div className="popup exports">
                <h4>Huidig project exporteren</h4>
                <button
                  onClick={() => {
                    files.download(p, 'md')
                    setMenu(null)
                  }}
                >
                  <FileText />
                  <span>
                    Ontwerp als Markdown<small>Functies, besluiten en technische opzet</small>
                  </span>
                </button>
                <button
                  onClick={() => {
                    files.download(p, 'json')
                    setMenu(null)
                  }}
                >
                  <FileJson />
                  <span>
                    Project als JSON<small>Losse kopie downloaden</small>
                  </span>
                </button>
              </div>
            )}
          </div>
          <button className="btn primary add-feature" onClick={add} aria-label="Functie toevoegen">
            <Plus />
            <span>Functie</span>
          </button>
        </div>
      </header>
      <input
        ref={files.input}
        hidden
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void files.openCopy(file)
          e.target.value = ''
        }}
      />
      {files.issue && (
        <div className="storage-warning" role="alert">
          <CircleAlert />
          <span>{files.issue}</span>
          {active.disk && <button onClick={() => fileAction('reload')}>Opnieuw inlezen</button>}
          <button onClick={() => saveFile(true)}>Opslaan als…</button>
          <IconButton label="Melding verbergen" onClick={files.dismiss}>
            <X />
          </IconButton>
        </div>
      )}
      <main>
        {view === 'map' ? (
          <Canvas
            key={active.key}
            p={p}
            selected={selected}
            select={setSelected}
            technical={layer === 'tech'}
            setLayer={setLayer}
            open={open}
            question={decide}
            add={add}
            search={() => setDialog({ kind: 'search' })}
            editLink={editLink}
            connect={connect}
            move={(id, pt) =>
              commit({ ...p, features: p.features.map((n) => (n.id === id ? { ...n, ...pt } : n)) }, '')
            }
            undo={before.length ? undo : undefined}
            redo={after.length ? redo : undefined}
            help={() => setDialog({ kind: 'help' })}
            focus={focus}
            onCenter={(pt) => {
              center.current = pt
            }}
          />
        ) : view === 'list' ? (
          <ListView p={p} qs={questions} selected={selected} select={setSelected} />
        ) : (
          <QuestionsView
            p={p}
            qs={questions}
            toggleSuggestions={() =>
              commit(
                { ...p, suggestions: p.suggestions === false },
                p.suggestions === false ? 'Controlevragen aan' : 'Controlevragen uit',
              )
            }
            question={decide}
            add={() => ask()}
            show={show}
          />
        )}
        {f && details && view !== 'questions' && (
          <Detail
            key={active.key + f.id + layer}
            p={p}
            f={f}
            qs={questions}
            technical={layer === 'tech'}
            edit={() => setDialog({ kind: 'feature', value: f })}
            remove={() =>
              del(
                f.name,
                'Ook de bijbehorende koppelingen (' +
                  adjacent(p, f.id).length +
                  '), vragen en besluiten worden verwijderd.',
                () => {
                  commit(removeFeature(p, f.id), 'Functie verwijderd')
                  setSelected('')
                },
              )
            }
            editLink={editLink}
            addLink={newLink}
            showQuestion={decide}
            addQuestion={() => ask(f.id)}
            close={() => (tablet() ? setDetails(false) : setSelected(''))}
            toggle={() => {
              setLayer(layer === 'tech' ? 'function' : 'tech')
            }}
            showAll={() => changeView('questions')}
          />
        )}
      </main>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <IconButton label="Melding sluiten" onClick={() => setNotice('')}>
            <X />
          </IconButton>
        </div>
      )}
      {dialog?.kind === 'feature' && (
        <FeatureEditor {...base} feature={dialog.value} technical={layer === 'tech'} />
      )}
      {dialog?.kind === 'batch' && (
        <BatchEditor
          {...base}
          save={(next, msg) => {
            commit(next, msg)
            show('')
            setLayer('function')
          }}
        />
      )}
      {dialog?.kind === 'link' && (
        <LinkEditor
          {...base}
          link={dialog.value}
          remove={() =>
            del(
              'Koppeling',
              titleOf(p, dialog.value.from) +
                ' en ' +
                titleOf(p, dialog.value.to) +
                ' blijven als functies op de kaart staan.',
              () => commit(removeLink(p, dialog.value.id), 'Koppeling verwijderd'),
            )
          }
        />
      )}
      {dialog?.kind === 'ask' && <QuestionEditor {...base} owner={dialog.owner} question={dialog.question} />}
      {dialog?.kind === 'decision' && (
        <DecisionEditor
          {...base}
          q={dialog.value}
          edit={() => setDialog({ kind: 'ask', owner: dialog.value.owner, question: dialog.value })}
          remove={() =>
            del('Vraag', 'De ontwerpvraag verdwijnt uit de lijst.', () =>
              commit(
                { ...p, questions: p.questions.filter((q) => q.id !== dialog.value.id) },
                'Vraag verwijderd',
              ),
            )
          }
        />
      )}
      {dialog?.kind === 'search' && <SearchBox p={p} close={close} select={show} />}
      {dialog?.kind === 'help' && <Help close={close} />}
      {dialog?.kind === 'discard' && (
        <Modal title="Niet-opgeslagen wijzigingen" close={close}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              fileAction(dialog.action, true)
            }}
          >
            <p>
              Je wijzigingen in {p.name} gaan verloren als je doorgaat. Kies Annuleren om eerst een kopie op
              te slaan.
            </p>
            <Footer
              submit={dialog.action === 'reload' ? 'Opnieuw inlezen' : 'Project sluiten'}
              danger
              cancel={close}
            />
          </form>
        </Modal>
      )}
      {dialog?.kind === 'confirm' && <Confirm item={dialog.item} close={close} />}
      {(dialog?.kind === 'new' || dialog?.kind === 'rename') && (
        <ProjectEditor
          p={p}
          rename={dialog.kind === 'rename'}
          close={close}
          save={(name) =>
            dialog.kind === 'rename'
              ? commit({ ...p, name }, 'Projectnaam gewijzigd')
              : files.add(blank(name))
          }
        />
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
