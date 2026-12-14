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

// A save stages text, checks the original again, then commits or aborts.
export type ProjectFileHandle = Pick<FileSystemFileHandle, 'name' | 'kind' | 'getFile' | 'isSameEntry'> & {
  createWritable(): Promise<Pick<FileSystemWritableFileStream, 'write' | 'close' | 'abort'>>
}

export type DiskFile = { handle: ProjectFileHandle; text: string }

export async function readProject(handle: ProjectFileHandle) {
  const text = await (await handle.getFile()).text()
  return { project: parseProject(text), disk: { handle, text } }
}

export class FileConflict extends Error {
  constructor() {
    super('The JSON file changed outside the app. Your edits are still on the map.')
  }
}

// The browser stages writes until close(). Recheck after the permission dialog
// and immediately before committing, including edits that preserve the file size.
export async function writeProject(file: DiskFile, p: Project): Promise<DiskFile> {
  const { handle } = file
  const text = serializeProject(p)
  const check = async () => {
    if ((await (await handle.getFile()).text()) !== file.text) {
      throw new FileConflict()
    }
  }
  await check()
  const stream = await handle.createWritable()
  try {
    await stream.write(text)
    await check()
    await stream.close()
  } catch (error) {
    await stream.abort().catch(() => {})
    throw error
  }
  return { handle, text }
}
