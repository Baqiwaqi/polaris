import { spawnSync } from 'node:child_process'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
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
  expect(result.stdout).toMatch(/crm\.json — 9 features, 9 links/)
  expect(result.stdout).toMatch(/polaris\.json — 8 features, 8 links/)
})

test('--root locates the examples in another project directory', async () => {
  const dir = await workspace()
  await mkdir(join(dir, 'examples'))
  await writeFile(join(dir, 'examples', 'test.json'), JSON.stringify(crm()))
  const result = check(tmpdir(), '--root', dir)
  expect(result.status, result.stderr).toBe(0)
  expect(result.stdout).toContain('test.json — 9 features, 9 links')
  expect(result.stdout).not.toContain('polaris.json')
})

test('one invalid design fails the command but later designs still report their features and links', async () => {
  const dir = await workspace()
  const project = crm()
  await writeFile(join(dir, 'broken.json'), '{')
  await writeFile(join(dir, 'valid.json'), JSON.stringify(project))

  const result = check(dir, 'broken.json', 'valid.json')
  expect(result.status).toBe(1)
  expect(result.stderr).toMatch(/broken\.json — Invalid JSON/)
  expect(result.stdout).toContain('valid.json — 9 features, 9 links')
})

test('a file in place of a project directory fails with usage instructions', async () => {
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
  expect(result.stdout).toContain('pnpm check:designs [design.json ...] [--root directory]')
})
