import { Picture } from './picture'
import { sitePath } from './paths'
import type { ReactNode } from 'react'
import { Icon, PullStatus, stateOf } from './icons'
import { cleanPull, pullCaption } from './content'
import { profile, username, type Project } from '../../lib/range/data'
import type { VisiblePull as Pull } from '../../lib/range/visibility'

import { useLocale } from './locale'

const source = 'https://github.com/'
const deer = 'bytedance/deer-flow'
const sandbox = 'opensandbox-group/OpenSandbox'
const k8s = 'kubernetes/kubernetes'
const sgl = 'sgl-project/sglang'
const registry = source + 'deer-flow/deer-flow-registry/blob/main/catalog/extensions/knowledge-suite.json'
const release = 'https://pypi.org/project/deerflow-extension-knowledge-suite/0.1.0/'
const host = source + deer + '/issues/9155#issuecomment-7726603080'
const names: Record<string, string> = {
  [deer]: 'DeerFlow', [sandbox]: 'OpenSandbox', [k8s]: 'Kubernetes', [sgl]: 'SGLang',
}
export const repoName = (key: string) => names[key] || key.split('/')[1]
type Collection = { projects: Project[]; pulls: Pull[] }

export function Out({href, children, className}: {href: string; children: ReactNode; className?: string}) {
  return <a href={sitePath(href)} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}
export function Heading({id, children}: {id?: string; children: ReactNode}) {
  return <h2 className="section-heading" id={id}>{children}</h2>
}
function RepoLink({href, children}: {href: string; children: ReactNode}) {
  return <Out href={href} className="icon-link"><Icon name="mark-github"/><span>{children}</span></Out>
}
function RepositoryPulls({items}: {items: Pull[]}) {
  const {lang} = useLocale()
  return <div className="pr-groups">
    {(['open', 'draft', 'merged'] as const).map(state => {
      const members = items.filter(p => stateOf(p) === state)
      if (!members.length) return null
      return <div key={state} className="pr-group" data-group={state}>
        <PullStatus pull={members[0]}/>
        <div className="group-links">
          {members.map(p => <a key={p.url} className="pr-link" href={p.url}
            target="_blank" rel="noopener noreferrer" title={cleanPull(p,lang)}>
            {pullCaption(p,lang)}<span> #{p.number}</span>
          </a>)}
        </div>
      </div>
    })}
  </div>
}

function KnowledgeFeature({project}: {project: Project}) {
  const {t, english, href} = useLocale()
  const image = '/images/15-wiki-graph-overview.jpg'
  return <section className="paper-section">
    <Heading id="personal-projects">{t('个人项目','Personal projects')}</Heading>
    <div className="spotlight">
      <div>
        <h3>WeKnora Knowledge Suite</h3>
        {english ? <>
          <p><strong>Search documents in a chat.</strong> I built a knowledge center for DeerFlow. Pick a library, choose the files a conversation should use, then follow citations back to the source.</p>
          <p>I develop and maintain this <a href={href('/projects#knowledge')}>independent extension</a> in the DeerFlow organization.</p>
        </> : <>
        <p><strong>在对话中查文档。</strong>我为 DeerFlow 做了一个知识中心。选好知识库，就能指定这次对话要查的文件。拿到回答后，点开引用可以回到原文。</p>
        <p>我开发并维护这个<a href={href('/projects#knowledge')} className="name">独立扩展</a>，代码托管在 DeerFlow 组织下。</p>
        </>}
        <div className="references">
          <RepoLink href={project.url}>{t('项目仓库','Repository')}</RepoLink>
          <Out href={release}>PyPI 0.1.0</Out>
          <Out href={registry}>{t('扩展目录','Extension catalog')}</Out>
        </div>
      </div>
      <figure className="live-figure">
        <Out href={image}><Picture loading="eager" src={image} alt={t('知识中心的 Wiki 关系图，节点之间的连线表示页面引用','The knowledge center’s wiki graph, with lines between pages that cite one another')} width={1707} height={876}/></Out>
      </figure>
    </div>
    <p className="more"><a href={href('/projects#personal-projects')}>{t('查看全部个人项目 →','All personal projects →')}</a></p>
  </section>
}

