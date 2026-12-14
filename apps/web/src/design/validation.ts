import { icons, type Project } from '#design/project.ts'

const bad = (message: string): never => {
  throw new Error(message)
}
const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0

export function validateProject(raw: unknown): Project {
  if (!raw || typeof raw !== 'object') {
    return bad('The file does not contain a project.')
  }
  const p = raw as Project
  if (!text(p.id) || !text(p.name)) {
    bad('The project needs an id and a name.')
  }
  if (p.suggestions !== undefined && typeof p.suggestions !== 'boolean') {
    bad('Set suggestions to true or false.')
  }
  for (const field of ['features', 'links', 'questions'] as const) {
    const list = p[field]
    if (!Array.isArray(list)) {
      bad(field + ' must be an array.')
    }
    const ids = new Set<string>()
    for (const [index, item] of list.entries()) {
      if (!item || !text(item.id)) {
        bad(field + '[' + index + '] has no valid id.')
      }
      if (ids.has(item.id)) {
        bad('Duplicate id in ' + field + ' — ' + item.id)
      }
      ids.add(item.id)
    }
  }
  const features = new Set(p.features.map((f) => f.id))
  for (const f of p.features) {
    const prefix = 'Feature ' + f.id + ' — '
    if (!icons.includes(f.icon)) {
      bad(prefix + 'unknown icon.')
    }
    if (![f.x, f.y].every((n) => Number.isFinite(n) && Math.abs(n) < 1e6)) {
      bad(prefix + 'invalid position (x, y).')
    }
    if (!text(f.name) || !text(f.group)) {
      bad(prefix + 'provide a name and a group.')
    }
    for (const field of ['purpose', 'component', 'data', 'contract'] as const) {
      if (typeof f[field] !== 'string') {
        bad(prefix + field + ' must be a string.')
      }
    }
    if (f.implementation !== undefined && typeof f.implementation !== 'string') {
      bad(prefix + 'implementation must be a string.')
    }
    if (f.sources !== undefined && (!Array.isArray(f.sources) || !f.sources.every(text))) {
      bad(prefix + 'sources must be an array of source references.')
    }
  }
  const pairs = new Set<string>()
  for (const l of p.links) {
    const prefix = 'Link ' + l.id + ' — '
    const pair = JSON.stringify([l.from, l.to].sort())
    if (!features.has(l.from) || !features.has(l.to)) {
      bad(prefix + 'unknown feature ' + (!features.has(l.from) ? l.from : l.to) + '.')
    }
    if (l.from === l.to || pairs.has(pair)) {
      bad(prefix + 'choose two distinct features that are not already linked.')
    }
    if (!['direct', 'loose'].includes(l.kind)) {
      bad(prefix + 'set kind to direct or loose.')
    }
    if (typeof l.label !== 'string' || typeof l.note !== 'string') {
      bad(prefix + 'label and note must be strings.')
    }
    pairs.add(pair)
  }
  for (const q of p.questions) {
    const prefix = 'Question ' + q.id + ' — '
    if (
      !text(q.text) ||
      [q.answer, q.link, q.other, q.reason].some((s) => s !== undefined && typeof s !== 'string')
    ) {
      bad(prefix + 'check the question text and optional fields.')
    }
    if (
      !features.has(q.owner) ||
      (q.other !== undefined && (!features.has(q.other) || q.other === q.owner))
    ) {
      bad(prefix + 'check the feature IDs in owner and other.')
    }
    if (q.link !== undefined) {
      const link = p.links.find((l) => l.id === q.link)
      if (
        !link ||
        ![link.from, link.to].includes(q.owner) ||
        (q.other && ![link.from, link.to].includes(q.other))
      ) {
        bad(prefix + 'the link does not match these features.')
      }
    }
  }
  return p
}
