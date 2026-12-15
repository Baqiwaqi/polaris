import { get, set } from 'idb-keyval'
import type { Project } from '#design/project.ts'
import { prepareBrowserGuides } from '#documents/agents/browserGuides.ts'
import { directoryPicker, pickFileToOpen, pickFileToSave } from '#documents/browserFiles.ts'
import {
  assertFileUnchanged,
  filename,
  readProject,
  readText,
  serializeProject,
  writeProject,
  type DiskFile,
} from '#documents/files.ts'
import type { DocumentState } from '#documents/types.ts'

export type StorageSettings = {
  folder?: string
  directory?: FileSystemDirectoryHandle
  autoSave: boolean
}

type FileReference = { id: string; name: string }

type DesktopStorage = {
  settings(): Promise<StorageSettings>
  prepareGuides(): Promise<void>
  list(): Promise<Array<FileReference & { projectName: string }>>
  choose(): Promise<StorageSettings>
  autoSave(enabled: boolean): Promise<StorageSettings>
  show(): Promise<void>
  create(stem: string, text: string): Promise<FileReference>
  read(id: string): Promise<string>
  pick(suggested?: string): Promise<FileReference | null>
  write(id: string, original: string, text: string, stem?: string): Promise<string | null>
}

declare global {
  interface Window {
    polarisStorage?: DesktopStorage
  }
}

const key = 'polaris.storage'
export const defaults: StorageSettings = { autoSave: false }

export function supportsFolders() {
  return !!window.polarisStorage || !!directoryPicker()
}

export async function loadStorage() {
  if (window.polarisStorage) {
    return window.polarisStorage.settings()
  }
  return (await get<StorageSettings>(key)) ?? defaults
}

export async function chooseFolder(settings: StorageSettings) {
  if (window.polarisStorage) {
    return window.polarisStorage.choose()
  }
  const directory = await directoryPicker()!({ mode: 'readwrite', startIn: settings.directory })
  const next = { ...settings, directory, folder: directory.name }
  await set(key, next)
  return next
}

export async function setAutoSave(settings: StorageSettings, autoSave: boolean) {
  if (window.polarisStorage) {
    return window.polarisStorage.autoSave(autoSave)
  }
  const next = { ...settings, autoSave }
  await set(key, next)
  return next
}

export async function forgetFolder() {
  await set(key, defaults)
  return defaults
}

type WritableDirectory = FileSystemDirectoryHandle & {
  requestPermission?: (options: { mode: 'readwrite' }) => Promise<PermissionState>
  queryPermission?: (options: { mode: 'readwrite' }) => Promise<PermissionState>
}

async function canAccess(directory: WritableDirectory, request: boolean) {
  const permission = request
    ? await directory.requestPermission?.({ mode: 'readwrite' })
    : await directory.queryPermission?.({ mode: 'readwrite' })
  return !permission || permission === 'granted'
}

export async function prepareFolder(settings: StorageSettings, requestAccess = false) {
  if (window.polarisStorage) {
    await window.polarisStorage.prepareGuides()
  } else if (settings.directory) {
    if (!(await canAccess(settings.directory, requestAccess))) {
      return 'permission'
    }
    await prepareBrowserGuides(settings.directory)
  }
  return 'ready'
}

async function destination(
  directory: FileSystemDirectoryHandle,
  stem: string,
  automatic: boolean,
  previous?: DiskFile,
): Promise<DiskFile> {
  if (!(await canAccess(directory, !automatic))) {
    throw new Error('Allow access to the storage folder with Save, or choose another folder in Settings.')
  }
  for (let n = 1; ; n++) {
    const name = stem + (n === 1 ? '' : '-' + n) + '.json'
    if (previous?.handle.name === name) {
      return previous
    }
    try {
      await directory.getFileHandle(name)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotFoundError') {
        return { handle: await directory.getFileHandle(name, { create: true }), text: '' }
      }
      throw error
    }
  }
}

function desktopHandle(desktop: DesktopStorage, { id, name }: FileReference): DiskFile['handle'] {
  return {
    kind: 'desktop',
    id,
    name,
    read: () => desktop.read(id),
    write: (original, updated, stem) => desktop.write(id, original, updated, stem),
  }
}

export type SavedProject = { name: string; handle: DiskFile['handle'] }

export async function listProjects(settings: StorageSettings) {
  const desktop = window.polarisStorage
  const { directory } = settings
  const projects: Array<SavedProject> = []
  if (desktop) {
    for (const file of await desktop.list()) {
      projects.push({ name: file.projectName, handle: desktopHandle(desktop, file) })
    }
  } else if (directory) {
    for await (const handle of directory.values()) {
      if (handle.kind !== 'file' || !handle.name.toLowerCase().endsWith('.json')) {
        continue
      }
      try {
        const { project } = await readProject(handle)
        projects.push({ name: project.name, handle })
      } catch {
        continue
      }
    }
  }
  return projects.sort((a, b) => a.name.localeCompare(b.name) || a.handle.name.localeCompare(b.handle.name))
}

export async function pickProject(settings: StorageSettings, suggested?: string) {
  const desktop = window.polarisStorage
  if (desktop) {
    const file = await desktop.pick(suggested)
    if (!file) {
      throw new DOMException('Cancelled', 'AbortError')
    }
    return desktopHandle(desktop, file)
  }
  return suggested
    ? pickFileToSave(suggested, settings.directory)
    : (await pickFileToOpen(settings.directory))?.[0]
}

function isNumberedCopy(name: string, stem: string) {
  return name.startsWith(stem + '-') && /^(?:[2-9]|[1-9]\d+)\.json$/.test(name.slice(stem.length + 1))
}

async function saveInDirectory(
  directory: FileSystemDirectoryHandle,
  project: Project,
  stem: string,
  automatic: boolean,
  previous?: DiskFile,
): Promise<DiskFile> {
  if (previous) {
    const path = previous.handle.kind === 'file' && (await directory.resolve(previous.handle))
    if (!path || path.length !== 1 || path[0] !== previous.handle.name) {
      return writeProject(previous, project)
    }
    await assertFileUnchanged(previous)
  }
  let saved = await destination(directory, stem, automatic, previous)
  if (saved === previous) {
    return writeProject(saved, project)
  }
  try {
    saved = await writeProject(saved, project)
    if (previous) {
      await assertFileUnchanged(saved)
      await assertFileUnchanged(previous)
      await directory.removeEntry(previous.handle.name)
    }
    return saved
  } catch (error) {
    if ((await readText(saved.handle)) === saved.text) {
      await directory.removeEntry(saved.handle.name)
    }
    throw error
  }
}

export async function saveProject(
  settings: StorageSettings,
  { project, saved, disk: file }: DocumentState,
  automatic: boolean,
): Promise<DiskFile> {
  const slug = Array.from(filename(project)).slice(0, 60).join('')
  const stem = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(slug) ? slug + '-project' : slug
  if (
    file &&
    (!settings.folder ||
      file.handle.name === stem + '.json' ||
      (saved?.name === project.name && isNumberedCopy(file.handle.name, stem)))
  ) {
    return writeProject(file, project)
  }
  if (settings.directory) {
    return saveInDirectory(settings.directory, project, stem, automatic, file)
  }
  if (file) {
    return writeProject(file, project, stem)
  }
  const desktop = window.polarisStorage!
  const text = serializeProject(project)
  const created = await desktop.create(stem, text)
  return { text, handle: desktopHandle(desktop, created) }
}
