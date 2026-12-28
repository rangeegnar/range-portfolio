import {appendFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

const hour = 60 * 60 * 1000

// A skipped probe is a green workflow too. Count only a real successful sync,
// including one that found no changes and therefore skipped the Pages deploy.
export async function refreshDue(event, get, now = Date.now()) {
  if (event !== 'schedule') return true
  const cutoff = now - hour
  const history = await get('/actions/workflows/portfolio.yml/runs?branch=main&status=success&per_page=20')
  if (!Array.isArray(history?.workflow_runs)) throw Error('Invalid workflow history')
  for (const run of history.workflow_runs) {
    if (run.conclusion !== 'success' || run.head_branch !== 'main' || Date.parse(run.updated_at) <= cutoff) continue
    if (!Number.isSafeInteger(run.id)) throw Error('Invalid workflow run')
    const {jobs} = await get('/actions/runs/' + run.id + '/jobs?per_page=20')
    if (!Array.isArray(jobs)) throw Error('Invalid job history')
    const build = jobs.find(job => job.name === 'build' && job.conclusion === 'success')
    const sync = build?.steps?.find(step => step.name === 'Summarize changed entries')
    if (sync?.conclusion === 'success' && Date.parse(sync.completed_at) > cutoff) return false
  }
  return true
}

export async function githubHistory(path) {
  const response = await fetch('https://api.github.com/repos/rangeegnar/range-portfolio' + path, {
    headers: {Accept:'application/vnd.github+json', Authorization:'Bearer ' + process.env.GH_TOKEN},
    redirect:'error', signal:AbortSignal.timeout(15000),
  })
  if (!response.ok) throw Error('Workflow history HTTP ' + response.status)
  return response.json()
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const due = await refreshDue(process.env.GITHUB_EVENT_NAME, githubHistory)
  await appendFile(process.env.GITHUB_OUTPUT, 'due=' + due + '\n')
  console.log(due ? 'Portfolio refresh due.' : 'Already synced in the last hour; skipping build and model.')
}
