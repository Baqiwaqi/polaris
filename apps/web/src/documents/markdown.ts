import { labelOf, titleOf, type Project } from '#design/project.ts'
import { questionsFor } from '#review/questions.ts'

export function markdown(p: Project) {
  const qs = questionsFor(p)
  const lines = [`# ${p.name}`, '', '## Functional design', '']
  for (const f of p.features) {
    lines.push(`### ${f.name} · ${f.group}`, '', f.purpose || 'No description yet.', '')
    for (const l of p.links.filter((l) => l.from === f.id)) {
      lines.push(
        `- ${f.name} → ${titleOf(p, l.to)} · ${l.label} (${labelOf(l).toLowerCase()})${l.note ? ' — ' + l.note : ''}`,
      )
    }
    lines.push('')
  }
  for (const done of [false, true]) {
    lines.push(done ? '## Design decisions' : '## Open design questions', '')
    const section = qs.filter((q) => Boolean(q.answer) === done)
    if (!section.length) {
      lines.push('None.', '')
    }
    for (const q of section) {
      lines.push(`- **${titleOf(p, q.owner)}** · ${q.text}`)
      if (q.reason) {
        lines.push('  - Context · ' + q.reason.replaceAll('\n', '\n    '))
      }
      if (q.answer) {
        lines.push('  - ' + q.answer.replaceAll('\n', '\n    '))
      }
    }
    lines.push('')
  }
  lines.push(
    '## Technical design (draft)',
    '',
    'A direct link requires both steps to finish together. A loose link lets the next step run independently.',
    '',
  )
  for (const f of p.features) {
    lines.push(
      `### ${f.name} → ${f.component || 'Component to be decided'}`,
      '',
      '- Data · ' + (f.data || 'To be decided'),
      '- Interface · ' + (f.contract || 'To be decided'),
    )
    if (f.implementation) {
      lines.push('- Implementation · ' + f.implementation.replaceAll('\n', '\n  '))
    }
    for (const source of f.sources || []) {
      lines.push('- Source · `' + source + '`')
    }
    for (const l of p.links.filter((l) => l.from === f.id)) {
      const target = p.features.find((n) => n.id === l.to)!
      lines.push(
        `- ${labelOf(l)} → ${target.component || target.name} · ${l.label}` +
          (l.kind === 'loose'
            ? ' (define the message and how to handle failures)'
            : ' (define the response and what happens during an outage)'),
      )
    }
    lines.push('')
  }
  return lines.join('\n').replaceAll(/\n{3,}/g, '\n\n')
}