function Logo({repo}: {repo: string}) {
  if (repo === sgl) return <Picture width={2392} height={728} className="sglang" src="/images/sglang.png" alt="SGLang" loading="lazy"/>
  if (repo === k8s) return <Picture width={3600} height={3493} className="k8s" src="/images/k8s.png" alt="Kubernetes" loading="lazy"/>
  if (repo !== deer && repo !== sandbox) return <span className="generic-repo"><Icon name="mark-github"/>{repoName(repo)}</span>
  return <span className={'wordmark ' + (repo === deer ? 'deer' : 'sandbox')}>
    <Picture width={repo === deer ? 2064 : 660} height={repo === deer ? 2591 : 660} alt="" src={repo === deer ? '/images/deer.svg' : '/images/opensandbox.svg'}/>{repoName(repo)}
  </span>
}

function Contribution({repo, pulls, short}: {repo: string; pulls: Pull[]; short: boolean}) {
  const {t} = useLocale()
  const prs = pulls.filter(p => p.repo === repo)
  if (!prs.length) return null
  const get = (n: number) => prs.find(p => p.number === n)
  const list = source + repo + '/pulls?q=' + encodeURIComponent('is:pr author:' + username)
  return <article className="entry upstream" data-upstream={repo}>
    <Out href={source + repo} className="media logo-area"><Logo repo={repo}/></Out>
    <div className="entry-text">
      <div className="upstream-head">
        <h3>{repoName(repo)}</h3>
        <div className="references">
          <RepoLink href={source + repo}>{t('上游仓库','Upstream')}</RepoLink>
          <Out href={list} className="icon-link"><Icon name="git-pull-request"/><span>{t('我的 PR','My PRs')}</span></Out>
        </div>
      </div>
      {repo === deer && <>
        {get(9216) && <p>{t('有时任务早已运行成功，客户端重试却一直等不到结果。原因是网关第一次读取事件流时，后台已经把它清空了。我让网关在这种情况下直接从已保存的状态里取回结果。','A client could wait forever for a run that had already finished. If the event stream was cleared before the first read, the gateway now returns the saved result.')}</p>}
        {!short && get(9256) && <p>{t('我也改了聊天框里下一条消息的交互。现在按 Tab 就可以把建议填入草稿，改好再发，不必原样发送。','I also changed the message composer. Press Tab to put a suggested reply in the draft and edit it before sending.')}</p>}
      </>}
      {repo === sandbox && <>
        {get(3713) && <p>{t('沙箱启动失败时，用于准备环境的临时容器可能留在机器上。我补上了启动和重新加载失败时的清理逻辑，让这些容器随沙箱一起释放。','A failed sandbox launch could leave temporary containers on the host. I added cleanup for failed launches and reloads so those containers are removed with the sandbox.')}</p>}
        {!short && get(3826) && <p>{t('另一处问题出在卸载 OSSFS 时。如果找不到卸载工具，或者命令执行超时，清理流程现在仍能继续释放其他 Docker 资源。','Docker cleanup now continues even if the OSSFS unmount tool is missing or takes too long to respond.')}</p>}
      </>}
      {repo === k8s && get(145270) && <p>{t('我提交了一项改动，把 PodSpec.RuntimeClassName 字段的校验迁移到声明式校验框架中。','I proposed moving validation of PodSpec.RuntimeClassName to the declarative validation framework.')}</p>}
      {repo === sgl && get(61863) && <p>{t('我把在 A2 上部署和调优 Qwen3.8-27B 的过程整理成文档，提交给了 SGLang 社区。','I submitted a guide to deploying and tuning Qwen3.8-27B on A2 for the SGLang community.')}</p>}
      <RepositoryPulls items={prs}/>
    </div>
  </article>
}

function Upstreams({pulls, short = false}: {pulls: Pull[]; short?: boolean}) {
  const {t, href} = useLocale()
  const order = short ? [deer, sandbox] : [...new Set([deer, sandbox, k8s, sgl, ...pulls.map(p => p.repo)])]
  const featured = order.filter(repo => pulls.some(p => p.repo === repo))
  if (!featured.length) return null
  return <section className="paper-section">
    <Heading id="contributions-title">{t('开源贡献','Open source contributions')}</Heading>
    {featured.map(repo => <Contribution key={repo} repo={repo} pulls={pulls} short={short}/>)}
    <p className="more"><a href={href('/contributions')}>{t('查看开源贡献 →','All contributions →')}</a></p>
  </section>
}

