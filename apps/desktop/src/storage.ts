import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readdir, readFile, realpath, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { app, dialog, shell, type BrowserWindow } from 'electron'

type Settings = { folder: string; autoSave: boolean }

async function load(path: string): Promise<Settings> {
  try {
    const settings = JSON.parse(await readFile(path, 'utf8'))
    if (typeof settings?.folder === 'string' && isAbsolute(settings.folder)) {
      return { folder: settings.folder, autoSave: settings.autoSave === true }
    }
  } catch (error) {
    if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error
    }
  }
  return { folder: join(app.getPath('documents'), 'Polaris'), autoSave: false }
}

async function replace(path: string, text: string, original?: string) {
  const temp = path + '.' + randomUUID() + '.tmp'
  const mode = original === undefined ? 0o600 : (await lstat(path)).mode & 0o777
  try {
    await writeFile(temp, text, { flag: 'wx', mode })
    if (original !== undefined && (await readFile(path, 'utf8')) !== original) {
      return false
    }
    await rename(temp, path)
    return true
  } finally {
    await rm(temp, { force: true })
  }
}

async function createProject(root: string, stem: string, text: string, previous?: string) {
  if (typeof stem !== 'string' || !/^[\p{Letter}\p{Number}-]{1,60}$/u.test(stem)) {
    throw new Error('Invalid project filename.')
  }
  const mode = previous ? (await lstat(previous)).mode & 0o777 : 0o600
  for (let n = 1; ; n++) {
    const path = join(root, stem + (n === 1 ? '' : '-' + n) + '.json')
    if (path === previous) {
      return previous
    }
    try {
      await writeFile(path, text, { flag: 'wx', mode })
      return path
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error
      }
    }
  }
}

async function projectName(path: string): Promise<string | undefined> {
  try {
    const project = JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''))
    if (
      typeof project?.id === 'string' &&
      project.id.trim() &&
      typeof project.name === 'string' &&
      project.name.trim() &&
      Array.isArray(project.features) &&
      Array.isArray(project.links) &&
      (project.questions === undefined || Array.isArray(project.questions))
    ) {
      return project.name
    }
  } catch {
    return undefined
  }
}

async function createGuide(path: string, text: string) {
  try {
    await writeFile(path, text, { flag: 'wx', mode: 0o600 })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
      throw error
    }
  }
}

async function prepareGuides(root: string) {
  let directory = root
  for (const part of ['.agents', 'skills', 'polaris-design']) {
    directory = join(directory, part)
    await mkdir(directory, { recursive: true })
    if (!(await lstat(directory)).isDirectory()) {
      throw new Error('Expected a local skill directory.')
    }
  }
  const skill = await readFile(new URL('./SKILL.md', import.meta.url), 'utf8')
  await createGuide(join(directory, 'SKILL.md'), skill)
  const guide = await readFile(new URL('./guide.md', import.meta.url), 'utf8')
  await createGuide(join(root, 'AGENTS.md'), guide)
  await createGuide(join(root, 'CLAUDE.md'), guide)
}

export function connectStorage(window: BrowserWindow, editor: string) {
  const settingsPath = join(app.getPath('userData'), 'storage.json')
  const files = new Map<string, string>()
  const contents = window.webContents
  contents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) {
      files.clear()
    }
  })

  function handle<Args extends Array<unknown>, Result>(
    name: string,
    action: (...args: Args) => Promise<Result>,
  ) {
    contents.ipc.handle('storage:' + name, (event, ...args: Args) => {
      if (event.senderFrame !== contents.mainFrame || contents.getURL().split('#')[0] !== editor) {
        throw new Error('Invalid storage request.')
      }
      return action(...args)
    })
  }
  async function folder() {
    const { folder } = await load(settingsPath)
    await mkdir(folder, { recursive: true })
    return realpath(folder)
  }
  async function file(id: string) {
    const path = files.get(id)
    if (!path || !(await lstat(path)).isFile() || (await realpath(path)) !== path) {
      throw new Error('The saved project is no longer available.')
    }
    return path
  }
  async function save(settings: Settings) {
    await replace(settingsPath, JSON.stringify(settings))
    return settings
  }

  function register(path: string) {
    for (const [id, existing] of files) {
      if (existing === path) {
        return { id, name: basename(path) }
      }
    }
    const id = randomUUID()
    files.set(id, path)
    return { id, name: basename(path) }
  }

  handle('settings', () => load(settingsPath))
  handle('prepareGuides', async () => prepareGuides(await folder()))
  handle('list', async () => {
    const { folder } = await load(settingsPath)
    let root: string
    try {
      root = await realpath(folder)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return []
      }
      throw error
    }
    const projects = []
    for (const entry of await readdir(root, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.json')) {
        continue
      }
      const path = join(root, entry.name)
      const name = await projectName(path)
      if (name) {
        projects.push({ ...register(path), projectName: name })
      }
    }
    return projects
  })
  handle('choose', async () => {
    const settings = await load(settingsPath)
    const result = await dialog.showOpenDialog(window, {
      title: 'Choose storage folder',
      defaultPath: settings.folder,
      properties: ['openDirectory', 'createDirectory'],
    })
    if (result.canceled) {
      return settings
    }
    return save({ ...settings, folder: await realpath(result.filePaths[0]) })
  })
  handle('autoSave', async (enabled: boolean) =>
    save({ ...(await load(settingsPath)), autoSave: enabled === true }),
  )
  handle('show', async () => {
    const error = await shell.openPath(await folder())
    if (error) {
      throw new Error(error)
    }
  })
  handle('create', async (stem: string, text: string) =>
    register(await createProject(await folder(), stem, text)),
  )
  handle('pick', async (suggested?: string) => {
    const { folder } = await load(settingsPath)
    const filters = [{ name: 'Polaris', extensions: ['json'] }]
    let path: string
    if (suggested) {
      const result = await dialog.showSaveDialog(window, {
        filters,
        defaultPath: join(folder, basename(suggested)),
        properties: ['showOverwriteConfirmation'],
      })
      if (result.canceled) {
        return null
      }
      path = result.filePath
    } else {
      const result = await dialog.showOpenDialog(window, {
        filters,
        defaultPath: folder,
        properties: ['openFile'],
      })
      if (result.canceled) {
        return null
      }
      path = result.filePaths[0]
    }
    if (!path.toLowerCase().endsWith('.json')) {
      throw new Error('Cannot access the file. Choose a JSON project.')
    }
    if (suggested) {
      try {
        await writeFile(path, '', { flag: 'wx', mode: 0o600 })
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
          throw error
        }
      }
    }
    if (!(await lstat(path)).isFile()) {
      throw new Error('Select a regular JSON file.')
    }
    return register(await realpath(path))
  })
  handle('read', async (id: string) => readFile(await file(id), 'utf8'))
  handle('write', async (id: string, original: string, text: string, stem?: string) => {
    if (typeof original !== 'string') {
      throw new Error('Missing original file.')
    }
    const path = await file(id)
    let next = path
    if (stem && dirname(path) === (await folder())) {
      if ((await readFile(path, 'utf8')) !== original) {
        return null
      }
      next = await createProject(dirname(path), stem, text, path)
    }
    if (next === path) {
      return (await replace(path, text, original)) ? basename(path) : null
    }
    try {
      if ((await readFile(next, 'utf8')) !== text || (await readFile(await file(id), 'utf8')) !== original) {
        return null
      }
      await unlink(path)
      files.set(id, next)
      return basename(next)
    } finally {
      if (files.get(id) !== next && (await readFile(next, 'utf8')) === text) {
        await unlink(next)
      }
    }
  })
}
