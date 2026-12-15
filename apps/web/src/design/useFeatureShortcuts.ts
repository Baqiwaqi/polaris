import { useEffect, useEffectEvent } from 'react'
import { isTyping } from '#controls/shortcuts.ts'

export function useFeatureShortcuts({
  add,
  link,
  busy,
}: {
  add: () => void
  link: () => void
  busy: boolean
}) {
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const key = event.key.toLowerCase()
    if (
      (key !== 'n' && key !== 'l') ||
      busy ||
      event.defaultPrevented ||
      event.repeat ||
      event.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      isTyping(event) ||
      document.querySelector('[role="dialog"], [role="menu"]')
    ) {
      return
    }
    event.preventDefault()
    if (key === 'n') {
      add()
    } else {
      link()
    }
  })

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
