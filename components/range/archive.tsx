import { useState } from 'react'
import { sitePath } from './paths'
import { ChevronDown, Search } from 'lucide-react'
import type { Note } from '../../lib/range/data'
import type { VisiblePull as Pull } from '../../lib/range/visibility'
import { cleanPull, matchText } from './content'
import { indexNote } from './note-index'
import { Heading, repoName } from './publication'
import { PullStatus, StateIcon, pullLabels, status } from './icons'

function Find({id, query, change, hint}: {
  id: string; query: string; change: (query: string) => void; hint: string
}) {
  return <label className="search-field" htmlFor={id}>
    <Search size={19} aria-hidden="true" strokeWidth={1.55}/>
    <input id={id} type="search" aria-label={hint} autoComplete="off" value={query}
      placeholder={hint} onChange={e => change(e.currentTarget.value)}/>
  </label>
}

function Count({count, noun, active, reset}: {count: number; noun: string; active: boolean; reset: () => void}) {
  return <>
    {active && <div className="found">
      <span role="status" aria-live="polite">{count} {noun}</span>
      <button type="button" onClick={reset}>清除全部条件</button>
    </div>}
    {count === 0 && <p className="empty">{active ? '没有符合条件的记录，试试其他关键词或分类。' : '目前没有公开的记录。'}</p>}
  </>
}

function NoteRow({row, sample = false}: {row: ReturnType<typeof indexNote>; sample?: boolean}) {
  const Title = sample ? 'h3' : 'h2'
  return <article className="archive-row">
    {row.day ? <time dateTime={row.day} title={'更新于 ' + row.day}>{row.day}</time> : <span className="undated">—</span>}
    <div>
      <Title><a data-note={row.path} href={row.url} target="_blank" rel="noopener noreferrer">{row.title}{row.translation ? '（译文）' : ''}</a></Title>
      {row.description && <p>{row.description}</p>}
    </div>
  </article>
}

export function NoteSample({items}: {items: Note[]}) {
  if (!items.length) return null
  // The index puts selected study notes before translations. Missing notes drop out rather than leaving old links.
  return <section className="paper-section note-sample">
    <Heading>技术笔记</Heading>
    {items.slice(0, 3).map(item => <NoteRow key={item.path} row={indexNote(item)} sample/>)}
    <p className="more"><a href={sitePath('/notes')}>查看全部 {items.length} 篇笔记和译文 →</a></p>
  </section>
}

const all = '全部'
const translated = '译文'
export function Notes({items}: {items: Note[]}) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState(all)
  const rows = items.map(indexNote)
  const categories = [...new Set([all, ...rows.map(row => row.topic), translated])]
  const wanted = (row: Note, topic: string) => topic === all || (topic === translated ? row.translation : row.topic === topic)
  const found = rows.filter(row => wanted(row, tab) &&
    matchText(query, row.title, row.topic, row.description, row.path, row.translation ? '译文' : '笔记'))
    .sort((a, b) => (b.day || '9999').localeCompare(a.day || '9999'))
  return <section className="archive">
    <h1>技术笔记</h1>
    <div className="tools">
      <Find id="find-note" hint="搜索标题、摘要或主题" query={query} change={setQuery}/>
    </div>
    <div className="categories" role="group" aria-label="筛选笔记">
      {categories.map(topic => <button key={topic} type="button" data-topic={topic}
        aria-pressed={tab === topic} onClick={() => setTab(topic)}>
        {topic}<span className="count">{rows.filter(row => wanted(row, topic)).length}</span>
      </button>)}
    </div>
    <Count count={found.length} noun="篇文章" active={tab !== all || !!query}
      reset={() => {setQuery(''); setTab(all)}}/>
    {found.map(row => <NoteRow key={row.path} row={row}/> )}
  </section>
}

const states = {all: '全部', open: pullLabels.open, merged: pullLabels.merged}
type State = keyof typeof states
export function Contributions({items}: {items: Pull[]}) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<State>('all')
  const [selectedRepo, setRepo] = useState('')
  const repos = Array.from(new Set(items.map(p => p.repo)))
  // A refresh may close the last visible PR in the selected repository.
  const repo = repos.includes(selectedRepo) ? selectedRepo : ''
  const candidates = items.filter(p => (!repo || repo === p.repo) &&
    matchText(query, repoName(p.repo), p.repo, cleanPull(p), p.title, '#' + p.number, status(p)))
  const wanted = (p: Pull, state: State) => state === 'all' || p.status === state
  const found = candidates.filter(p => wanted(p, tab))
  return <section className="archive pr-list">
    <h1>开源贡献</h1>
    <div className="tools">
      <Find id="find-pr" hint="搜索改动、仓库或 PR 编号" query={query} change={setQuery}/>
      <label className="repo-filter" htmlFor="repo">
        <select id="repo" aria-label="按上游仓库筛选" value={repo} onChange={e => setRepo(e.currentTarget.value)}>
          <option value="">全部仓库</option>
          {repos.map(value => <option key={value} value={value}>{repoName(value)}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={17}/>
      </label>
    </div>
    <div className="categories" role="group" aria-label="按 PR 状态筛选">
      {(Object.keys(states) as State[]).map(state => <button key={state} type="button" data-filter={state}
        aria-pressed={tab === state} onClick={() => setTab(state)}>
        {state !== 'all' && <StateIcon state={state}/>}{states[state]}<span className="count">{candidates.filter(row => wanted(row, state)).length}</span>
      </button>)}
    </div>
    <Count count={found.length} noun="个 PR" active={tab !== 'all' || !!query || !!repo}
      reset={() => {setQuery(''); setRepo(''); setTab('all')}}/>
    {found.map(p => <article key={p.url} className="archive-row">
      <time dateTime={p.date}>{p.date}</time>
      <div>
        <h2><a href={p.url} data-pr={p.number} data-repo={p.repo} data-status={p.status} title={p.title}
          target="_blank" rel="noopener noreferrer">{cleanPull(p)}</a></h2>
        <div className="record-info">
          <a href={'https://github.com/' + p.repo} target="_blank" rel="noopener noreferrer">{repoName(p.repo)}</a>
          <span>#{p.number}</span>
        </div>
      </div>
      <PullStatus pull={p}/>
    </article>)}
  </section>
}
