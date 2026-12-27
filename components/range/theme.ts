export type Theme = 'light' | 'dark'
export const themeKey = 'rangeegnar:range-portfolio:theme'
export const noScriptStyle = '.tools,.categories,.theme-toggle,.view-switch,.expand{display:none!important}'
const query = '(prefers-color-scheme: dark)'
const eventName = 'range:theme'

// Run synchronously in <head> on both hosts, before the stylesheet can paint.
// Only these two fixed choices from storage may reach the DOM.
export const themeScript = `(function(){var t;try{t=localStorage.getItem('${themeKey}')}catch(e){}
document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('${query}').matches?'dark':'light'})()`

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

let inMemory: Theme | undefined
export function setTheme(next: Theme) {
  document.documentElement.dataset.theme = next
  try {
    localStorage.setItem(themeKey, next)
    inMemory = undefined
  } catch { inMemory = next }
  window.dispatchEvent(new Event(eventName))
}

export function observeTheme(changed: () => void) {
  const media = window.matchMedia(query)
  function restore() {
    let choice: string | null = inMemory ?? null
    try { choice ??= localStorage.getItem(themeKey) } catch { /* private mode */ }
    document.documentElement.dataset.theme = choice === 'light' || choice === 'dark'
      ? choice : media.matches ? 'dark' : 'light'
    changed()
  }
  function onStorage(e: StorageEvent) {
    if (e.key === themeKey || e.key === null) {
      inMemory = undefined
      restore()
    }
  }
  restore()
  media.addEventListener('change', restore)
  window.addEventListener('storage', onStorage)
  window.addEventListener('pageshow', restore)
  window.addEventListener(eventName, changed)
  return () => {
    media.removeEventListener('change', restore)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener('pageshow', restore)
    window.removeEventListener(eventName, changed)
  }
}
