import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createRequire} from 'node:module'
import {visibleSnapshot} from '../lib/range/visibility.ts'

// Load Next's CommonJS image component through its native module entry in Node.
const {Site} = createRequire(import.meta.url)('../components/range/site.tsx')
const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json', import.meta.url), 'utf8'))
// Exercise stale and newly closed rows even when the bundled public seed has none.
const sample = {
  repo: 'bytedance/deer-flow', number: 123456, title: 'Example change', draft: false,
  url: 'https://github.com/bytedance/deer-flow/pull/123456', status: 'open', date: '2026-01-01',
}
for (const repo of [sample.repo, 'example/closed-only']) {
  seed.pulls.data.push({...sample, repo, status: 'closed', url: 'https://github.com/' + repo + '/pull/' + sample.number})
}
const render = (page, initial = seed) => renderToStaticMarkup(createElement(Site, {page, initial}))
const changed = (status, draft = false) => ({
  ...seed, pulls: {...seed.pulls, data: [{...sample, status, draft}]},
})

test('the portfolio view filters the response without rewriting cached data or freshness', () => {
  const raw = structuredClone(seed)
  const view = visibleSnapshot(raw)
  assert.deepEqual(view.pulls.data, seed.pulls.data.filter(p => p.status !== 'closed'))
  assert.deepEqual(raw, seed)
  assert.equal(view.pulls.checkedAt, raw.pulls.checkedAt)
  assert.equal(view.pulls.etag, raw.pulls.etag)
  assert.equal(view.notes, raw.notes)
  assert.equal(view.projects, raw.projects)
  assert.deepEqual(visibleSnapshot(view), view)
})

test('projects and home put open source first, and list the suite once as a personal project', () => {
  for (const page of ['projects', 'home']) {
    const html = render(page)
    const contributions = html.indexOf('id="contributions-title"')
    const personal = html.indexOf('id="personal-projects"')
    assert.ok(contributions > 0 && contributions < personal, page)
    assert.ok(html.indexOf('WeKnora Knowledge Suite') > personal)
    assert.equal((html.match(/WeKnora Knowledge Suite/g) || []).length, 1)
    assert.doesNotMatch(html, /智能体工具<\/h2>/)
  }
  const list = [...render('projects').matchAll(/data-project="([^"]+)"/g)].map(m => m[1])
  assert.equal(list[0], 'suite')
  assert.deepEqual(list, seed.projects.data.map(item => item.key))
})

test('unmerged closures are absent from links, groups, counts, filters and repository choices', () => {
  const rows = seed.pulls.data.filter(p => p.status === 'merged' || p.status === 'open')
  for (const page of ['home', 'projects', 'contributions']) {
    const html = render(page)
    assert.doesNotMatch(html, /已关闭|data-(?:status|filter|group|state)="closed"|git-pull-request-closed/)
    for (const closed of seed.pulls.data.filter(p => p.status === 'closed')) {
      assert.ok(!html.includes(closed.url + '"'))
      if (!rows.some(row => row.repo === closed.repo)) assert.ok(!html.includes(closed.repo))
    }
    if (page === 'home') continue
    for (const visible of rows) assert.ok(html.includes(visible.url + '"'))
    assert.equal((html.match(page === 'projects' ? /class="pr-link"/g : /data-pr="/g) || []).length, rows.length)
  }
})

test('visibility follows state rather than the number; all-closed repos leave no empty section', () => {
  for (const page of ['projects', 'home', 'contributions']) {
    for (const [status, draft, marker] of [['open', false, 'open'], ['open', true, 'draft'], ['merged', false, 'merged']]) {
      const html = render(page, changed(status, draft))
      assert.ok(html.includes(sample.url + '"'))
      assert.ok(html.includes('data-state="' + marker + '"'))
    }
    const closed = render(page, changed('closed', true))
    assert.ok(!closed.includes(sample.url))
    assert.doesNotMatch(closed, /data-upstream=|data-pr=|id="contributions-title"|data-filter="closed"/)
    if (page !== 'contributions') assert.match(closed, /id="personal-projects"/)
  }
})
