import nkzw from '@nkzw/oxlint-config'
import { defineConfig, type OxlintOverride } from 'oxlint'

const aliasesOnly = {
  group: ['./**', '../**'],
  message: 'Use a package.json alias such as #design/project.ts, even within the same folder.',
}

function domain(name: string, ...dependencies: Array<string>): OxlintOverride {
  const allowed = [name, ...dependencies].map((domain) => '#' + domain)
  const domainImports = {
    group: ['#*/**', ...allowed.map((alias) => `!${alias}/**`)],
    message: `Imports in ${name} may use ${allowed.join(', ')}.`,
  }
  return {
    files: [`apps/web/src/${name}/**`],
    rules: {
      'no-restricted-imports': ['error', { patterns: [aliasesOnly, domainImports] }],
    },
  }
}

export default defineConfig({
  extends: [nkzw],
  env: nkzw.env,
  ignorePatterns: ['apps/web/src/routeTree.gen.ts'],
  rules: {
    'import/no-cycle': 'error',
    'import/no-absolute-path': 'error',
    'no-restricted-imports': ['error', { patterns: [aliasesOnly] }],
    'typescript/no-deprecated': 'error',
    'vitest/valid-expect': ['error', { maxArgs: 2 }],
  },
  overrides: [
    domain('shared'),
    domain('controls'),
    domain('design', 'controls', 'shared'),
    domain('map', 'design', 'controls', 'shared'),
    domain('review', 'design', 'shared'),
    domain('documents', 'design', 'review', 'examples', 'shared'),
  ],
})
