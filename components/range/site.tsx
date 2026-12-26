'use client'

import { Picture } from './picture'
import { pagesBase } from './paths'
import { Locale, useLocale } from './locale'
import { langTag, localPath, opposite, pages, pageNames, type PageName, type Language } from './routes'
import { refreshInBrowser } from '../../lib/range/browser'
import { useEffect, useRef, useState } from 'react'
import { notebook, publicPulls, profile, sources, username } from '../../lib/range/data'
import type { Snapshot } from '../../lib/range/sync'
import { visibleSnapshot } from '../../lib/range/visibility'
import { Icon } from './icons'
import { ThemeSwitch } from './theme-switch'
import { Home, Projects } from './publication'
import { Out } from './elements'
import { Contributions, Notes, NoteSample } from './archive'

function Header({page}: {page: PageName}) {
  const {lang, english, t, href} = useLocale()
  const to = opposite(lang)
  const alternate = localPath(pages[page].path, to)
  return <header>
    <a className="skip" href="#main">{t('跳到正文','Skip to content')}</a>
    <div className="toolbar">
      <nav aria-label={t('站内导航','Main navigation')}>
        {pageNames.map(key =>
          <a key={key} href={href(pages[key].path)} aria-current={key === page ? 'page' : undefined}>
            {english && key === 'contributions'
              ? <><span className="full-label">Contributions</span><span className="short-label">PRs</span></>
              : pages[key][lang]}
          </a>)}
      </nav>
      <div className="utilities">
        <a className="language-toggle" href={alternate} lang={langTag(to)} hrefLang={langTag(to)}
          aria-label={t('Switch to English (EN)','切换到中文')}
          onClick={e => { e.currentTarget.href = alternate + location.search + location.hash }}>
          {english ? '中文' : <><span className="full-label">English</span><span className="short-label">EN</span></>}
        </a>
        <ThemeSwitch/>
      </div>
    </div>
  </header>
}

function Profile() {
  const {t} = useLocale()
  return <aside aria-label={t('个人信息','Profile')}>
    <Out href={profile} className="portrait"><Picture loading="eager" className="avatar" src="/images/profile.jpg" width={170} height={170} alt={t('Range 的 GitHub 头像','Range on GitHub')}/></Out>
    <div className="identity">
      <h2>Range</h2>
      <div className="handle">@{username}</div>
      <p className="affiliation">
        <Out href="https://www.ecnu.edu.cn/">
          <Picture className="ecnu" src="/images/ecnu.png" width={20} height={20} alt="" loading="eager"/>
          {t('华东师范大学','East China Normal University')}
        </Out>
      </p>
    </div>
    <div className="profile-links">
      <Out href={profile}><Icon name="mark-github"/>GitHub</Out>
      <Out href={publicPulls}><Icon name="git-pull-request"/>{t('我提交的 PR','My PRs')}</Out>
      <Out href={notebook}><Icon name="book"/>range-study</Out>
    </div>
  </aside>
}

export function Site({page, initial, lang = 'zh'}: {page: PageName; initial: Snapshot; lang?: Language}) {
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
  return <Locale.Provider value={lang}>
    <div ref={root} data-sync={offline ? 'offline' : sources.some(key => data[key].warning) ? 'cached' : 'ok'}>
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
  </Locale.Provider>
}
