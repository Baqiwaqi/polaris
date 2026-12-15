import type { Project } from '#design/project.ts'
import { validateProject } from '#design/validation.ts'

export function parseProject(text: string): Project {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch (error) {
    throw new Error('Invalid JSON. ' + (error as Error).message, { cause: error })
  }
  return validateProject(raw)
}

export function serializeProject(p: Project) {
  return JSON.stringify(validateProject(p), null, 2) + '\n'
}

export function filename(p: Project) {
  return p.name
    .replaceAll(/[^\p{Letter}\p{Number} -]+/gu, '-')
    .trim()
    .replaceAll(/ +/g, '-')
    .toLowerCase()
}

export type ProjectFileHandle = Pick<FileSystemFileHandle, 'name' | 'kind' | 'getFile' | 'isSameEntry'> & {
  createWritable(): Promise<Pick<FileSystemWritableFileStream, 'write' | 'close' | 'abort'>>
}

type DesktopFile = {
  kind: 'desktop'
  name: string
  read(): Promise<string>
  write(original: string, text: string, stem?: string): Promise<string | null>
  id: string
}

export type DiskFile = { handle: ProjectFileHandle | DesktopFile; text: string }

export async function readText(handle: DiskFile['handle']) {
  return handle.kind === 'desktop' ? handle.read() : (await handle.getFile()).text()
}

export async function readProject<Handle extends DiskFile['handle']>(handle: Handle) {
  const text = await readText(handle)
  return { project: parseProject(text), disk: { handle, text } }
}

export class FileConflict extends Error {
  constructor() {
    super('The JSON file changed outside the app. Your edits are still on the map.')
  }
}

export async function assertFileUnchanged(file: DiskFile) {
  if ((await readText(file.handle)) !== file.text) {
    throw new FileConflict()
  }
}

export async function writeProject(file: DiskFile, p: Project, stem?: string): Promise<DiskFile> {
  const { handle } = file
  const text = serializeProject(p)
  if (handle.kind === 'desktop') {
    const name = await handle.write(file.text, text, stem)
    if (!name) {
      throw new FileConflict()
    }
    return { handle: { ...handle, name }, text }
  }
  await assertFileUnchanged(file)
  const stream = await handle.createWritable()
  try {
    await stream.write(text)
    // The browser stages writes until close().
    await assertFileUnchanged(file)
    await stream.close()
  } catch (error) {
    await stream.abort().catch(() => {})
    throw error
  }
  return { handle, text }
}
