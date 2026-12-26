import {githubSource} from './github'
import {createSync,type Snapshot} from './sync'
import {visibleSnapshot} from './visibility'
import seed from './seed.json'

type CachePort = {
  match(key:string):Promise<Response|undefined>
  put(key:string,response:Response):Promise<void>
}
const cache=()=>(globalThis as unknown as {caches?:{default?:CachePort}}).caches?.default
// Cache keys are identifiers only. No network operation uses this reserved domain.
const id=(key:string)=>'https://range-cache.invalid/portfolio/v2/'+key
const sync=createSync({
  initial:seed as Snapshot,fetchSource:githubSource(),
  async read(key){
    const result=await cache()?.match(id(key))
    return result?await result.json():undefined
  },
  async write(key,value){
    // Storage retention is not freshness. Keep stale data available in case GitHub is down.
    await cache()?.put(id(key),Response.json(value,{headers:{'Cache-Control':'public, max-age=2592000'}}))
  }
})

// Expose the same records to the server-rendered pages and the refresh API.
export const portfolio = {
  peek: async () => visibleSnapshot(await sync.peek()),
  refresh: async () => visibleSnapshot(await sync.refresh()),
}
