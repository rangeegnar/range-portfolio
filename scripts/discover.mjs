import {readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {githubSource} from '../lib/range/github.ts'
import {sources,username,extension} from '../lib/range/data.ts'
import {parseCopy, evidence, safeExcerpt} from './editorial.mjs'

const api='https://api.github.com'
const published='https://rangeegnar.github.io/range-portfolio/range-digest.json'
const revisions=JSON.parse(await readFile(new URL('../lib/range/revisions.json',import.meta.url),'utf8'))
// Preserve hand-written introductions. New PRs in those same repositories are still eligible.
const manual=new Set(['bytedance/deer-flow#9216','bytedance/deer-flow#9256',
  'opensandbox-group/OpenSandbox#3713','opensandbox-group/OpenSandbox#3826',
  'kubernetes/kubernetes#145270','sgl-project/sglang#61863'])
const bespoke=new Set(['suite','rangecode','great-skills','english-study','llm-campus-token-flash-sale-platforms','range-portfolio'])

export async function getPrevious(send=fetch){
  const response=await send(published+'?build='+Date.now(),{
    headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(18000),redirect:'error',
  })
  if(response.status===404)return {version:1,items:[],hash:''}
  if(!response.ok)throw Error('Previous site unavailable; refusing to discard existing copy')
  const doc=await response.json()
  if(doc.version!==1||!Array.isArray(doc.items)||!/^[a-f0-9]{64}$/.test(doc.hash))throw Error('Invalid previous edition')
  const items=doc.items.map(record=>{
    const {id,rev,source,day,zh,en}=record
    if(typeof id!=='string'||!/^(note|project|pull):.+/.test(id)||typeof source!=='string'||
      !/^[a-f0-9]{64}$/.test(rev)||typeof day!=='string'||(day&&!/^\d{4}-\d{2}-\d{2}$/.test(day)))throw Error('Invalid record')
    return {id,rev,source,day,...parseCopy(JSON.stringify({zh,en}),id.split(':')[0])}
  })
  return {version:1,hash:doc.hash,items}
}

function textFile(blob){
  if(blob?.encoding!=='base64'||!blob.content)throw Error('No readable public text')
  return safeExcerpt(Buffer.from(blob.content,'base64').toString('utf8'))
}
function safeRepo(repo){
  return /^[\w.-]+\/[\w.-]+$/.test(repo)&&!repo.split('/').some(key=>key==='.'||key==='..')
}

// Resolve materials only through fixed GitHub API routes. Never navigate a URL from Markdown.
export async function prepare(data,previous,get){
  const tasks=[], prior=new Map(previous.items.map(row=>[row.id,row]))
  async function collect(id,load){
    try{tasks.push(await load())}
    catch{
      // An unreadable file must not wipe out a previous healthy entry.
      if(prior.has(id))tasks.push({id})
      console.warn('::warning::Skipped an unavailable public '+id.split(':')[0]+' source.')
    }
  }
  for(const item of data.notes){
    const {path,sha}=item
    if(!/^[0-9a-f]{40}$/.test(sha)||revisions[path]?.sha===sha)continue
    const id='note:'+path
    if(prior.get(id)?.source===sha){tasks.push({id});continue}
    await collect(id,async()=>{
      const root='/repos/'+username+'/range-study'
      const excerpt=textFile(await get(root+'/git/blobs/'+sha))
      if(!excerpt)throw Error('No text')
      const dates=await get(root+'/commits?per_page=1&path='+encodeURIComponent(path))
      const stamp=dates[0]?.commit?.committer?.date?.slice(0,10)||''
      const day=/^\d{4}-\d{2}-\d{2}$/.test(stamp)?stamp:''
      return evidence('note',path,sha,{title:safeExcerpt(item.title,150),translation:item.translation,excerpt},day)
    })
  }
  for(const p of data.pulls){
    const key=p.repo+'#'+p.number
    if(!['open','merged'].includes(p.status)||manual.has(key)||!safeRepo(p.repo)||!Number.isSafeInteger(p.number))continue
    await collect('pull:'+key,async()=>{
      const root='/repos/'+p.repo+'/pulls/'+p.number
      const info=await get(root)
      if(info.user?.login?.toLowerCase()!==username||info.base?.repo?.private!==false||
        info.base?.repo?.full_name!==p.repo||!info.head?.sha)throw Error('Unverified pull')
      const files=await get(root+'/files?per_page=15')
      const changes=files.filter(f=>!/(^|\/)(\.env|credentials|secrets?)|\.pem$|\.lock$|lock\.json$/i.test(f.filename))
        .slice(0,6).map(f=>({path:safeExcerpt(f.filename,125),added:f.additions,removed:f.deletions,
          sample:safeExcerpt(f.patch,360)}))
      return evidence('pull',key,p.title,{project:p.repo,title:safeExcerpt(p.title,220),state:p.status,
        draft:p.draft,description:safeExcerpt(info.body,1850),changes},p.date)
    })
  }
  for(const p of data.projects){
    if(bespoke.has(p.key)||!safeRepo(p.repo)||(!p.repo.startsWith(username+'/')&&p.repo!==extension))continue
    await collect('project:'+p.repo,async()=>{
      const readme=await get('/repos/'+p.repo+'/readme',true)
      const excerpt=readme?textFile(readme):''
      if(!excerpt&&!p.description)throw Error('No README or description')
      return evidence('project',p.repo,p.description,{name:p.name,description:safeExcerpt(p.description,300),excerpt})
    })
  }
  return tasks
}

async function main(){
  const dir=process.env.RUNNER_TEMP
  if(!dir)throw Error('Missing runner temp directory')
  const request=async(url,options={})=>{
    if(new URL(url).origin!==api)throw Error('Unexpected origin')
    const headers=new Headers(options.headers)
    headers.set('User-Agent','range-portfolio-public-index')
    const token=process.env.GH_TOKEN
    if(token)headers.set('Authorization','Bearer '+token)
    return fetch(url,{...options,headers,redirect:'error',signal:AbortSignal.timeout(20000)})
  }
  const get=async(path,optional=false)=>{
    const res=await request(api+path)
    if(optional&&res.status===404)return null
    if(!res.ok)throw Error('GitHub HTTP '+res.status)
    return res.json()
  }
  const previous=await getPrevious()
  // A reviewed bootstrap entry is a fallback, not an override for a newer edition.
  const initial=JSON.parse(await readFile(new URL('../lib/range/editorial.json',import.meta.url),'utf8'))
  const present=new Set(previous.items.map(row=>row.id))
  previous.items.push(...initial.items.filter(row=>!present.has(row.id)))
  const data={}
  // githubSource enumerates owner-only, non-fork public projects and public external PRs.
  const source=githubSource(request)
  for(const key of sources){
    const section=await source(key,{data:[],checkedAt:0,warning:null,retryAt:0})
    if(!Array.isArray(section.data))throw Error('Incomplete public collection: '+key)
    data[key]=section.data.filter(row=>row.status!=='closed')
    console.log(key+': '+data[key].length)
  }
  const tasks=await prepare(data,previous,get)
  await writeFile(join(dir,'range-input.json'),JSON.stringify({data,previous,tasks}),{mode:0o600})
  console.log('Eligible entries: '+tasks.length+'; previous summaries: '+previous.items.length)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(ex=>{console.error('Index unavailable ('+(ex?.kind||ex?.name||'error')+'). No deployment.');process.exitCode=1})
}
