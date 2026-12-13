export type Point = { x: number; y: number }
export const icons = [
  'quote',
  'people',
  'receipt',
  'box',
  'contact',
  'payment',
  'bell',
  'mail',
  'task',
  'folder',
  'building',
  'calendar',
  'chart',
  'gear',
  'shield',
  'cloud',
  'tag',
  'globe',
] as const
export type SymbolName = (typeof icons)[number]
export type Feature = Point & {
  id: string
  name: string
  group: string
  icon: SymbolName
  purpose: string
  component: string
  data: string
  contract: string
  sources?: string[]
  implementation?: string
}
export type Link = {
  id: string
  from: string
  to: string
  label: string
  kind: 'direct' | 'loose'
  note: string
}
export type Question = {
  id: string
  owner: string
  text: string
  reason?: string
  other?: string
  link?: string
  answer?: string
}
export type Project = {
  id: string
  name: string
  features: Feature[]
  links: Link[]
  questions: Question[]
  suggestions?: boolean
}
export const uid = () => crypto.randomUUID()
export const blank = (name: string): Project => ({
  id: uid(),
  name,
  features: [],
  links: [],
  questions: [],
  suggestions: false,
})
export const titleOf = (p: Project, id: string) => p.features.find((f) => f.id === id)?.name ?? ''
export const matchesFeature = (f: Feature, term: string) =>
  key(
    [
      f.name,
      f.group,
      f.purpose,
      f.data,
      f.component,
      f.contract,
      f.implementation,
      ...(f.sources ?? []),
    ].join(' '),
  ).includes(key(term))
export const labelOf = (l: Link) => (l.kind === 'direct' ? 'Direct' : 'Los')
export const adjacent = (p: Project, id: string) => p.links.filter((l) => l.from === id || l.to === id)
export const between = (p: Project, a: string, b: string) =>
  p.links.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a))
export const key = (s: string) => s.trim().toLocaleLowerCase('nl')
export function replace<T extends { id: string }>(all: T[], value: T) {
  return all.some((f) => f.id === value.id)
    ? all.map((f) => (f.id === value.id ? value : f))
    : [...all, value]
}
export function removeFeature(p: Project, id: string): Project {
  const removedLinks = new Set(adjacent(p, id).map((l) => l.id))
  return {
    ...p,
    features: p.features.filter((f) => f.id !== id),
    links: p.links.filter((l) => l.from !== id && l.to !== id),
    questions: p.questions.filter((q) => q.owner !== id && q.other !== id && !removedLinks.has(q.link ?? '')),
  }
}
export function removeLink(p: Project, id: string): Project {
  return {
    ...p,
    links: p.links.filter((l) => l.id !== id),
    questions: p.questions.map((q) => (q.link === id ? { ...q, link: undefined } : q)),
  }
}

// A saved decision freezes the question that was actually asked. Unsaved prompts are
// recomputed from the current model, so suggestions can disappear after editing.
export function questionsFor(p: Project): Question[] {
  if (p.suggestions === false) return p.questions
  const result = [...p.questions]
  const ids = new Set(result.map((q) => q.id))
  const suggest = (q: Question) => {
    if (!ids.has(q.id)) {
      result.push(q)
      ids.add(q.id)
    }
  }
  const byId = new Map(p.features.map((f) => [f.id, f]))
  const occupied = new Set<string>()
  const pair = (a: string, b: string) =>
    [a, b]
      .sort()
      .map((id) => id.replaceAll('%', '%25').replaceAll(':', '%3A'))
      .join(':')
  for (const l of p.links) {
    const f = byId.get(l.from)!,
      t = byId.get(l.to)!
    occupied.add(pair(l.from, l.to))
    if (l.kind === 'direct' && key(f.group) !== key(t.group) && !p.questions.some((q) => q.link === l.id)) {
      suggest({
        id: 'direct:' + l.id,
        owner: f.id,
        other: t.id,
        link: l.id,
        text: `Moet ${f.name} wachten op ${t.name}, of kan dit ook later worden verwerkt?`,
        reason: `Een directe koppeling verbindt ${f.group} met ${t.group}. Wat merkt de gebruiker als de volgende stap niet beschikbaar is?`,
      })
    }
  }
  // Compare each shared term against its first occurrence. Suggesting every
  // possible pair would make one common term produce a quadratic list of prompts.
  const source = new Map<string, Feature>()
  const connected = new Set(p.links.flatMap((l) => [l.from, l.to]))
  const covered = new Set<string>()
  for (const f of p.features) {
    for (const field of f.data
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)) {
      const term = key(field)
      const t = source.get(term)
      if (!t) {
        source.set(term, f)
        continue
      }
      const id = pair(f.id, t.id)
      if (f.id === t.id || occupied.has(id)) continue
      const [owner, other] = connected.has(t.id) && !connected.has(f.id) ? [f.id, t.id] : [t.id, f.id]
      suggest({
        id: 'data:' + id + ':' + term,
        owner,
        other,
        text: `Moeten ${t.name} en ${f.name} gegevens over ‘${field}’ uitwisselen?`,
        reason:
          'Beide functies noemen hetzelfde gegeven, maar er is geen koppeling. Waar wordt een wijziging vastgelegd?',
      })
      occupied.add(id)
      covered.add(t.id)
      covered.add(f.id)
    }
  }
  for (const f of p.features) {
    if (p.features.length > 1 && !connected.has(f.id) && !covered.has(f.id)) {
      suggest({
        id: 'alone:' + f.id,
        owner: f.id,
        text: `Kan ${f.name} zelfstandig werken of zijn er gegevens uit een andere functie nodig?`,
        reason: 'Deze functie heeft nog geen koppelingen.',
      })
    }
  }
  return result
}