export function Home({projects, pulls}: Collection) {
  const {t, english, href} = useLocale()
  const knowledge = projects.find(p => p.key === 'suite')
  const rc = projects.find(p => p.key === 'rangecode')
  const gs = projects.find(p => p.key === 'great-skills')
  const retry = pulls.find(p => p.repo === deer && p.number === 9216)
  const cleanup = pulls.find(p => p.repo === sandbox && p.number === 3713)
  return <>
    <section className="intro">
      <h1>{t('智能体运行时与沙箱','Agent runtimes and sandboxes')}</h1>
      {english ? <>
        <p className="focus">I study how agents run code and how they resume interrupted tasks.</p>
        <p>I contribute to <Out href={source + deer}>DeerFlow</Out> and <Out href={source + sandbox}>OpenSandbox</Out>.
          {retry && <> In DeerFlow, I fixed a case where <Out href={retry.url}>retries hung after a run had finished</Out>.</>}
          {cleanup && <> In OpenSandbox, I added cleanup for temporary containers after a <Out href={cleanup.url}>failed sandbox launch</Out>.</>}</p>
        <p>{rc && <>I built <Out href={rc.url}>rangeCode</Out>, a terminal coding assistant that can resume a session after you quit. </>}
          {gs && <>I use <Out href={gs.url}>Great Skills</Out> to trace calls and draw diagrams. </>}
          I keep <a href={href('/notes')}>technical notes</a> on the code I read and the distributed systems I study.</p>
      </> : <>
      <p className="focus">我关注智能体怎样执行代码，以及任务中断后怎样继续运行。</p>
      <p>我参与 <Out href={source + deer}>DeerFlow</Out> 和 <Out href={source + sandbox}>OpenSandbox</Out> 的开源开发。
        {retry && <>在 DeerFlow 里，我修复了<Out href={retry.url}>任务已完成，客户端重试却一直等待</Out>的问题。</>}
        {cleanup && <>在 OpenSandbox 里，我为<Out href={cleanup.url} className="name">沙箱启动失败</Out>的情况补上了临时容器的清理逻辑。</>}</p>
      <p>{rc && <>我写了一个<strong>终端编程助手</strong> <Out href={rc.url}>rangeCode</Out>，退出后再打开，可以接着上次的会话工作。</>}
        {gs && <>平时读源码，我用 <Out href={gs.url} className="name">Great Skills</Out> 追踪函数调用、画流程图。</>}
        读代码和学习分布式系统时遇到的问题，我都记在<a href={href('/notes')} className="name">技术笔记</a>里。</p>
      </>}
    </section>
    <Upstreams pulls={pulls} short/>
    {knowledge && <KnowledgeFeature project={knowledge}/>}
  </>
}

