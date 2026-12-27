import type {Note} from '../../lib/range/data'
import type {VisiblePull} from '../../lib/range/visibility'
import {cleanPull, matchText, pullCaption, repoName} from './content'
import {status} from './icons'
import {indexNote} from './note-index'
import {pullCopy} from '../../lib/range/annotations'

export type State = 'all' | 'open' | 'merged'
type Filters = {q: string; repo: string; state: State; topic: string}

export function readFilters(search: string): Filters {
  const params = new URLSearchParams(search)
  const state = params.get('state')
  const repo = params.get('repo') || ''
  return {
    q: (params.get('q') || '').slice(0, 240),
    repo: /^[\w.-]+\/[\w.-]+$/.test(repo) ? repo : '',
    state: state === 'open' || state === 'merged' ? state : 'all',
    topic: params.get('topic') || '',
  }
}

export function updateSearch(search: string, patch: Partial<Filters>) {
  const params = new URLSearchParams(search)
  for (const [key, value] of Object.entries(patch)) {
    if (!value || (key === 'state' && value === 'all')) params.delete(key)
    else params.set(key,value)
  }
  const next = params.toString()
  return next ? '?' + next : ''
}

export const contributionPath = (repo: string, state: State = 'all') =>
  '/contributions' + updateSearch('',{repo,state})

const topicNames: Record<string,string> = {全部:'All', 译文:'Translations', 分布式系统:'Distributed systems', 笔记:'Notes'}
export const topicEnglish = (name: string) => Object.hasOwn(topicNames,name) ? topicNames[name] : name
export const topicKey = (name: string) => name === '全部' ? '' : topicEnglish(name).toLowerCase().replace(/\s+/g,'-')

// Keep matching independent of the current language. Search only public local
// records; a URL filter must never become part of a GitHub request.
export function findNotes(items: Note[], query: string) {
  if (!query.trim()) return items
  return items.filter(item => {
    const zh = indexNote(item)
    const en = indexNote(item,'en')
    return matchText(query, zh.title, en.title, zh.description, en.description, item.path,
      item.topic, topicEnglish(item.topic), item.translation ? '译文 translation' : '笔记 note')
  })
}

export function findPulls(items: VisiblePull[], query: string, selectedRepo = '') {
  const repo = items.some(p => p.repo === selectedRepo) ? selectedRepo : ''
  return items.filter(p => (!repo || p.repo === repo) && matchText(query,repoName(p.repo),p.repo,
    cleanPull(p),cleanPull(p,'en'),pullCaption(p),pullCaption(p,'en'),p.title,'#' + p.number,
    status(p),status(p,'en'),pullCopy(p)?.zh.summary || '',pullCopy(p)?.en.summary || ''))
}
