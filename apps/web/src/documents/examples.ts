import { validateProject } from '#design/validation.ts'
import crmExample from '#examples/crm.json' with { type: 'json' }
import codeExample from '#examples/polaris.json' with { type: 'json' }

// Edits in an open document must leave the bundled examples untouched.
export function crm() {
  return validateProject(structuredClone(crmExample))
}

export function polaris() {
  return validateProject(structuredClone(codeExample))
}
