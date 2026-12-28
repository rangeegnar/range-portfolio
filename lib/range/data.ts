/** Only these public objects reach the page; neither Markdown nor GitHub HTML is rendered. */
export const username = 'rangeegnar'
export const profile = 'https://github.com/' + username
export const notebook = profile + '/range-study'
export const extension = 'deer-flow/deerflow-extension-knowledge-suite'
export const prQuery = 'is:pr author:' + username + ' is:public -user:' + username
// The GitHub dashboard at /pulls requires sign-in; anonymous visitors can use search.
export const publicPulls = 'https://github.com/search?q=' + encodeURIComponent(prQuery) + '&type=pullrequests'

export type Project = {
  key: string; repo: string; name: string; url: string; language: string
  description: string; archived: boolean; createdAt: string
}
export type Pull = {
  repo: string; number: number; url: string; title: string; status: 'merged'|'open'|'closed'
  draft: boolean; date: string
}
export type Note = {path:string; sha?:string; title:string; topic:string; translation:boolean; url:string}
export type Data = {projects: Project[]; pulls: Pull[]; notes: Note[]}
export type Source = keyof Data
export const sources = ['projects','pulls','notes'] as const
export type Repo = {full_name:string; private:boolean; fork:boolean; description?:string; language?:string; archived?:boolean; created_at?:string}
export type Issue = {html_url:string; number:number; title:string; user?:{login:string}; state:string; draft?:boolean;
  pull_request?:{merged_at?:string|null}; updated_at:string; created_at:string}
export type BlobRecord = {sha?:string;type:string; path:string; size?:number; mode?:string}
const featured = ['suite','rangecode','great-skills','english-study','llm-campus-token-flash-sale-platforms']
const rank = (key:string) => featured.includes(key) ? featured.indexOf(key) : 10

// Keep the full creation time: two releases on the same day may be hours apart.
// Pushing to an older repository should never displace a new one.
const group = (p:Project) => p.key==='suite' ? 0 : p.key==='range-portfolio' ? 3 : p.archived ? 2 : 1
const compareProjects = (a:Project,b:Project) => group(a)-group(b) ||
  (b.createdAt || '').localeCompare(a.createdAt || '') || rank(a.key)-rank(b.key) || a.name.localeCompare(b.name)

export function recentProjects(list:Project[]) {
  return list.filter(p=>group(p)===1).sort(compareProjects).slice(0,2)
}

export function projects(input: Repo[]):Project[] {
  const results = new Map<string,Project>()
  for(const repo of input) {
    const full=repo.full_name
    if(!full || !/^[\w.-]+\/[\w.-]+$/.test(full) || repo.private!==false || repo.fork!==false) continue
    const [owner,name]=full.split('/')
    if(owner.toLowerCase()!==username && full.toLowerCase()!==extension) continue
    if(['range-study',username].includes(name.toLowerCase())) continue
    const key=extension.endsWith('/'+name.toLowerCase()) ? 'suite' : name.toLowerCase()
    if(key==='suite' && results.has(key) && owner.toLowerCase()===username) continue
    const timestamp=Date.parse(repo.created_at||'')
    results.set(key,{key,name,repo:full,url:'https://github.com/'+full,
      description:repo.description?.trim().slice(0,300)||'',language:repo.language||'',archived:!!repo.archived,
      createdAt:Number.isFinite(timestamp)?new Date(timestamp).toISOString():''})
  }
  return [...results.values()].sort(compareProjects)
}

export function pulls(input: Issue[]):Pull[] {
  const results=new Map<string,Pull>()
  for(const item of input) {
    const match=/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)$/.exec(item.html_url)
    if(!match || !item.pull_request || item.user?.login?.toLowerCase()!==username ||
      match[1].split('/')[0].toLowerCase()===username || +match[2]!==item.number) continue
    const merged=item.pull_request.merged_at
    const timestamp=merged || item.updated_at || item.created_at
    if(!timestamp || !Number.isFinite(Date.parse(timestamp)) || !['open','closed'].includes(item.state) || !item.title) throw Error('Incomplete PR')
    const id=match[1].toLowerCase()+'#'+item.number
    if(!results.has(id)) results.set(id,{url:item.html_url,repo:match[1],number:item.number,
      status:merged?'merged':item.state==='open'?'open':'closed', draft:!!item.draft,title:item.title,
      date:timestamp.slice(0,10)})
  }
  return [...results.values()].sort((a,b)=>b.date.localeCompare(a.date)||b.number-a.number)
}

