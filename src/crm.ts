import template from '../ontwerpen/crm.json' with { type: 'json' }
import { validateProject } from './model.ts'

// A fresh copy of the bundled example. The actual file is only written after opening it.
export function crm() {
  return validateProject(structuredClone(template))
}
