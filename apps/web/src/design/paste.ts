import { key, uid, type Feature, type Project } from '#design/project.ts'

export type Entry = Pick<Feature, 'name' | 'group' | 'purpose' | 'data'>
export function parseEntries(text: string, existing: Array<Feature>) {
  const entries: Array<Entry> = []
  const names = new Set(existing.map((f) => key(f.name)))
  const problems: Array<string> = []
  let skipped = 0
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, '')
    if (!line || line.startsWith('```') || /^[\s|:-]+$/.test(line)) {
      return
    }
    const columns = (line.startsWith('|') && line.endsWith('|') ? line.slice(1, -1) : line)
      .split(/[|\t]/)
      .map((s) => s.trim())
    const [name, group, purpose = '', data = ''] = columns
    if (['name', 'feature', 'feature name'].includes(key(name)) && key(group || '') === 'module') {
      return
    }
    if (!name || name.length > 70 || group?.length > 60 || columns.length > 4) {
      problems.push(
        `Check line ${index + 1}. Use up to 70 characters for the name, 60 for the module and at most 4 columns.`,
      )
      return
    }
    if (names.has(key(name))) {
      skipped++
      return
    }
    names.add(key(name))
    entries.push({ name, group: group || 'General', purpose, data })
  })
  return { entries, skipped, problems }
}
export function batchAdd(p: Project, entries: Array<Entry>): Project {
  const columns = Math.ceil(Math.sqrt(entries.length * 0.75))
  const start = p.features.length ? Math.max(...p.features.map((n) => n.y)) + 190 : 0
  const sorted = [...entries].sort((a, b) => a.group.localeCompare(b.group, 'en'))
  const extra = sorted.map((entry, i): Feature => ({
    ...entry,
    id: uid(),
    icon: p.features.find((n) => key(n.group) === key(entry.group))?.icon || 'folder',
    component: '',
    contract: '',
    x: ((i % columns) - (columns - 1) / 2) * 330,
    y: start + Math.floor(i / columns) * 190,
  }))
  return { ...p, features: p.features.concat(extra) }
}
