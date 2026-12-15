import { useEffect, useState } from 'react'
import {
  chooseFolder,
  defaults,
  forgetFolder,
  loadStorage,
  prepareFolder,
  setAutoSave,
  supportsFolders,
  type StorageSettings,
} from '#documents/storage.ts'

export function useStorage() {
  const [settings, setSettings] = useState(defaults)
  const [pending, setPending] = useState(supportsFolders)
  const [error, setError] = useState('')
  const [permissionRequired, setPermissionRequired] = useState(false)

  async function openFolder(next: StorageSettings, requestAccess = false) {
    setSettings(next)
    try {
      setPermissionRequired((await prepareFolder(next, requestAccess)) === 'permission')
    } catch {
      setPermissionRequired(false)
      setError('Could not create the Polaris agent instructions. Check folder permissions.')
    }
  }

  useEffect(() => {
    if (!supportsFolders()) {
      return
    }
    void loadStorage()
      .then(openFolder, () => setError('Could not load storage settings. Choose a folder again.'))
      .finally(() => setPending(false))
  }, [])

  async function change(action: () => Promise<StorageSettings>, requestAccess = false) {
    setPending(true)
    setError('')
    try {
      const next = await action()
      if (requestAccess || next.folder !== settings.folder || next.directory !== settings.directory) {
        await openFolder(next, requestAccess)
      } else {
        setSettings(next)
      }
    } catch (error_) {
      if (!(error_ instanceof DOMException && error_.name === 'AbortError')) {
        setError('Could not save your storage settings. Check the folder and storage permissions.')
      }
    } finally {
      setPending(false)
    }
  }

  return {
    settings,
    pending,
    error,
    permissionRequired,
    allowAccess: () => change(async () => settings, true),
    supported: supportsFolders(),
    choose: () => change(() => chooseFolder(settings)),
    forget: () => change(forgetFolder),
    autoSave: (enabled: boolean) => change(() => setAutoSave(settings, enabled)),
  }
}

export type Storage = ReturnType<typeof useStorage>
