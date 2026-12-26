'use client'

import { Picture } from './picture'
import { pagesBase, sitePath } from './paths'
import { refreshInBrowser } from '../../lib/range/browser'
import { useEffect, useRef, useState } from 'react'
import { notebook, publicPulls, profile, sources, username } from '../../lib/range/data'
import type { Snapshot } from '../../lib/range/sync'
import { visibleSnapshot } from '../../lib/range/visibility'
import { Icon } from './icons'
import { ThemeSwitch } from './theme-switch'
import { Home, Out, pages, Projects, type PageName } from './publication'
import { Contributions, Notes, NoteSample } from './archive'

function Header({page}: {page: PageName}) {
  return <header>
    <a className="skip" href="#main">跳到正文</a>
    <div className="toolbar">
      <nav aria-label="站内导航">
        {(Object.keys(pages) as PageName[]).map(key =>
          <a key={key} href={sitePath(pages[key][0])} aria-current={key === page ? 'page' : undefined}>{pages[key][1]}</a>)}
      </nav>
      <div className="utilities"><ThemeSwitch/></div>
    </div>
  </header>
}

function Profile() {
  return <aside aria-label="个人信息">
    <Out href={profile} className="portrait"><Picture loading="eager" className="avatar" src="/images/profile.jpg" width={170} height={170} alt="Range 的 GitHub 头像"/></Out>
    <div className="identity">
      <h2>Range</h2>
      <div className="handle">@{username}</div>
      <p className="affiliation">
        <Out href="https://www.ecnu.edu.cn/">
          <Picture className="ecnu" src="/images/ecnu.png" width={20} height={20} alt="" loading="eager"/>
          华东师范大学
        </Out>
      </p>
    </div>
    <div className="profile-links">
      <Out href={profile}><Icon name="mark-github"/>GitHub</Out>
      <Out href={publicPulls}><Icon name="git-pull-request"/>我提交的 PR</Out>
      <Out href={notebook}><Icon name="book"/>range-study</Out>
    </div>
  </aside>
}

export function Site({page, initial}: {page: PageName; initial: Snapshot}) {
  const [data, setData] = useState(() => visibleSnapshot(initial))
  const root = useRef<HTMLDivElement>(null)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    if (root.current) root.current.dataset.ready = 'true'
    if (pagesBase) {
      refreshInBrowser(initial, controller.signal, snapshot => setData(visibleSnapshot(snapshot)))
        .catch(() => { if (!controller.signal.aborted) setOffline(true) })
      return () => controller.abort()
    }
    // The Next.js build keeps the original server-side cache.
    fetch('/api/portfolio', {signal: controller.signal, cache: 'no-store'})
      .then(async res => {
        if (!res.ok) throw Error('missing snapshot')
        const snapshot: Snapshot = await res.json()
        if (!sources.every(key => Array.isArray(snapshot[key]?.data) && Number.isFinite(snapshot[key]?.checkedAt))) {
          throw Error('incomplete snapshot')
        }
        if (!controller.signal.aborted) setData(visibleSnapshot(snapshot))
      }).catch(() => {if (!controller.signal.aborted) setOffline(true)})
    return () => controller.abort()
  }, [initial])
  const collection = {projects: data.projects.data, pulls: data.pulls.data}
  return <div ref={root} data-sync={offline ? 'offline' : sources.some(key => data[key].warning) ? 'cached' : 'ok'}>
    <Header page={page}/>
    <div className="shell">
      <Profile/>
      <main id="main">
        {page === 'home' && <><Home {...collection}/><NoteSample items={data.notes.data}/></>}
        {page === 'projects' && <Projects {...collection}/>}
        {page === 'contributions' && <Contributions items={data.pulls.data}/>}
        {page === 'notes' && <Notes items={data.notes.data}/>}
      </main>
    </div>
  </div>
}
