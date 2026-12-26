import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import {Site} from '../components/range/site.tsx'

const seed=JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url),'utf8'))
test('repo links and group labels open the local contribution index with the right filters',()=>{
  for(const lang of ['zh','en']){
    const html=renderToStaticMarkup(createElement(Site,{page:'home',lang,initial:seed}))
    for(const repo of ['bytedance/deer-flow','opensandbox-group/OpenSandbox']){
      const prefix=(lang==='en'?'/en':'')+'/contributions?repo='+encodeURIComponent(repo)
      assert.ok(html.includes('href="'+prefix+'"'))
      for(const state of ['open','merged'])assert.ok(html.includes('href="'+prefix+'&amp;state='+state+'"'))
      assert.doesNotMatch(html,/state=closed/)
    }
  }
})

test('known filter keys round-trip special characters without rewriting unrelated URL state',async()=>{
  const {readFilters,updateSearch}=await import('../components/range/filters.ts')
  const query=updateSearch('?ref=work&q=abc',{q:'#9388 & 沙箱 + PR',repo:'foo/bar',state:'open'})
  assert.match(query,/^\?ref=work&/)
  assert.deepEqual(readFilters(query),{q:'#9388 & 沙箱 + PR',repo:'foo/bar',state:'open',topic:''})
  assert.equal(updateSearch(query,{q:'',repo:'',state:'all'}),'?ref=work')
  assert.equal(updateSearch('?topic=translation',{topic:''}),'')
  assert.equal(readFilters('?state=closed').state,'all')
  assert.equal(readFilters('?state=__proto__&repo=https://host').repo,'')
  assert.equal(readFilters('?state=MERGED').state,'all')
})

test('English and Chinese queries match the same notes and visible PRs, even when changing languages',async()=>{
  const {findNotes,findPulls,topicKey}=await import('../components/range/filters.ts')
  const docs=seed.notes.data,prs=seed.pulls.data
  assert.equal(topicKey('分布式系统'),'distributed-systems')
  assert.equal(topicKey('OpenSandbox'),'opensandbox')
  assert.equal(topicKey('译文'),'translations')
  assert.equal(findNotes(docs,'distributed systems raft').length,1)
  assert.equal(findNotes(docs,'共识 Raft')[0].url,findNotes(docs,'consensus raft')[0].url)
  assert.equal(findNotes(docs,' 　 ').length,docs.length)
  assert.equal(findPulls(prs,'Redis 集群')[0].number,9388)
  assert.equal(findPulls(prs,'#9388 DeerFlow')[0].number,9388)
  assert.equal(findPulls(prs,'#9388','kubernetes/kubernetes').length,0)
  assert.equal(findPulls(prs,'#9388','org/gone').length,1)
})
