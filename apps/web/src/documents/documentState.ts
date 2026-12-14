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
  add(polaris(), 'Code walkthrough')
  if (!legacy) {
    return docs
  }

  // Keep the previous workspace readable until the user saves each project as JSON.
  try {
    const old = JSON.parse(legacy)
    if (!Array.isArray(old?.projects)) {
      return docs
    }
    for (const entry of old.projects) {
      try {
        add(validateProject(entry), 'Previous version')
      } catch {
        // A broken legacy entry should not hide the rest.
      }
    }
    const last = docs.find((d) => d.key > 1 && d.project.id === old.active)
    if (last) {
      return [last, ...docs.filter((d) => d !== last)]
    }
  } catch {
    // Invalid storage should not prevent opening the examples.
  }
  return docs
}
