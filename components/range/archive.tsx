import { useRef } from 'react'
import { useLocale } from './locale'
import { ChevronDown, Search, X } from 'lucide-react'
import type { Note } from '../../lib/range/data'
import type { VisiblePull as Pull } from '../../lib/range/visibility'
import { cleanPull, pullSummary, repoName } from './content'
import { ArchiveTitle, Journal } from './journal'
import { RepositoryLogo } from './repository-logo'
import { findNotes, findPulls, topicEnglish, topicKey, type State } from './filters'
import { useFilters } from './use-filters'
import { indexNote } from './note-index'
import { Heading } from './elements'
import { PullStatus, StateIcon, pullLabels, englishLabels } from './icons'

function Find({id, query, change, hint}: {
  id: string; query: string; change: (query: string) => void; hint: string
}) {
  const {t} = useLocale()
  const input = useRef<HTMLInputElement>(null)
  return <div className="search-field">
    <Search size={19} aria-hidden="true" strokeWidth={1.65}/>
    <input ref={input} id={id} type="search" aria-label={hint} autoComplete="off"
      maxLength={240} value={query} placeholder={hint} onChange={e => change(e.currentTarget.value)}
      onKeyDown={e => {
        if (e.key === 'Escape' && !e.nativeEvent.isComposing && query) {
          e.preventDefault()
          change('')
        }
      }}/>
    {query && <button className="clear-query" type="button" aria-label={t('清除搜索','Clear search')}
      onClick={() => {change(''); input.current?.focus()}}>
      <X size={17} aria-hidden="true"/>
    </button>}
  </div>
}

function Count({count, noun, active, reset}: {count: number; noun: string; active: boolean; reset: () => void}) {
  const {english, t} = useLocale()
  const label = english ? noun + (count === 1 ? '' : 's') : noun
  return <>
    {active && <div className="found">
      <span role="status" aria-live="polite">{count} {label}</span>
      <button type="button" onClick={reset}>{t('清除全部条件','Clear filters')}</button>
    </div>}
    {count === 0 && <p className="empty">{active ? t('没有符合条件的记录，试试其他关键词或分类。','No matches. Try another search or filter.') : t('目前没有公开的记录。','No public entries yet.')}</p>}
  </>
}

function NoteRow({row, sample = false}: {row: ReturnType<typeof indexNote>; sample?: boolean}) {
  const {t, href} = useLocale()
  const Title = sample ? 'h3' : 'h2'
  return <article className="archive-row">
    <div>
      <div className="note-line"><Title><a data-note={row.path} href={row.url} target="_blank" rel="noopener noreferrer">{row.title}{row.translation ? t('（译文）',' (Chinese translation)') : ''}</a></Title>
        {sample && <a className="topic-link" href={href('/notes?topic='+encodeURIComponent(topicKey(row.topic)))}>
          {t(row.topic,topicEnglish(row.topic))}
        </a>}
      </div>
      {row.description && <p>{row.description}</p>}
    </div>
  </article>
}

export function NoteSample({items}: {items: Note[]}) {
  const {lang, t} = useLocale()
  if (!items.length) return null
  const rows=items.map(item=>indexNote(item,lang)).sort((a,b)=>
    Number(a.translation)-Number(b.translation)||(b.day||'9999').localeCompare(a.day||'9999')).slice(0,3)
  return <section className="paper-section note-sample">
    <Heading more={{path:'/notes', label:t('全部 ' + items.length + ' 篇','All ' + items.length + (items.length === 1 ? ' note' : ' notes'))}}>
      {t('技术笔记','Technical notes')}
    </Heading>
    <Journal items={rows} day={row=>row.day}>{row=><NoteRow key={row.path} row={row} sample/>}</Journal>
  </section>
}

