import type { Project } from '#design/project.ts'
import { validateProject } from '#design/validation.ts'
import { crm, polaris } from '#documents/examples.ts'
import type { DocumentState } from '#documents/types.ts'

export function hasChanges(doc: DocumentState) {
  return doc.saved !== doc.project && JSON.stringify(doc.saved) !== JSON.stringify(doc.project)
}

export function initialDocuments(legacy: string | null) {
  const docs: Array<DocumentState> = []
  function add(project: Project, label: string) {
    docs.push({ key: docs.length, project, saved: project, label })
  }
  add(crm(), 'Example')
  add(polaris(), 'Example')
  if (!legacy) {
    return docs
  }

  let old
  try {
    old = JSON.parse(legacy)
  } catch {
    return docs
  }
  if (!Array.isArray(old?.projects)) {
    return docs
  }
  const firstRecovered = docs.length
  for (const entry of old.projects) {
    try {
      add(validateProject(entry), 'Previous version')
    } catch {
      continue
    }
  }
  const last = docs.find((d) => d.key >= firstRecovered && d.project.id === old.active)
  return last ? [last, ...docs.filter((d) => d !== last)] : docs
}