export function recordDecision(
  p: Project,
  q: Question,
  answer: string,
  action: 'keep' | 'loose' | 'direct' | 'connect',
  added?: Link,
): Project {
  const link = q.link && p.links.find((l) => l.id === q.link)
  let updated = p
  let value = { ...q, answer: answer.trim() }
  if (link && (action === 'direct' || action === 'loose'))
    updated = { ...p, links: replace(p.links, { ...link, kind: action }) }
  if (action === 'connect' && added && !between(p, added.from, added.to)) {
    updated = { ...p, links: [...p.links, added] }
    value = { ...value, link: added.id, other: added.to }
  }
  return { ...updated, questions: replace(updated.questions, value) }
}

export function freePosition(features: Feature[], center: Point): Point {
  for (let ring = 0; ring <= features.length + 1; ring++) {
    for (let i = -ring; i <= ring; i++)
      for (let j = ring; j >= -ring; j--) {
        if (Math.max(Math.abs(j), Math.abs(i)) !== ring) continue
        const x = Math.round(center.x + 325 * j),
          y = Math.round(center.y + 165 * i)
        if (!features.some((f) => Math.abs(f.x - x) < 254 && Math.abs(f.y - y) < 124)) return { x, y }
      }
  }
  return center
}

export function validateProject(raw: unknown): Project {
  const bad = (message: string): never => {
    throw new Error(message)
  }
  const text = (value: unknown) => typeof value === 'string' && value.trim().length > 0
  if (!raw || typeof raw !== 'object') return bad('Het bestand bevat geen project.')
  const p = raw as Project
  if (!text(p.id) || !text(p.name)) bad('Geef het project een id en een naam (name).')
  if (p.suggestions !== undefined && typeof p.suggestions !== 'boolean')
    bad('Gebruik true of false voor suggestions.')
  for (const field of ['features', 'links', 'questions'] as const) {
    const list = p[field]
    if (!Array.isArray(list)) bad(field + ' moet een lijst zijn.')
    const ids = new Set<string>()
    for (const [index, item] of list.entries()) {
      if (!item || !text(item.id)) bad(field + '[' + index + '] heeft geen geldig id.')
      if (ids.has(item.id)) bad('Dubbel id in ' + field + ' — ' + item.id)
      ids.add(item.id)
    }
  }
  const features = new Set(p.features.map((f) => f.id))
  for (const f of p.features) {
    const prefix = 'Functie ' + f.id + ' — '
    if (!icons.includes(f.icon)) bad(prefix + 'onbekend pictogram (icon).')
    if (![f.x, f.y].every((n) => Number.isFinite(n) && Math.abs(n) < 1e6))
      bad(prefix + 'ongeldige positie (x, y).')
    if (!text(f.name) || !text(f.group)) bad(prefix + 'vul name en group in.')
    for (const field of ['purpose', 'component', 'data', 'contract'] as const)
      if (typeof f[field] !== 'string') bad(prefix + field + ' moet tekst zijn.')
    if (f.implementation !== undefined && typeof f.implementation !== 'string')
      bad(prefix + 'implementation moet tekst zijn.')
    if (f.sources !== undefined && (!Array.isArray(f.sources) || !f.sources.every(text)))
      bad(prefix + 'sources moet een lijst met bronverwijzingen zijn.')
  }
  const pairs = new Set<string>()
  for (const l of p.links) {
    const prefix = 'Koppeling ' + l.id + ' — '
    const pair = JSON.stringify([l.from, l.to].sort())
    if (!features.has(l.from) || !features.has(l.to))
      bad(prefix + 'onbekende functie ' + (!features.has(l.from) ? l.from : l.to) + '.')
    if (l.from === l.to || pairs.has(pair))
      bad(prefix + 'kies twee verschillende functies die nog niet gekoppeld zijn.')
    if (!['direct', 'loose'].includes(l.kind)) bad(prefix + 'gebruik direct of loose voor kind.')
    if (typeof l.label !== 'string' || typeof l.note !== 'string')
      bad(prefix + 'label en note moeten tekst zijn.')
    pairs.add(pair)
  }
  for (const q of p.questions) {
    const prefix = 'Vraag ' + q.id + ' — '
    if (
      !text(q.text) ||
      [q.answer, q.link, q.other, q.reason].some((s) => s !== undefined && typeof s !== 'string')
    )
      bad(prefix + 'controleer de vraagtekst en de optionele velden.')
    if (!features.has(q.owner) || (q.other !== undefined && (!features.has(q.other) || q.other === q.owner)))
      bad(prefix + 'controleer de functies owner en other.')
    if (q.link !== undefined) {
      const link = p.links.find((l) => l.id === q.link)
      if (
        !link ||
        ![link.from, link.to].includes(q.owner) ||
        (q.other && ![link.from, link.to].includes(q.other))
      )
        bad(prefix + 'de koppeling hoort niet bij deze functies.')
    }
  }
  return p
}