const all = '全部'
const translated = '译文'
export function Notes({items}: {items: Note[]}) {
  const {lang, t} = useLocale()
  const {filters, change, reset} = useFilters()
  const categories = [...new Set([all, ...items.map(row => row.topic), translated])]
  const tab = categories.find(topic => topicKey(topic) === filters.topic) || all
  const rows = findNotes(items, filters.q).map(item => indexNote(item,lang))
  const wanted = (row: Note, topic: string) => topic === all || (topic === translated ? row.translation : row.topic === topic)
  const count = (topic: string) => rows.filter(row => wanted(row, topic)).length
  const found = rows.filter(row => wanted(row, tab))
    .sort((a, b) => (b.day || '9999').localeCompare(a.day || '9999'))
  return <section className="archive">
    <ArchiveTitle>{t('技术笔记','Technical notes')}</ArchiveTitle>
    <div className="tools">
      <Find id="find-note" hint={t('搜索标题、摘要或主题','Search titles, summaries or topics')}
        query={filters.q} change={q => change({q})}/>
      <label className="repo-filter topic-filter" htmlFor="topic">
        <select id="topic" aria-label={t('按主题筛选','Filter by topic')} value={topicKey(tab)}
          onChange={e => change({topic:e.currentTarget.value})}>
          {categories.map(topic => <option key={topic} value={topicKey(topic)}>
            {t(topic, topicEnglish(topic))} ({count(topic)})
          </option>)}
        </select>
        <ChevronDown aria-hidden="true" size={17}/>
      </label>
    </div>
    <div className="categories note-topics" role="group" aria-label={t('筛选笔记','Filter notes')}>
      {categories.map(topic => <button key={topic} type="button" data-topic={topic}
        aria-pressed={tab === topic} onClick={() => change({topic:topicKey(topic)})}>
        {t(topic,topicEnglish(topic))}<span className="count">{count(topic)}</span>
      </button>)}
    </div>
    <Count count={found.length} noun={t('篇文章','note')} active={tab !== all || !!filters.q} reset={reset}/>
    <Journal items={found} day={row=>row.day}>{row=><NoteRow key={row.path} row={row}/>}</Journal>
  </section>
}

const states = {all: '全部', open: pullLabels.open, merged: pullLabels.merged}
export function Contributions({items}: {items: Pull[]}) {
  const {lang, t} = useLocale()
  const {filters, change, reset} = useFilters()
  const {state:tab, q:query, repo:selectedRepo} = filters
  const repos = Array.from(new Set(items.map(p => p.repo)))
  // A refresh may close the last visible PR in the selected repository.
  const repo = repos.includes(selectedRepo) ? selectedRepo : ''
  const candidates = findPulls(items,query,repo)
  const wanted = (p: Pull, state: State) => state === 'all' || p.status === state
  const found = candidates.filter(p => wanted(p, tab))
  return <section className="archive pr-list">
    <ArchiveTitle>{t('开源贡献','Open source contributions')}</ArchiveTitle>
    <div className="tools">
      <Find id="find-pr" hint={t('搜索改动、仓库或 PR 编号','Search by change, repository or PR number')}
        query={query} change={q => change({q})}/>
      <label className="repo-filter" htmlFor="repo">
        <select id="repo" aria-label={t('按上游仓库筛选','Filter by repository')} value={repo} onChange={e => change({repo:e.currentTarget.value})}>
          <option value="">{t('全部仓库','All repositories')}</option>
          {repos.map(value => <option key={value} value={value}>{repoName(value)}</option>)}
        </select>
        <ChevronDown aria-hidden="true" size={17}/>
      </label>
    </div>
    <div className="categories" role="group" aria-label={t('按 PR 状态筛选','Filter by PR status')}>
      {(Object.keys(states) as State[]).map(state => <button key={state} type="button" data-filter={state}
        aria-pressed={tab === state} onClick={() => change({state})}>
        {state !== 'all' && <StateIcon state={state}/>}{t(states[state], state === 'all' ? 'All' : englishLabels[state])}<span className="count">{candidates.filter(row => wanted(row, state)).length}</span>
      </button>)}
    </div>
    <Count count={found.length} noun={t('个 PR','PR')} active={tab !== 'all' || !!query || !!repo}
      reset={reset}/>
    <Journal items={found} day={p=>p.date}>{p => <article key={p.url} className="archive-row">
      <div>
        <h2><a href={p.url} data-pr={p.number} data-repo={p.repo} data-status={p.status} title={p.title}
          target="_blank" rel="noopener noreferrer">{cleanPull(p,lang)}</a></h2>
        {pullSummary(p,lang) && <p className="pr-abstract">{pullSummary(p,lang)}</p>}
        <div className="record-info">
          <a className="repo-link" href={'https://github.com/' + p.repo} target="_blank" rel="noopener noreferrer">
            <RepositoryLogo repo={p.repo} compact/>
          </a>
          <a className="pr-number" href={p.url} target="_blank" rel="noopener noreferrer"
            aria-label={repoName(p.repo) + ' #' + p.number}>#{p.number}</a>
          <PullStatus pull={p}/>
        </div>
      </div>
    </article>}</Journal>
  </section>
}
