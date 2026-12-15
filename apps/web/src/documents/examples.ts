import { validateProject } from '#design/validation.ts'
import crmExample from '#examples/crm.json' with { type: 'json' }
import polarisExample from '#examples/polaris.json' with { type: 'json' }

export function crm() {
  return validateProject(structuredClone(crmExample))
}

export function polaris() {
  return validateProject(structuredClone(polarisExample))
}
