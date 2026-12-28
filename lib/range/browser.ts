import {extension, notebook, username, type Source} from './data'
import {githubSource} from './github'
import {createSync, type FetchSource, type Section, type Snapshot} from './sync'

type Options = {
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  clock?: () => number
  fetchSource?: FetchSource
}

// Project sites share their owner's origin. Ignore corrupt and out-of-scope entries.
const prefix = 'rangeegnar:range-portfolio:v1:'
function validRow(key: Source, row: Record<string, unknown>) {
  if (!row || typeof row.url !== 'string' || !row.url.startsWith('https://github.com/')) return false
  if (key === 'notes') {
    return row.url.startsWith(notebook + '/blob/') && typeof row.path === 'string' &&
      typeof row.topic === 'string' && typeof row.title === 'string' && typeof row.translation === 'boolean'
  }
  if (typeof row.repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(row.repo)) return false
  const url = 'https://github.com/' + row.repo
  if (key === 'projects') {
    return row.url === url && (row.repo.toLowerCase().startsWith(username + '/') || row.repo.toLowerCase() === extension) &&
      typeof row.name === 'string' && typeof row.key === 'string' && typeof row.description === 'string' &&
      typeof row.createdAt === 'string' && (!row.createdAt || Number.isFinite(Date.parse(row.createdAt)))
  }
  return Number.isSafeInteger(row.number) && row.url === url + '/pull/' + row.number &&
    typeof row.title === 'string' && typeof row.date === 'string' &&
    (row.status === 'merged' || row.status === 'open' || row.status === 'closed')
}

// A build timestamp is not the visitor's last check. Start the one-hour window
// on this browser's first request, while keeping the snapshot for offline use.
function fallback<T>(part: Section<T>): Section<T> {
  return {data: part.data, checkedAt: 0, retryAt: 0, warning: null}
}

export function createBrowserPortfolio(initial: Snapshot, options: Options = {}) {
  const clock = options.clock ?? Date.now
  const storage = () => options.storage ?? window.localStorage
  return createSync({
    initial: {
      projects: fallback(initial.projects),
      pulls: fallback(initial.pulls),
      notes: fallback(initial.notes),
    },
    clock,
    fetchSource: options.fetchSource ?? githubSource(),
    async read(key) {
      const raw = storage().getItem(prefix + key)
      if (!raw) return
      const entry: Snapshot[Source] = JSON.parse(raw)
      if (!entry || !Number.isFinite(entry.checkedAt) || entry.checkedAt < 0 || entry.checkedAt > clock() ||
          !Number.isFinite(entry.retryAt) || entry.retryAt < 0 || !Array.isArray(entry.data) ||
          (entry.etag !== undefined && typeof entry.etag !== 'string') ||
          (entry.warning !== null && entry.warning !== 'limited' && entry.warning !== 'unavailable') ||
          !entry.data.every(row => validRow(key, row))) return
      // Never roll back a newer publication to a stale cache from a past build.
      if (entry.checkedAt < initial[key].checkedAt) {
        if (entry.retryAt <= clock()) return
        return {data: initial[key].data, checkedAt: 0, retryAt: entry.retryAt, warning: entry.warning}
      }
      return entry
    },
    async write(key, entry) {
      storage().setItem(prefix + key, JSON.stringify(entry))
    },
  })
}

// Render cached content before doing network work. A second tab obtains the
// browser lock, re-reads the first tab's results and skips requests that aren't due.
export async function refreshInBrowser(initial: Snapshot, signal: AbortSignal, update: (s: Snapshot) => void) {
  const sync = createBrowserPortfolio(initial)
  const show = (s: Snapshot) => { if (!signal.aborted) update(s) }
  show(await sync.peek())
  if (signal.aborted) return
  const check = () => sync.refresh()
  let busy = false
  async function refresh() {
    if (busy || signal.aborted) return
    busy = true
    try {
      if (navigator.locks) {
        try {
          show(await navigator.locks.request(prefix + 'sync', {signal}, check))
          return
        } catch {
          if (signal.aborted) return
        }
      }
      show(await check())
    } finally {
      busy = false
    }
  }
  // Reuse the same per-section TTL on return, including a back/forward restore.
  // No timer or requests while the tab sits in the background.
  const resume = () => {
    if (document.visibilityState === 'visible') void refresh().catch(() => {})
  }
  window.addEventListener('pageshow', resume, {signal})
  window.addEventListener('focus', resume, {signal})
  document.addEventListener('visibilitychange', resume, {signal})
  await refresh()
}
