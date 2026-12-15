import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Button } from '#shadcn/ui/button.tsx'

test('a domain can override a button color without losing the rest of the Polaris variant', () => {
  const html = renderToStaticMarkup(
    createElement(Button, { variant: 'outline', className: 'bg-secondary', disabled: true }, 'Save'),
  )
  expect(html).toContain('bg-secondary')
  expect(html).not.toContain('bg-background')
  expect(html).toContain('hover:bg-accent')
  expect(html).toContain('disabled=""')
})
