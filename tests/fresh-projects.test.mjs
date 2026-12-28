import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {projects} from '../lib/range/data.ts'
import {Site} from '../components/range/site.tsx'
import {githubSource} from '../lib/range/github.ts'
import {createBrowserPortfolio} from '../lib/range/browser.ts'

const seed=JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url)))
const suite='deer-flow/deerflow-extension-knowledge-suite'
const repo=(name,created_at,changes={})=>({
  full_name:name.includes('/')?name:'rangeegnar/'+name,description:'Public '+name,
  fork:false,private:false,created_at,...changes,
})
const rows=[
  repo('aaa','2026-11-01T08:00:00Z',{pushed_at:'2027-03-01T00:00:00Z'}),
  repo('zz-latest','2026-12-28T04:56:59Z'),repo('second','2026-12-28T02:42:29Z'),
  repo(suite,'2026-01-01T00:00:00Z'),
  repo('range-portfolio','2026-12-29T00:00:00Z'),repo('range-study','2026-12-29T01:00:00Z'),
  repo('fork','2027-02-01T00:00:00Z',{fork:true}),repo('private','2027-02-01T00:00:00Z',{private:true}),
  repo('retired','2026-12-29T03:00:00Z',{archived:true}),
]
const render=(input,lang='zh',page='home')=>renderToStaticMarkup(createElement(Site,{
  page,lang,initial:{...seed,projects:{...seed.projects,data:projects(input)}},
}))
const ids=html=>[...html.matchAll(/ data-project="([^"]+)"/g)].map(m=>m[1])

test('pin WeKnora, then show the two newest personal projects by creation time even before the model runs',()=>{
  for(const locale of ['zh','en']){
    const h=render(rows,locale)
    assert.deepEqual(ids(h),['suite','zz-latest','second'])
    assert.deepEqual(ids(render(rows,locale,'projects')).slice(0,3),['suite','zz-latest','second'])
    assert.ok(h.includes('https://github.com/rangeegnar/zz-latest'))
    assert.ok(h.includes('Public second'))
    assert.ok(h.indexOf('WeKnora Knowledge Suite')<h.indexOf('data-project="zz-latest"'))
    assert.ok(h.indexOf('data-project="second"')<h.indexOf('class="paper-section note-sample"'))
    assert.doesNotMatch(h,/rangeegnar\/(?:private|fork|retired)"/)
  }
})

test('without the featured repository, the section and unsummarized repos still render',()=>{
  const h=render([repo('new-one','2026-12-28T07:00:00Z',{description:null})])
  assert.match(h,/id="personal-projects"/)
  assert.ok(h.includes('href="https://github.com/rangeegnar/new-one"'))
  assert.deepEqual(ids(h),['new-one'])
  assert.doesNotMatch(h,/WeKnora Knowledge Suite/)
  assert.doesNotMatch(render([]),/id="personal-projects"/)
})

test('the owner list survives a transient error on the separate organization lookup',async()=>{
  const fetchSource=githubSource(async url=>url.endsWith('/'+suite)
    ?new Response('',{status:503}):Response.json(rows.filter(x=>x.full_name!==suite)))
  const result=await fetchSource('projects',seed.projects)
  assert.deepEqual(result.data.slice(0,3).map(p=>p.key),['suite','zz-latest','second'])
  // CI has no previous section; refuse to publish an incomplete global snapshot.
  await assert.rejects(fetchSource('projects',{data:[]}))
})

test('a confirmed withdrawal cannot resurrect a cached organization item',async()=>{
  for(const response of [new Response('',{status:404}),new Response('',{status:410}),Response.json({...rows[3],private:true})]){
    const fetchSource=githubSource(async url=>url.endsWith('/'+suite)?response:Response.json([rows[1]]))
    const result=await fetchSource('projects',seed.projects)
    assert.deepEqual(result.data.map(p=>p.key),['zz-latest'])
  }
})

test('legacy browser rows without the sorting field cannot roll back a new project release',async()=>{
  const now=Date.now()+1000
  const current=structuredClone(seed)
  current.projects.data=projects(rows)
  const old={...current.projects,checkedAt:now-1,data:current.projects.data.slice(0,1).map(p=>{
    const copy={...p};delete copy.createdAt;return copy
  })}
  const store={getItem:key=>key.endsWith(':projects')?JSON.stringify(old):null,setItem(){}}
  const result=await createBrowserPortfolio(current,{clock:()=>now,storage:store}).peek()
  assert.deepEqual(result.projects.data,current.projects.data)
})
