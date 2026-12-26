import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {githubSource} from '../lib/range/github.ts'
import {prQuery, publicPulls} from '../lib/range/data.ts'
import {indexNote} from '../components/range/note-index.ts'
import {cleanPull} from '../components/range/content.ts'

const seed=JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url),'utf8'))
const repo=(full_name)=>({full_name, fork:false, private:false})
const ok=(body,headers)=>Response.json(body,{headers})

test('all visitors can browse PRs without the private GitHub pulls dashboard',()=>{
  const url=new URL(publicPulls)
  assert.equal(url.origin,'https://github.com')
  assert.equal(url.pathname,'/search')
  assert.equal(url.searchParams.get('q'),prQuery)
  assert.equal(url.searchParams.get('type'),'pullrequests')
})

test('project import traverses owned pages; organization canonical repo wins; private/fork repos stay hidden',async()=>{
  const urls=[]
  const received=await githubSource(async url=>{
    urls.push(url)
    assert.equal(new URL(url).origin,'https://api.github.com')
    if(url.endsWith('page=1'))return ok([repo('rangeegnar/one'),repo('rangeegnar/deerflow-extension-knowledge-suite')],{Link:'<https://example.com/arbitrary>; rel="next"'})
    if(url.endsWith('page=2'))return ok([repo('rangeegnar/new-code'),{...repo('rangeegnar/tmp'),private:true},{...repo('rangeegnar/other'),fork:true}])
    return ok(repo('deer-flow/deerflow-extension-knowledge-suite'))
  })('projects',{})
  assert.equal(urls.length,3)
  assert.deepEqual(received.data.map(r=>r.key),['suite','new-code','one'])
  assert.ok(received.data[0].url.startsWith('https://github.com/deer-flow/'))
})

test('new and changed notes cannot inherit a date or a summary from the wrong revision',()=>{
  const article=seed.notes.data[0]
  assert.equal(indexNote(article).day,'2026-12-15')
  assert.ok(indexNote(article).description)
  for(const note of [{...article,sha:'f'.repeat(40)},{...article,path:'new/另一个.md'}]){
    assert.equal(indexNote(note).day,'')
    assert.equal(indexNote(note).description,'')
  }
  assert.ok(seed.notes.data.every(n=>n.url.startsWith('https://github.com/rangeegnar/range-study/blob/')&&n.sha&&indexNote(n).description))
})

test('a new public study branch bypasses an expired tree validator and new files are discovered',async()=>{
  const current={...seed.notes,etag:'"old"'}
  const next=await githubSource(async (url,opts)=>{
    if(url.endsWith('/range-study'))return ok({private:false,default_branch:'docs-next'})
    assert.ok(url.endsWith('/git/trees/docs-next?recursive=1'))
    assert.equal(new Headers(opts.headers).has('If-None-Match'),false)
    return ok({tree:[{path:'deerflow/调试.md',type:'blob',sha:'a'.repeat(40),size:55}],truncated:false},{etag:'"fresh"'})
  })('notes',current)
  assert.equal(next.data.length,1)
  assert.equal(next.data[0].title,'调试')
  assert.equal(next.data[0].topic,'DeerFlow')
  assert.equal(next.etag,'"fresh"')
  assert.ok(next.data[0].url.includes('/blob/docs-next/'))
})

test('PR fallback is the original public title; translation keys are scoped to repo and number',()=>{
  const p=seed.pulls.data.find(p=>p.number===9216)
  assert.match(cleanPull(p),/重试/)
  assert.equal(cleanPull({...p,repo:'new/project'}),p.title)
})