const topics:Record<string,string>={deerflow:'DeerFlow',opensandbox:'OpenSandbox',k8s:'Kubernetes','MIT-65840':'分布式系统',RSI:'Agent RSI'}
const shortNames = new Map([
  ['deerflow/deerflow系统架构.md','DeerFlow 系统架构'],
  ['opensandbox/Opensandbox 架构.md','OpenSandbox 架构'],
  ['MIT-65840/MapReduce.md','MapReduce：如何在集群上处理大规模数据'],
  ['k8s/use.md','Kubernetes 核心组件'],
  ['RSI/study.md','AHE：编程智能体的运行框架如何自动演化'],
  ['opensandbox/opensandbox 链路.md','Docker 容器的调用链路'],
  ['deerflow/Linux Docker 部署 DeerFlow 和 OpenSandbox.md','用 Docker 部署 DeerFlow、OpenSandbox 和 WeKnora'],
  ['deerflow/分布式部署教程.md','DeerFlow 分布式部署'],
  ['opensandbox/Firecracker.md','Firecracker 架构'],
  ['opensandbox/docker.md','Docker 架构'],
  ['opensandbox/k8s.md','Kubernetes 架构'],
  ['opensandbox/opendsandbox-use.md','OpenSandbox Python SDK 使用笔记'],
  ['opensandbox/opensandbox 文件目录.md','OpenSandbox 源码目录'],
  ['MIT-65840/READ.md','分布式系统第一讲与实验安排'],
  ['k8s/bug.md','排查虚拟机 SSH 连接失败'],
])
const papers:Record<string,string>={
  'atomicity-ch9':'原子性：并发控制与分布式提交','aurora':'Amazon Aurora 的设计考量',
  craq:'CRAQ：读多写少场景下的链式复制',gfs:'Google 文件系统（GFS）',
  mapreduce:'MapReduce：简化大规模集群上的数据处理','raft-extended':'Raft：寻找一种易于理解的共识算法',
  'thekkath-frangipani':'Frangipani：可扩展的分布式文件系统','vm-ft':'容错虚拟机的设计',
  zookeeper:'ZooKeeper：互联网规模系统的无等待协调服务',
}
const encPath=(s:string)=>s.split('/').map(encodeURIComponent).join('/')
export function notes(tree:BlobRecord[], branch:string):Note[] {
  const order=[...shortNames.keys()]
  const score=(p:string)=>shortNames.has(p)?order.indexOf(p):order.length
  const results:Note[]=[]
  if(!branch || !tree) throw Error('Missing tree')
  for(const blob of tree){
    const {path}=blob
    const parts=path.split('/'), folder=parts[0], file=parts.at(-1)!
    if(blob.type!=='blob'||blob.mode==='120000'||!blob.size||!file.match(/\.md$/i)||/^readme\.md$/i.test(file)||
       parts.some(p=>!p||p.startsWith('.')||/^(?:assets|attachments|node_modules)$/i.test(p))) continue
    const translation=parts.some(p=>/^translate(d|s)?$/i.test(p))
    const base=file.slice(0,-3)
    const topic=parts.length===1?'笔记':Object.hasOwn(topics,folder)?topics[folder]:folder
    const title=shortNames.get(path)||(translation&&Object.hasOwn(papers,base)?papers[base]:base.replace(/[_-]+/g,' '))
    results.push({path,sha:blob.sha,topic,title,translation,url:notebook+'/blob/'+encPath(branch)+'/'+encPath(path)})
  }
  return results.sort((a,b)=>Number(a.translation)-Number(b.translation)||score(a.path)-score(b.path)||a.path.localeCompare(b.path))
}
