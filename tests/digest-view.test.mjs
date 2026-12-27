import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Site} from '../components/range/site.tsx'
import {pullSummary} from '../components/range/content.ts'
import {findPulls} from '../components/range/filters.ts'
import {indexNote} from '../components/range/note-index.ts'

const seed=JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url)))
const render=(page,lang='zh',initial=seed)=>renderToStaticMarkup(createElement(Site,{page,lang,initial}))
test('the homepage surfaces three recent original notes instead of a fixed old subset',()=>{
  const docs=seed.notes.data.filter(row=>!row.translation).map(row=>indexNote(row))
  const latest=docs.sort((a,b)=>b.day.localeCompare(a.day)).slice(0,3)
  const html=render('home')
  assert.deepEqual([...html.matchAll(/data-note="([^"]+)"/g)].map(m=>m[1]),latest.map(x=>x.path))
  assert.equal((html.match(/data-note=/g)||[]).length,3)
})
test('a date is typeset once per day in each language, without losing entries or changing PR state',()=>{
  for(const lang of ['zh','en']){
    for(const page of ['notes','contributions']){
      const html=render(page,lang)
      const days=[...html.matchAll(/<time dateTime="([0-9-]+)"/gi)].map(m=>m[1])
      assert.ok(days.length>1)
      assert.equal(new Set(days).size,days.length)
      assert.ok(html.includes('class="view-switch"'))
      assert.ok(html.includes('aria-expanded="true"'))
      assert.ok(html.includes(lang==='zh'?'aria-label="收起摘要"':'aria-label="Hide summaries"'))
      assert.equal((html.match(page==='notes'?/data-note=/g:/data-pr=/g)||[]).length,page==='notes'?seed.notes.data.length:seed.pulls.data.length)
    }
  }
})
test('manual and generated summaries have the same bilingual search and closed-PR rules',()=>{
  const p=seed.pulls.data.find(v=>v.number===3859)
  const manual=seed.pulls.data.find(v=>v.number===9216)
  assert.match(pullSummary(p,'zh'),/sync.Pool/)
  assert.match(pullSummary(manual,'en'),/event stream/i)
  assert.equal(pullSummary({...p,status:'closed'},'en'),'')
  assert.equal(pullSummary({...manual,status:'closed'},'zh'),'')
  assert.equal(findPulls(seed.pulls.data,'sync.Pool')[0].number,3859)
  assert.equal(findPulls(seed.pulls.data,'event stream 9216')[0].number,9216)
  assert.equal(pullSummary({...p,repo:'ray-project/ray'},'zh'),'')
})
