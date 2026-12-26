import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSync,HOUR,SyncError} from '../lib/range/sync.ts'
import {githubSource} from '../lib/range/github.ts'
import {sources} from '../lib/range/data.ts'
const base=1720000000000,zero=()=>Object.fromEntries(sources.map(k=>[k,{data:[k],checkedAt:base,retryAt:0,warning:null}]))
const ok=(body,headers)=>Response.json(body,{headers})
test('one full hour for all data, opens only, simultaneous visitors trigger one pass, stale view is immediate', async()=>{
 assert.equal(HOUR,3600000)
 let time=base,calls=[];const db=new Map()
 const opts={clock:()=>time,initial:zero(),read:async k=>db.get(k),write:async(k,v)=>db.set(k,v),
    fetchSource:async k=>{calls.push(k);await Promise.resolve();return {data:[k+'+']}}}
 const sync=createSync(opts)
 time+=HOUR-1;await sync.refresh();assert.equal(calls.length,0)
 time+=1; const old=await sync.peek();assert.equal(calls.length,0);assert.equal(old.notes.data[0],'notes')
 const [a,b]=await Promise.all([sync.refresh(),sync.refresh(),sync.refresh()])
 assert.deepEqual(calls.sort(),[...sources].sort());assert.equal(a.notes.data[0],'notes+');assert.deepEqual(a,b)
 const restarted=createSync(opts);time+=HOUR-1;assert.deepEqual(await restarted.refresh(),a);assert.equal(calls.length,3)
 time++;await restarted.refresh();assert.equal(calls.length,6)
})
test('one expired scope is isolated and a longer rate-limit delay is respected',async()=>{
 let time=base+HOUR,attempts=0
 const init=zero();init.projects.checkedAt=time;init.notes.checkedAt=time;
 const s=createSync({initial:init,clock:()=>time,fetchSource:async k=>{if(k==='pulls'){attempts++;throw new SyncError('limited',base+3*HOUR)}return {data:[]}}})
 const r=await s.refresh()
 assert.equal(r.pulls.checkedAt,base);assert.equal(r.pulls.warning,'limited');assert.equal(r.pulls.data[0],'pulls')
 assert.equal(r.notes.warning,null);time+=HOUR+1;await s.refresh();assert.equal(attempts,1)
})
test('conditional validation retains content but renews verification time; cache storage failure does not lose results',async()=>{
 const init=zero();init.notes.etag='"last"'
 const s=createSync({initial:init,clock:()=>base+HOUR,fetchSource:async (k,old)=>k==='notes'&&old.etag==='"last"'?{unchanged:true}:{data:[2]},
   read:async()=>{throw Error('down')},write:async()=>{throw Error('unavailable')}})
 const view=await s.refresh()
 assert.equal(view.notes.data[0],'notes');assert.equal(view.notes.checkedAt,base+HOUR)
 assert.equal(view.projects.data[0],2);assert.equal(view.projects.warning,null)
})
test('incomplete search, incomplete tree and 403 do not become empty snapshots',async()=>{
 await assert.rejects(githubSource(async()=>ok({items:[],total_count:0,incomplete_results:true}))('pulls',{}))
 await assert.rejects(githubSource(async u=>u.includes('/git/trees/')?ok({truncated:true,tree:[]}):ok({default_branch:'main',private:false}))('notes',{}))
 await assert.rejects(githubSource(async()=>new Response('',{status:403,headers:{'x-ratelimit-reset':'1910000000'}}))('pulls',{}),
   e=>e.kind==='limited'&&e.retryAt===1910000000000)
})
test('a confirmed withdrawal removes entries, but temporary errors fall back',async()=>{
 const s=githubSource(async()=>new Response('',{status:404}));assert.deepEqual((await s('notes',{})).data,[])
 const err=githubSource(async()=>new Response('',{status:503}));await assert.rejects(err('notes',{}))
})
test('search sends public scope and validator with a 304; no endpoint accepts client credentials',async()=>{
 const request=githubSource(async(url,opts)=>{
   assert.equal(new URL(url).searchParams.get('q'),'is:pr author:rangeegnar is:public -user:rangeegnar')
   const headers=new Headers(opts.headers);assert(!headers.has('Authorization'));assert.equal(headers.get('If-None-Match'),'"stamp"')
   return new Response(null,{status:304})
 })
 assert.equal((await request('pulls',{etag:'"stamp"'})).unchanged,true)
})

test('at the exact retry millisecond, a successful refresh wins a cache tie on restart',async()=>{
  const initial=zero(),now=base+HOUR
  initial.projects.warning='limited'
  initial.projects.retryAt=now
  initial.notes.checkedAt=now
  initial.pulls.checkedAt=now
  let calls=0
  const db=new Map()
  const opts={
    initial,clock:()=>now,read:async key=>db.get(key),write:async (key,part)=>db.set(key,part),
    fetchSource:async key=>{assert.equal(key,'projects');calls++;return {data:['updated']}}
  }
  const app=createSync(opts)
  await Promise.all(Array.from({length:32},()=>app.refresh()))
  assert.equal(calls,1)
  const restarted=createSync(opts)
  assert.equal((await restarted.peek()).projects.warning,null)
  assert.deepEqual((await restarted.refresh()).projects.data,['updated'])
  assert.equal(calls,1)
})
