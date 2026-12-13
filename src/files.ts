import { validateProject, type Project } from './model.ts'

export function parseProject(text: string): Project {
  let raw: unknown
  try {
    raw = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch (err) {
    throw new Error('Ongeldige JSON. ' + (err as Error).message)
  }
  return validateProject(raw)
}
export function serializeProject(p: Project) {
  return JSON.stringify(validateProject(p), null, 2) + '\n'
}
export function filename(p: Project) {
  return p.name
    .replace(/[^\p{Letter}\p{Number} -]+/gu, '-')
    .trim()
    .replace(/ +/g, '-')
    .toLowerCase()
}

export type DiskFile = { handle: FileSystemFileHandle; text: string }
export async function readProject(handle: FileSystemFileHandle) {
  const text = await (await handle.getFile()).text()
  return { project: parseProject(text), disk: { handle, text } }
}

export class FileConflict extends Error {
  constructor() {
    super('Het JSON-bestand is buiten de app gewijzigd. Je wijzigingen staan nog in de kaart.')
  }
}

// The browser stages writes until close(). Recheck after the permission dialog
// and immediately before committing, including edits that preserve the file size.
export async function writeProject(file: DiskFile, p: Project): Promise<DiskFile> {
  const { handle } = file
  const text = serializeProject(p)
  const check = async () => {
    if ((await (await handle.getFile()).text()) !== file.text) throw new FileConflict()
  }
  await check()
  const stream = await handle.createWritable()
  try {
    await stream.write(text)
    await check()
    await stream.close()
  } catch (err) {
    await stream.abort().catch(() => {})
    throw err
  }
  return { handle, text }
}
