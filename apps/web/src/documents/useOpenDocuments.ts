import { useEffect, useRef, useState } from 'react'
import type { Project } from '#design/project.ts'
import { hasChanges, initialDocuments } from '#documents/documentState.ts'
import type { DiskFile } from '#documents/files.ts'
import type { DocumentState } from '#documents/types.ts'

function restoreDocuments() {
  let legacy
  try {
    legacy = localStorage.getItem('functiekaart.workspace.1')
  } catch {
    return initialDocuments(null)
  }
  return initialDocuments(legacy)
}

function useUnsavedWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) {
      return
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved])
}

export function useOpenDocuments(onLoad: () => void) {
  const [docs, setDocs] = useState(restoreDocuments)
  const next = useRef(docs.length)
  const [key, setKey] = useState(docs[0].key)
  const active = docs.find((doc) => doc.key === key)!
  const dirty = hasChanges(active)
  useUnsavedWarning(dirty || docs.some(hasChanges))

  function activate(document: DocumentState) {
    setKey(document.key)
    onLoad()
  }
  function add(project: Project, disk?: DiskFile, copyLabel?: string) {
    const doc = {
      key: next.current++,
      project,
      disk,
      saved: disk || copyLabel ? project : undefined,
      label: copyLabel ?? 'New design',
    }
    setDocs((list) => [...list, doc])
    activate(doc)
  }
  function close() {
    const others = docs.filter((doc) => doc.key !== key)
    setDocs(others)
    activate(others[0])
  }
  function patch(changes: Partial<DocumentState>, target = key) {
    setDocs((list) => list.map((doc) => (doc.key === target ? { ...doc, ...changes } : doc)))
  }

  return { docs, active, dirty, add, activate, close, patch }
}
