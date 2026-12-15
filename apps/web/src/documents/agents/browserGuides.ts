import guide from '#documents/agents/guide.md?raw'
import skill from '#documents/agents/polaris-design/SKILL.md?raw'

async function createGuide(directory: FileSystemDirectoryHandle, name: string, text: string) {
  try {
    await directory.getFileHandle(name)
    return
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'NotFoundError')) {
      throw error
    }
  }
  const file = await directory.getFileHandle(name, { create: true })
  const options = { keepExistingData: false, mode: 'exclusive' } as const
  const stream = await file.createWritable(options)
  try {
    if ((await file.getFile()).size) {
      await stream.abort()
      return
    }
    await stream.write(text)
    if ((await file.getFile()).size) {
      await stream.abort()
      return
    }
    await stream.close()
  } catch (error) {
    await stream.abort().catch(() => {})
    if ((await file.getFile()).size === 0) {
      await directory.removeEntry(name)
    }
    throw error
  }
}

export async function prepareBrowserGuides(root: FileSystemDirectoryHandle) {
  let directory = root
  for (const part of ['.agents', 'skills', 'polaris-design']) {
    directory = await directory.getDirectoryHandle(part, { create: true })
  }
  await createGuide(directory, 'SKILL.md', skill)
  await createGuide(root, 'AGENTS.md', guide)
  await createGuide(root, 'CLAUDE.md', guide)
}
