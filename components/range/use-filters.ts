import {useSyncExternalStore} from 'react'
import {readFilters, updateSearch} from './filters'

const changed = 'range:filters'
let transient: string | undefined

function subscribe(update: () => void) {
  function restore() { transient = undefined; update() }
  window.addEventListener(changed, update)
  window.addEventListener('popstate', restore)
  window.addEventListener('pageshow', restore)
  return () => {
    window.removeEventListener(changed, update)
    window.removeEventListener('popstate', restore)
    window.removeEventListener('pageshow', restore)
  }
}

const search = () => transient ?? window.location.search
const initial = () => ''

export function useFilters() {
  const filters = readFilters(useSyncExternalStore(subscribe, search, initial))
  function change(patch: Partial<typeof filters>) {
    const next = updateSearch(search(), patch)
    if (next === search()) return
    try {
      const url = location.pathname + next + location.hash
      // A repository / status selection is a useful Back step. A keystroke isn't.
      if (Object.keys(patch).length === 1 && 'q' in patch) history.replaceState(history.state, '', url)
      else history.pushState(history.state, '', url)
      transient = undefined
    } catch {
      // Browsers may restrict the history API or throttle very fast input.
      transient = next
    }
    window.dispatchEvent(new Event(changed))
  }
  const reset = () => change({q:'', repo:'', state:'all', topic:''})
  return {filters, change, reset}
}
