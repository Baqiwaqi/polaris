import {
  between,
  key,
  replace,
  saveLink,
  type Feature,
  type Link,
  type Project,
  type Question,
} from '#design/project.ts'

const pair = (a: string, b: string) =>
  [a, b]
    .sort()
    .map((id) => id.replaceAll('%', '%25').replaceAll(':', '%3A'))
    .join(':')

// A saved decision freezes the question that was actually asked. Unsaved prompts are
// recomputed from the current model, so suggestions can disappear after editing.
export function questionsFor(p: Project): Array<Question> {
  if (p.suggestions === false) {
    return p.questions
  }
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
        text: `Does ${f.name} need to wait for ${t.name}, or can the next step happen later?`,
        reason: `A direct link connects ${f.group} to ${t.group}. What happens to the user if the next step is unavailable?`,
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
      if (f.id === t.id || occupied.has(id)) {
        continue
      }
      const [owner, other] = connected.has(t.id) && !connected.has(f.id) ? [f.id, t.id] : [t.id, f.id]
      suggest({
        id: 'data:' + id + ':' + term,
        owner,
        other,
        text: `Should ${t.name} and ${f.name} share the “${field}” field?`,
        reason: 'Both features use this field without a link between them. Which feature owns changes to it?',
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
        text: `Can ${f.name} work on its own, or does it need data from another feature?`,
        reason: 'This feature has no links yet.',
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
  if (link && (action === 'direct' || action === 'loose')) {
    updated = saveLink(p, { ...link, kind: action })
  }
  if (action === 'connect' && added && !between(p, added.from, added.to)) {
    updated = saveLink(p, added)
    value = { ...value, link: added.id, other: added.to }
  }
  return { ...updated, questions: replace(updated.questions, value) }
}

export function isSuggestedQuestion(q: Question) {
  return /^(alone|direct|data):/.test(q.id)
}

export function withdrawDecision(p: Project, q: Question): Project {
  const questions = p.questions.filter((item) => item.id !== q.id)
  // Only manual questions stay on file. Suggestions are derived from the current design.
  if (!isSuggestedQuestion(q)) {
    questions.push({ ...q, answer: undefined })
  }
  return { ...p, questions }
}