export function markdown(p: Project) {
  const qs = questionsFor(p)
  const lines = [`# ${p.name}`, '', '## Functioneel ontwerp', '']
  for (const f of p.features) {
    lines.push(`### ${f.name} · ${f.group}`, '', f.purpose || 'Nog te beschrijven.', '')
    for (const l of p.links.filter((l) => l.from === f.id)) {
      lines.push(
        `- ${f.name} → ${titleOf(p, l.to)} · ${l.label} (${labelOf(l).toLowerCase()})${l.note ? ' — ' + l.note : ''}`,
      )
    }
    lines.push('')
  }
  for (const done of [false, true]) {
    lines.push(done ? '## Ontwerpbesluiten' : '## Open ontwerpvragen', '')
    const section = qs.filter((q) => Boolean(q.answer) === done)
    if (!section.length) lines.push('Geen.', '')
    for (const q of section) {
      lines.push(`- **${titleOf(p, q.owner)}** · ${q.text}`)
      if (q.reason) lines.push('  - Toelichting · ' + q.reason.replaceAll('\n', '\n    '))
      if (q.answer) lines.push('  - ' + q.answer.replaceAll('\n', '\n    '))
    }
    lines.push('')
  }
  lines.push(
    '## Technisch ontwerp (concept)',
    '',
    'Directe koppelingen vereisen verwerking in dezelfde stap. Losse koppelingen kunnen apart worden verwerkt.',
    '',
  )
  for (const f of p.features) {
    lines.push(
      `### ${f.name} → ${f.component || 'Component te bepalen'}`,
      '',
      '- Gegevens · ' + (f.data || 'Te bepalen'),
      '- Interface · ' + (f.contract || 'Te bepalen'),
    )
    if (f.implementation) lines.push('- Werking · ' + f.implementation.replaceAll('\n', '\n  '))
    for (const source of f.sources || []) lines.push('- Broncode · `' + source + '`')
    for (const l of p.links.filter((l) => l.from === f.id)) {
      const target = p.features.find((n) => n.id === l.to)!
      lines.push(
        `- ${labelOf(l)} → ${target.component || target.name} · ${l.label}` +
          (l.kind === 'loose'
            ? ' (bepaal het bericht en de afhandeling bij fouten)'
            : ' (bepaal de respons en het gedrag bij uitval)'),
      )
    }
    lines.push('')
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n')
}