function Software({item}: {item: Project}) {
  const {t, english} = useLocale()
  if (item.key === 'suite') return <article className="entry featured-project" data-project={item.key} id="knowledge">
    <div className="media project-pictures">
      <Out className="project-picture" href="/images/01-library-overview.jpg">
        <Picture loading="eager" src="/images/01-library-overview.jpg" alt={t('知识中心里的知识库列表','Knowledge bases in the library')} width={1451} height={876}/>
      </Out>
      <Out className="project-picture" href="/images/10-parse-timeline.jpg">
        <Picture src="/images/10-parse-timeline.jpg" alt={t('文档处理时间线','Document processing timeline')} width={1707} height={876}/>
      </Out>
    </div>
    <div className="entry-text">
      <h3>WeKnora Knowledge Suite</h3>
      {english ? <>
        <p><strong>Library.</strong> Browse by name, create a knowledge base or upload a folder. A timeline shows each step from upload and parsing to indexing.</p>
        <p><strong>Retrieval.</strong> Choose a library and narrow the search to individual files. Each citation links to its source.</p>
        <p>I maintain the DeerFlow extension. WeKnora handles storage, parsing and retrieval.</p>
      </> : <>
      <p><strong>知识中心。</strong>我把按名称浏览、创建知识库和上传文件夹放进同一套界面。打开时间线，可以看到一份文档从上传、解析到可检索的整个过程。</p>
      <p><strong>对话检索。</strong>选择知识库后，还可以把检索范围限制在具体文件。回答标出引用来源，方便回到文档核对。</p>
      <p><strong>分工。</strong>我维护 DeerFlow 侧的扩展，WeKnora 负责存储、解析和检索。</p>
      </>}
      <div className="references">
        <RepoLink href={item.url}>{t('项目仓库','Repository')}</RepoLink><Out href={release}>PyPI 0.1.0</Out>
        <Out href={host}>{t('托管讨论','Hosting discussion')}</Out><Out href={registry}>{t('维护者记录','Maintainers')}</Out>
        <Out href="/images/18-chat-retrieval.jpg">{t('检索示例','Example query')}</Out>
      </div>
    </div>
  </article>
  const isCode = item.key === 'rangecode', isSkills = item.key === 'great-skills'
  const isWords = item.key === 'english-study', isStudy = item.key === 'llm-campus-token-flash-sale-platforms'
  const title = isSkills ? 'Great Skills' : isWords ? 'WordBook' : isStudy ? t('校园 LLM 额度抢购后端','Campus LLM quotas') : item.key === 'range-portfolio' ? t('个人网站','Personal website') : item.name
  return <article className="entry software" data-project={item.key}>
    <div className="software-name">
      <h3>{title}{item.archived ? t('（已归档）',' (archived)') : ''}</h3>
    </div>
    <div className="entry-text">
      {english ? (
        isCode ? <p>I built a Python terminal assistant that traces calls, proposes a plan and waits for approval before editing files. Use <code>uv run python -m agents.main --resume</code> to restore the previous session.</p> :
        isSkills ? <p>Four tools to trace calls, draw diagrams, translate technical writing and find issues to work on. The gateway SSE example tracks how background events reach a client.</p> :
        isWords ? <p>A Windows vocabulary notebook that saves words in context and only quizzes me on the ones I still need to learn. Definitions and pronunciations stay on my machine.</p> :
        isStudy ? <p>Redis and Lua check stock and eligibility before orders are queued in RabbitMQ. Some files are missing, so the repository is useful for studying the design rather than issuing live quotas.</p> :
        item.key === 'range-portfolio' ? <p>This site lists my open source contributions, projects and technical notes. It reads public GitHub data on demand.</p> :
        <p>{item.description || item.repo}</p>
      ) : isCode ? <p>我用 Python 写的终端助手。它沿调用链阅读代码，先列出计划，经确认后再编辑文件。用 <code>uv run python -m agents.main --resume</code> 启动，可以找回最近一次会话的消息和归档。</p> :
       isSkills ? <p>我把源码追踪、流程图绘制、技术翻译和 PR 选题整理成四个技能。以 Gateway SSE 为例，调用树展示了后台任务怎样把运行事件交给客户端。</p> :
       isWords ? <p>一个 Windows 桌面单词本。读英文时只记下单词在当前语境中的释义，复习时只看还没掌握的词。单词和发音都缓存在本地。</p> :
       isStudy ? <p>我用 Redis 和 Lua 校验库存、限领资格，再通过 RabbitMQ 异步创建订单。仓库缺少部分文件，目前适合阅读后端设计，不能直接用于发放额度。</p> :
       <p>{item.description || item.repo}</p>}
      <div className="references">
        <RepoLink href={item.url}>{t('项目仓库','Repository')}</RepoLink>
        {isCode && <><Out href={item.url + '/blob/main/agents/main.py#L406-L425'}>{t('会话恢复','Resume a session')}</Out><Out href={item.url + '/blob/main/agents/session.py'}>{t('会话存储','Session storage')}</Out></>}
        {isSkills && <><Out href={item.url + '/blob/main/skills/write-call-chain/references/gateway-sse.md'}>{t('调用树原文','Call tree')}</Out><Out href="/images/gateway-sse.png">{t('流程图示例','Flowchart')}</Out><Out href={item.url + '/blob/main/skills/draw-call-chain/assets/gateway-sse-example.html'}>{t('示例源码','Example source')}</Out></>}
        {isWords && <Out href={item.url + '/blob/main/main.py'}>{t('程序入口','Entry point')}</Out>}
        {isStudy && <><Out href={item.url + '/blob/main/src/main/resources/seckill.lua'}>{t('库存校验','Stock checks')}</Out><Out href={item.url + '/blob/main/src/main/java/com/hmdp/listener/SeckillVoucherListener.java'}>{t('订单消费','Order consumer')}</Out></>}
      </div>
    </div>
  </article>
}

export function Projects({projects, pulls}: Collection) {
  const {t} = useLocale()
  return <>
    <h1>{t('项目','Projects')}</h1>
    <Upstreams pulls={pulls}/>
    {projects.length > 0 && <section className="paper-section">
      <Heading id="personal-projects">{t('个人项目','Personal projects')}</Heading>
      {projects.map(item => <Software key={item.key} item={item}/>)}
    </section>}
    {!projects.length && <Out href={profile}>{t('查看 GitHub 主页','View GitHub profile')}</Out>}
  </>
}
