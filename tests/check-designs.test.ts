import { spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, onTestFinished, test } from 'vitest'
import { crm } from '#documents/examples.ts'

const checker = fileURLToPath(new URL('../scripts/check-designs.ts', import.meta.url))
function check(cwd: string, ...args: Array<string>) {
  return spawnSync(process.execPath, [checker, ...args], { cwd, encoding: 'utf8' })
}

async function workspace() {
  const dir = await mkdtemp(join(tmpdir(), 'polaris-check-'))
  onTestFinished(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('the checker finds the bundled examples from another working directory', () => {
  const result = check(tmpdir())
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toMatch(/crm\.json — 9 features, 9 links, 5 open questions/)
  expect(result.stdout).toMatch(/polaris\.json — 8 features, 8 links, 2 open questions/)
})

test('source paths resolve against the specified codebase and stay inside it', async () => {
  const dir = await workspace()
  const project = crm()
  await mkdir(join(dir, 'code'))
  await writeFile(join(dir, 'code', 'contacts.ts'), 'export function list() {}')
  const run = async (ref: string) => {
    project.features[0].sources = [ref]
    await writeFile(join(dir, 'design.json'), JSON.stringify(project))
    return check(dir, 'design.json', '--root', 'code')
  }
  expect((await run('contacts.ts#list')).status).toBe(0)
  const invalid = ['../design.json', 'missing.ts', '.', join(dir, 'code', 'contacts.ts')]
  if (process.platform !== 'win32') {
    await symlink('../design.json', join(dir, 'code', 'outside'))
    invalid.push('outside')
  }
  for (const ref of invalid) {
    const result = await run(ref)
    expect(result.status, ref).toBe(1)
    expect(result.stderr).toMatch(/Feature contact — source file missing or outside/)
  }
})

test('one invalid design fails the command but later designs still report their open questions', async () => {
  const dir = await workspace()
  const project = crm()
  project.questions[0].answer = 'Invoice on delivery.'
  await writeFile(join(dir, 'broken.json'), '{')
  await writeFile(join(dir, 'valid.json'), JSON.stringify(project))

  const result = check(dir, 'broken.json', 'valid.json')
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/broken\.json — Invalid JSON/)
  expect(result.stdout).toContain('valid.json — 9 features, 9 links, 4 open questions')
})

test('a file in place of a source directory fails with usage instructions', async () => {
  const dir = await workspace()
  await writeFile(join(dir, 'design.json'), JSON.stringify(crm()))
  const result = check(dir, '--root', 'design.json')
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Expected a directory after --root')
  expect(result.stderr).toContain('Usage:')
  expect(result.stdout).toBe('')
})

test('--help explains the options without reading designs', () => {
  const result = check(tmpdir(), '--help', 'missing.json')
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain('pnpm check:designs [design.json ...] [--root source-directory]')
})
