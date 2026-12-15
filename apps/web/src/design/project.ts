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
  sources?: Array<string>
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
  features: Array<Feature>
  links: Array<Link>
  questions: Array<Question>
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
export const labelOf = (l: Link) => (l.kind === 'direct' ? 'Direct' : 'Loose')
export const adjacent = (p: Project, id: string) => p.links.filter((l) => l.from === id || l.to === id)
export const between = (p: Project, a: string, b: string) =>
  p.links.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a))
export const key = (s: string) => s.trim().toLocaleLowerCase('en')
export const hasFeaturePair = (p: Project) => p.features.length >= 2

export function replace<T extends { id: string }>(all: Array<T>, value: T) {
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
function detachQuestions(p: Project, linkId: string) {
  return p.questions.map((q) => (q.link === linkId ? { ...q, link: undefined } : q))
}

export function saveLink(p: Project, link: Link): Project {
  const previous = p.links.find((l) => l.id === link.id)
  const changedEndpoints = previous && (previous.from !== link.from || previous.to !== link.to)
  return {
    ...p,
    links: replace(p.links, link),
    questions: changedEndpoints ? detachQuestions(p, link.id) : p.questions,
  }
}

export function removeLink(p: Project, id: string): Project {
  return {
    ...p,
    links: p.links.filter((l) => l.id !== id),
    questions: detachQuestions(p, id),
  }
}
