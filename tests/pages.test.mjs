import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createBrowserPortfolio} from '../lib/range/browser.ts'
import {sources} from '../lib/range/data.ts'
import {HOUR} from '../lib/range/sync.ts'
import {sitePath} from '../components/range/paths.ts'

const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json', import.meta.url), 'utf8'))
const base = '/range-portfolio'
const start = Math.max(...sources.map(key => seed[key].checkedAt)) + 1

test('Pages links keep the project prefix and anchors; HTTPS and Next routes stay unchanged', () => {
  assert.equal(sitePath('/', base), base + '/')
  assert.equal(sitePath('/notes', base), base + '/notes/')
  assert.equal(sitePath('/projects#knowledge', base), base + '/projects/#knowledge')
  assert.equal(sitePath('/images/ecnu.png', base), base + '/images/ecnu.png')
  assert.equal(sitePath('https://github.com/rangeegnar', base), 'https://github.com/rangeegnar')
  assert.equal(sitePath('#main', base), '#main')
  assert.equal(sitePath('/projects#knowledge', ''), '/projects#knowledge')
})

function memory(){
  const data = new Map()
  return {data, getItem:key=>data.get(key)??null, setItem:(key,s)=>data.set(key,s)}
}

test('one browser shares all three one-hour snapshots across page loads, not with other visitors', async () => {
  let now = start
  const calls = [], storage = memory()
  const create = (store=storage) => createBrowserPortfolio(seed,{
    storage: store, clock:()=>now,
    fetchSource:async key=>{calls.push(key);return {data:seed[key].data}},
  })
  const first = await create().refresh()
  assert.equal(calls.length,3)
  assert.equal(storage.data.size,3)
  now+=HOUR-1
  assert.deepEqual(await create().refresh(),first)
  assert.equal(calls.length,3)
  await create(memory()).refresh()
  assert.equal(calls.length,6)
  now+=1
  await create().refresh()
  assert.equal(calls.length,9)
})

test('storage refusal or malformed browser cache never replaces the valid bundled fallback', async () => {
  for(const storage of [
    {getItem:()=>{throw Error('disabled')},setItem:()=>{throw Error('disabled')}},
    {getItem:()=>'{bad', setItem:()=>{}},
    {getItem:()=>JSON.stringify({checkedAt:start, retryAt:0, data:[{url:'javascript:void(0)'}]}),setItem:()=>{}},
  ]){
    const sync = createBrowserPortfolio(seed,{storage,clock:()=>start,fetchSource:async()=>{throw Error('offline')}})
    const fallback = await sync.peek()
    for (const key of sources) assert.deepEqual(fallback[key].data,seed[key].data)
    const view=await sync.refresh()
    for (const key of sources) {
      assert.deepEqual(view[key].data,seed[key].data)
      assert.equal(view[key].warning,'unavailable')
    }
  }
})

test('browser retry suppression survives navigation, but does not prevent other updates',async()=>{
  const storage=memory()
  let attempts=0,now=start
  const create=()=>createBrowserPortfolio(seed,{storage,clock:()=>now,fetchSource:async key=>{
    if(key==='pulls'){attempts++;throw Error('temporary')}
    return {data:seed[key].data}
  }})
  const first=await create().refresh()
  assert.equal(first.projects.checkedAt,start)
  assert.equal(first.pulls.retryAt,start+HOUR)
  now+=HOUR-1
  assert.deepEqual(await create().refresh(),first)
  assert.equal(attempts,1)
  now++
  await create().refresh()
  assert.equal(attempts,2)
})

test('a new publication wins over an older browser copy, without reusing an unrelated ETag',async()=>{
  const storage = memory()
  const older = structuredClone(seed)
  for (const key of sources) older[key].checkedAt = start - HOUR
  await createBrowserPortfolio(older, {
    storage, clock:()=>start-1000,
    fetchSource:async()=>({data:[],etag:'old-cache'}),
  }).refresh()
  const newer = structuredClone(seed)
  for (const key of sources) newer[key].checkedAt = start - 1
  const checks = []
  const current = createBrowserPortfolio(newer, {
    storage, clock:()=>start,
    fetchSource:async(key,previous)=>{
      checks.push([key,previous.etag])
      return {data:newer[key].data}
    },
  })
  const shown = await current.peek()
  for (const key of sources) assert.deepEqual(shown[key].data,newer[key].data)
  await current.refresh()
  assert.deepEqual(checks,sources.map(key=>[key,undefined]))
})
