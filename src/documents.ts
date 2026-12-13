import { useEffect, useRef, useState } from 'react'
import { crm } from './crm.ts'
import codeExample from '../ontwerpen/functiekaart.json' with { type: 'json' }
import {
  filename,
  FileConflict,
  parseProject,
  readProject,
  serializeProject,
  writeProject,
  type DiskFile,
} from './files.ts'
import { markdown, validateProject, type Project } from './model.ts'

const jsonTypes = [{ description: 'Functiekaart', accept: { 'application/json': ['.json'] } }]
type PickerOptions = { types: typeof jsonTypes; suggestedName?: string }
// Some embedded previews expose the picker methods but block all calls.
const picker = (window.self === window.top ? window : {}) as Window & {
  showOpenFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle[]>
  showSaveFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle>
}

export type DocumentState = {
  key: number
  project: Project
  saved?: Project
  disk?: DiskFile
  label: string
}

function initialDocuments() {
  const example = crm()
  const docs: DocumentState[] = [{ key: 0, project: example, saved: example, label: 'Voorbeeld' }]
  const walkthrough = validateProject(structuredClone(codeExample))
  docs.push({ key: 1, project: walkthrough, saved: walkthrough, label: 'Voorbeeld met broncode' })
  // Read only. Old designs remain available to migrate with Save As.
  try {
    const old = JSON.parse(localStorage.getItem('functiekaart.workspace.1') ?? 'null')
    if (Array.isArray(old?.projects)) {
      for (const entry of old.projects) {
        try {
          const project = validateProject(entry)
          docs.push({ key: docs.length, project, saved: project, label: 'Vorige versie' })
        } catch {
          /* A broken legacy entry should not hide the rest. */
        }
      }
      const last = docs.find((d) => d.key > 1 && d.project.id === old.active)
      if (last) return [last, ...docs.filter((d) => d !== last)]
    }
  } catch {
    /* The app also works with browser storage disabled. */
  }
  return docs
}

function download(p: Project, format: 'md' | 'json') {
  const json = format === 'json'
  const blob = new Blob([json ? serializeProject(p) : markdown(p)], {
    type: json ? 'application/json' : 'text/markdown;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename(p) + '.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export const hasChanges = (doc: DocumentState) =>
  doc.saved !== doc.project && JSON.stringify(doc.saved) !== JSON.stringify(doc.project)

export function useDocuments(onLoad: (p: Project) => void, announce: (message: string) => void) {
  const [docs, setDocs] = useState(initialDocuments)
  const next = useRef(docs.length)
  const [key, setKey] = useState(docs[0].key)
  const active = docs.find((d) => d.key === key)!
  const dirty = hasChanges(active)
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const unsaved = docs.some(hasChanges)
  useEffect(() => {
    if (!unsaved) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
  useEffect(() => {
    document.title = (dirty ? '• ' : '') + active.project.name + ' · Functiekaart'
  }, [active.project.name, dirty])

  useEffect(() => {
    const file = active.disk
    if (!file) return
    let disposed = false
    async function check() {
      if (!file || running.current) return
      try {
        const text = await (await file.handle.getFile()).text()
        if (!disposed && !running.current && text !== file.text) setIssue(new FileConflict().message)
      } catch {
        if (!disposed && !running.current)
          setIssue('Dit bestand is niet meer bereikbaar. Open het opnieuw of bewaar een kopie.')
      }
    }
    void check()
    window.addEventListener('focus', check)
    return () => {
      disposed = true
      window.removeEventListener('focus', check)
    }
  }, [active.disk])

  function activate(document: DocumentState) {
    setIssue('')
    setKey(document.key)
    onLoad(document.project)
  }
  function add(project: Project, disk?: DiskFile, copyLabel?: string) {
    const doc = {
      key: next.current++,
      project,
      disk,
      saved: disk || copyLabel ? project : undefined,
      label: copyLabel ?? 'Nieuw ontwerp',
    }
    setDocs((list) => [...list, doc])
    activate(doc)
  }
  function close() {
    const others = docs.filter((d) => d.key !== key)
    setDocs(others)
    activate(others[0])
  }
  function patch(changes: Partial<DocumentState>) {
    setDocs((list) => list.map((d) => (d.key === key ? { ...d, ...changes } : d)))
  }
  async function run(action: () => Promise<void>) {
    if (running.current) return
    running.current = true
    setBusy(true)
    try {
      await action()
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (error instanceof FileConflict) setIssue(error.message)
      else if (error instanceof DOMException)
        setIssue('Geen toegang tot het bestand. Controleer de bestandsrechten of sla een kopie op.')
      else setIssue(error instanceof Error ? error.message : 'De bestandsactie is mislukt.')
    } finally {
      running.current = false
      setBusy(false)
    }
  }
  async function existing(handle: FileSystemFileHandle) {
    for (const doc of docs) {
      if (doc.disk && (await handle.isSameEntry(doc.disk.handle))) return doc
    }
  }
  function open() {
    if (!picker.showOpenFilePicker) {
      input.current?.click()
      return
    }
    return run(async () => {
      const [handle] = await picker.showOpenFilePicker!({ types: jsonTypes })
      const found = await existing(handle)
      if (found) {
        if (found.key !== key) activate(found)
        if (found.disk && (await (await handle.getFile()).text()) !== found.disk.text)
          setIssue(new FileConflict().message)
        else announce('Dit bestand is al geopend.')
        return
      }
      const file = await readProject(handle)
      add(file.project, file.disk)
    })
  }
  function openCopy(file: File) {
    return run(async () => {
      add(parseProject(await file.text()), undefined, 'Kopie van ' + file.name)
      announce('Kopie geopend. Opslaan maakt een nieuwe JSON-download.')
    })
  }
  function reload() {
    const file = active.disk
    if (!file) return
    return run(async () => {
      const result = await readProject(file.handle)
      patch({ ...result, saved: result.project })
      setIssue('')
      onLoad(result.project)
      announce('JSON opnieuw ingelezen')
    })
  }
  function save(as = false) {
    return run(async () => {
      const p = active.project
      let file = active.disk
      if (as || !file) {
        if (!picker.showSaveFilePicker) {
          download(p, 'json')
          patch({ saved: p, label: 'JSON-download' })
          setIssue('')
          announce('JSON-download gestart. Bewaar dit bestand bij je code.')
          return
        }
        const handle = await picker.showSaveFilePicker({
          types: jsonTypes,
          suggestedName: filename(p) + (file ? '-kopie' : '') + '.json',
        })
        const found = await existing(handle)
        if (found && found.key !== key)
          throw new Error('Dit bestand is al geopend bij een ander ontwerp. Kies een andere naam.')
        file = found?.disk ?? { handle, text: await (await handle.getFile()).text() }
      }
      const disk = await writeProject(file, p)
      patch({ saved: p, disk })
      setIssue('')
      announce('Opgeslagen in ' + disk.handle.name)
    })
  }
  return {
    docs,
    active,
    dirty,
    issue,
    busy,
    input,
    open,
    openCopy,
    save,
    reload,
    close,
    add,
    activate,
    download,
    dismiss: () => setIssue(''),
    update: (project: Project) => patch({ project }),
  }
}
