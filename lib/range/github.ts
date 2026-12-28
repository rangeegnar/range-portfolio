import {extension,notes,projects,prQuery,pulls,username,type Repo,type Issue,type BlobRecord} from './data'
import {SyncError,type FetchSource} from './sync'

const api='https://api.github.com/'
const nonpublic=(r:Response)=>r.status===404||r.status===410
const tag=(r:Response)=>r.headers.get('etag')||undefined
async function parsed<T>(res:Response){
  if(!res.ok) throw new SyncError('unavailable')
  return res.json() as Promise<T>
}

/** Fixed, anonymous public endpoints. No visitor parameters, external pagination URLs or secrets. */
export function githubSource(send:typeof fetch=fetch):FetchSource{
  async function request(url:string,etag?:string){
    const headers:Record<string,string>={
      'Accept-Language':'en-US','Accept':url.startsWith(api)?'application/vnd.github+json':'text/html',
    }
    if(typeof window==='undefined') headers['User-Agent']='Range-Portfolio/1.0 (+https://github.com/rangeegnar)'
    if(etag)headers['If-None-Match']=etag
    const r=await send(url,{headers,signal:AbortSignal.timeout(9500),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'})
    if(r.status===403||r.status===429){
      const reset=Number(r.headers.get('x-ratelimit-reset'))*1000 || 0
      const wait=r.headers.get('retry-after')||'0'
      const retry=Number.isFinite(+wait)?Date.now()+Number(wait)*1000:Date.parse(wait)||0
      throw new SyncError('limited',Math.max(reset,retry))
    }
    if(!r.ok && r.status!==304 && !nonpublic(r)) throw new SyncError('unavailable')
    return r
  }
  return async (key,old)=>{
    if(key==='notes'){
      const repo=api+'repos/'+username+'/range-study'
      const info=await request(repo)
      if(nonpublic(info))return {data:[]}
      const meta=await parsed<{private:boolean;default_branch:string}>(info)
      if(meta.private===true)return {data:[]}
      if(meta.private!==false||!meta.default_branch)throw new SyncError('unavailable')
      const branch:string=meta.default_branch
      const sameBranch=old.data?.length && 'url' in old.data[0] && old.data[0].url.includes('/blob/'+branch+'/')
      const r=await request(repo+'/git/trees/'+encodeURIComponent(branch)+'?recursive=1',sameBranch?old.etag:undefined)
      if(r.status===304)return {unchanged:true}
      const body=await parsed<{truncated:boolean;tree:BlobRecord[]}>(r)
      if(body.truncated!==false||!Array.isArray(body.tree)||
         body.tree.some((x:{type:string;path:string;size?:number})=>!x.path||!x.type||(x.type==='blob'&&x.size==null)))throw new SyncError('unavailable')
      return {data:notes(body.tree,branch),etag:tag(r)}
    }
    if(key==='projects'){
      const repos=[]
      for(let page=1;;page++){
        if(page>20)throw new SyncError('unavailable')
        const res=await request(api+'users/'+username+'/repos?type=owner&per_page=100&page='+page)
        const list=await parsed<Repo[]>(res)
        if(!Array.isArray(list)||list.some(x=>!x.full_name||typeof x.fork!=='boolean'||typeof x.private!=='boolean'))throw new SyncError('unavailable')
        repos.push(...list)
        if(!res.headers.get('link')?.includes('rel="next"'))break
      }
      try {
        const org=await request(api+'repos/'+extension)
        if(!nonpublic(org)){
          const item=await parsed<Repo>(org)
          if(!item.full_name||typeof item.fork!=='boolean'||typeof item.private!=='boolean') throw new SyncError('unavailable')
          repos.push(item)
        }
      } catch(error) {
        // A transient error on this separate lookup must not discard fresh owner
        // repositories. CI has no fallback and must still reject partial data.
        const cached=old.data.find(row=>'key' in row && row.repo.toLowerCase()===extension)
        if(!cached || !('key' in cached))throw error
        repos.push({full_name:cached.repo,private:false,fork:false,description:cached.description,
          language:cached.language,archived:cached.archived,created_at:cached.createdAt})
      }
      return {data:projects(repos)}
    }

    const items=[]
    let total=0,etag
    for(let page=1;page<=10;page++){
      const r=await request(api+'search/issues?per_page=100&sort=updated&order=desc&page='+page+'&q='+encodeURIComponent(prQuery),page===1?old.etag:undefined)
      if(r.status===304)return {unchanged:true}
      const result=await parsed<{total_count:number;incomplete_results:boolean;items:Issue[]}>(r)
      if(!Array.isArray(result.items)||result.incomplete_results!==false||!Number.isInteger(result.total_count)||
        result.total_count>1000||(page>1 && result.total_count!==total))throw new SyncError('unavailable')
      total=result.total_count
      items.push(...result.items)
      if(total<=100)etag=tag(r)
      if(items.length>=total)break
      if(!result.items.length)throw new SyncError('unavailable')
    }
    const output=pulls(items)
    if(output.length!==total)throw new SyncError('unavailable')
    return {data:output,etag}
  }
}
