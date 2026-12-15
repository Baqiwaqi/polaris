import { featureTags, labelOf, titleOf, type Project } from '#design/project.ts'

export function markdown(p: Project) {
  const lines = [`# ${p.name}`, '', '## Features', '']
  for (const f of p.features) {
    lines.push(`### ${f.name} · ${f.group}`, '', f.purpose || 'No description yet.', '')
    const tags = featureTags(f.data)
    if (tags.length) {
      lines.push('- Tags · ' + tags.join(', '))
    }
    for (const l of p.links.filter((l) => l.from === f.id)) {
      lines.push(
        `- ${f.name} → ${titleOf(p, l.to)} · ${l.label} (${labelOf(l).toLowerCase()})${l.note ? ' — ' + l.note : ''}`,
      )
    }
    lines.push('')
  }
  return (
    lines
      .join('\n')
      .replaceAll(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}
