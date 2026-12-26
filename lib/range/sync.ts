import {sources, type Data, type Source} from './data'

export const HOUR=3_600_000
type Warning='limited'|'unavailable'
export class SyncError extends Error{
  kind:Warning
  retryAt:number
  constructor(kind:Warning,retryAt=0){super(kind); this.kind=kind; this.retryAt=retryAt}
}
export type Section<T> = {data:T;checkedAt:number;retryAt:number;warning:Warning|null;etag?:string}
export type Snapshot = {[K in Source]:Section<Data[K]>}
type Part=Section<Data[Source]>
export type Received={data:Data[Source];etag?:string}|{unchanged:true}
export type FetchSource=(key:Source,previous:Part)=>Promise<Received>
type Settings={
  initial:Snapshot; clock?:()=>number;fetchSource:FetchSource
  read?:(key:Source)=>Promise<Part|undefined>
  write?:(key:Source,data:Part)=>Promise<unknown>
}
const version=(s:Part)=>Math.max(s.checkedAt,s.retryAt)
export function createSync({initial,clock=Date.now,fetchSource,read,write}:Settings){
  const state:Record<Source,Part>={...initial}
  const pending=new Map<Source,Promise<Part>>()

  async function restore(key:Source){
    // The optional persistent cache never blocks a valid bundled or in-memory fallback.
    try{
      const saved=await read?.(key)
      const active=state[key]
      if(saved && Array.isArray(saved.data) && saved.checkedAt>=active.checkedAt) {
        // A successful check can complete at exactly the previous retry timestamp.
        // When versions tie, keep the more recently verified data, not the prior warning.
        if(version(saved)>version(active) ||
           (version(saved)===version(active) && saved.checkedAt>active.checkedAt)) state[key]=saved
      }
    }catch{/* persistence is optional */}
    return state[key]
  }
  async function check(key:Source,old:Part){
    let next:Part
    try{
      const result=await fetchSource(key,old)
      next={...('unchanged' in result?old:result),checkedAt:clock(),retryAt:0,warning:null}
    }catch(ex){
      const error=ex instanceof SyncError?ex:new SyncError('unavailable')
      next={...old,warning:error.kind,retryAt:Math.max(clock()+HOUR,error.retryAt)}
    }
    state[key]=next
    try{await write?.(key,next)}catch{/* retain the result in this worker */}
    return next
  }
  async function get(key:Source,update:boolean){
    const old=await restore(key)
    if(!update || clock()<Math.max(old.checkedAt+HOUR,old.retryAt)) return old
    let inFlight=pending.get(key)
    if(!inFlight){
      inFlight=check(key,old).finally(()=>pending.delete(key))
      pending.set(key,inFlight)
    }
    return inFlight
  }
  async function view(update:boolean):Promise<Snapshot>{
    const pairs=await Promise.all(sources.map(async key=>[key,await get(key,update)]))
    return Object.fromEntries(pairs) as Snapshot
  }
  return {peek:()=>view(false),refresh:()=>view(true)}
}
