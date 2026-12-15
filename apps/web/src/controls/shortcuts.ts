export const modifierKey = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'

export function hasCommandModifier(event: KeyboardEvent) {
  return (event.ctrlKey || event.metaKey) && !event.altKey && !event.isComposing
}

export function isTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  return target?.isContentEditable || !!target?.closest?.('input,textarea,select')
}
