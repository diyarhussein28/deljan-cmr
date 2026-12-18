import { useEffect } from 'react'

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)
}

/** Global single-key shortcuts that stay quiet while typing or while a dialog is open. */
export function useHotkeys(map: Record<string, (e: KeyboardEvent) => void>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const combo = `${e.metaKey || e.ctrlKey ? 'mod+' : ''}${e.key.toLowerCase()}`
      const handler = map[combo]
      if (!handler) return
      if (combo !== 'mod+k' && (isTyping(e.target) || document.querySelector('dialog[open]'))) return
      e.preventDefault()
      handler(e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [map])
}
