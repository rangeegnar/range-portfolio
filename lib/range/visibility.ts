import type {Pull} from './data'
import type {Snapshot} from './sync'

export type VisiblePull = Pull & {status: 'open' | 'merged'}

// Keep the GitHub cache intact. Filter before grouping, counting or rendering,
// including when the input is a stale snapshot from an earlier release.
export function visibleSnapshot(snapshot: Snapshot) {
  const data = snapshot.pulls.data.filter((p): p is VisiblePull =>
    p.status === 'open' || p.status === 'merged')
  return {...snapshot, pulls: {...snapshot.pulls, data}}
}
