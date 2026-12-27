import {Picture} from './picture'
import {pullCopy} from '../../lib/range/annotations'
import {Icon, PullStatus, stateOf, status} from './icons'
import {cleanPull, pullCaption, deer, sandbox, k8s, sgl, repoName} from './content'
import {contributionPath} from './filters'
import {profile, type Project} from '../../lib/range/data'
import type {VisiblePull as Pull} from '../../lib/range/visibility'
import {useLocale} from './locale'
import {Heading, Out, RepoLink} from './elements'
import {KnowledgeFeature, Software} from './software'

const source = 'https://github.com/'
type Collection = {projects: Project[]; pulls: Pull[]}

function RepositoryPulls({items}: {items: Pull[]}) {
  const {lang, href} = useLocale()
  return <div className="pr-groups">
    {(['open', 'draft', 'merged'] as const).map(state => {
      const members = items.filter(p => stateOf(p) === state)
      if (!members.length) return null
      return <div key={state} className="pr-group" data-group={state}>
        <a className="status-link" href={href(contributionPath(members[0].repo,members[0].status))}
          aria-label={repoName(members[0].repo) + ' · ' + status(members[0],lang)}>
          <PullStatus pull={members[0]}/>
        </a>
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

function Logo({repo}: {repo: string}) {
  if (repo === sgl) return <Picture width={2392} height={728} className="sglang" src="/images/sglang.png" alt="SGLang"/>
  if (repo === k8s) return <span className="wordmark kubernetes">
    <Picture width={3600} height={3493} className="k8s" src="/images/k8s.png" alt=""/>Kubernetes
  </span>
  if (repo !== deer && repo !== sandbox) return <span className="generic-repo"><Icon name="mark-github"/>{repoName(repo)}</span>
  return <span className={'wordmark ' + (repo === deer ? 'deer' : 'sandbox')}>
    <Picture width={repo === deer ? 2064 : 660} height={repo === deer ? 2591 : 660} alt=""
      src={repo === deer ? '/images/deer.svg' : '/images/opensandbox.svg'}/>{repoName(repo)}
  </span>
}

function Contribution({repo, pulls, short}: {repo: string; pulls: Pull[]; short: boolean}) {
  const {t, href, lang} = useLocale()
  const prs = pulls.filter(p => p.repo === repo)
  if (!prs.length) return null
  const get = (n: number) => prs.find(p => p.number === n)
  const lead = prs.map(pullCopy).find(Boolean)
  const custom = (repo === deer && (get(9216) || (!short && get(9256)))) ||
    (repo === sandbox && (get(3713) || (!short && get(3826)))) ||
    (repo === k8s && get(145270)) || (repo === sgl && get(61863))
  return <article className="entry upstream" data-upstream={repo}>
    <div className="upstream-identity">
      <h3><Out href={source + repo} className="media logo-area"><Logo repo={repo}/></Out></h3>
      <div className="references">
        <RepoLink href={source + repo}>{t('仓库','Repo')}</RepoLink>
        <a href={href(contributionPath(repo))} className="icon-link">
          <Icon name="git-pull-request"/><span>{t('我的 PR','My PRs')}</span>
        </a>
      </div>
    </div>
    <div className="entry-text">
      {repo === deer && <>
        {get(9216) && <p>{t(
          '任务已经完成，客户端重试却一直等不到结果。我发现网关第一次读取事件流时，后台可能已经把它清空了。现在遇到这种情况，网关会直接返回保存好的结果。',
          'A client could wait forever for a run that had already finished. If the event stream was cleared before the first read, the gateway now returns the saved result.'
        )}</p>}
        {!short && get(9256) && <p>{t(
          '我也改了聊天框里下一条消息的交互。按 Tab 就可以把建议填进草稿，改好再发。',
          'I also changed the message composer. Press Tab to put a suggested reply in the draft and edit it before sending.'
        )}</p>}
      </>}
      {repo === sandbox && <>
        {get(3713) && <p>{t(
          '沙箱启动失败，准备环境用的临时容器却留在了宿主机上。我补上了启动和重新加载失败时的清理逻辑，让它们随沙箱一起释放。',
          'A failed sandbox launch could leave temporary containers on the host. I added cleanup for failed launches and reloads so those containers are removed with the sandbox.'
        )}</p>}
        {!short && get(3826) && <p>{t(
          '卸载 OSSFS 时，即便找不到卸载工具，或命令执行超时，清理流程仍会继续释放其他 Docker 资源。',
          'Docker cleanup now continues even if the OSSFS unmount tool is missing or takes too long to respond.'
        )}</p>}
      </>}
      {repo === k8s && get(145270) && <p>{t(
        '我提交了一项改动，把 PodSpec.RuntimeClassName 字段的校验迁移到声明式校验框架中。',
        'I proposed moving validation of PodSpec.RuntimeClassName to the declarative validation framework.'
      )}</p>}
      {repo === sgl && get(61863) && <p>{t(
        '我把在 A2 上部署和调优 Qwen3.8-27B 的过程整理成文档，提交给了 SGLang 社区。',
        'I submitted a guide to deploying and tuning Qwen3.8-27B on A2 for the SGLang community.'
      )}</p>}
      {!custom && lead && <p>{lead[lang].summary}</p>}
      <RepositoryPulls items={prs}/>
    </div>
  </article>
}

function Upstreams({pulls, short = false}: {pulls: Pull[]; short?: boolean}) {
  const {t} = useLocale()
  const order = [...new Set([deer, sandbox, k8s, sgl, ...pulls.map(p => p.repo)])]
  const visible = order.filter(repo => pulls.some(p => p.repo === repo))
  const featured = short ? visible.slice(0, 2) : visible
  if (!featured.length) return null
  return <section className="paper-section">
    <Heading id="contributions-title" more={{
      path: '/contributions', label: t('全部 ' + pulls.length + ' 条', 'All ' + pulls.length + (pulls.length === 1 ? ' PR' : ' PRs')),
    }}>{t('开源贡献','Open source contributions')}</Heading>
    {featured.map(repo => <Contribution key={repo} repo={repo} pulls={pulls} short={short}/>)}
  </section>
}

export function Home({projects, pulls}: Collection) {
  const {t, english, href} = useLocale()
  const knowledge = projects.find(p => p.key === 'suite')
  const rc = projects.find(p => p.key === 'rangecode')
  const gs = projects.find(p => p.key === 'great-skills')
  return <>
    <section className="intro">
      <h1>{t('智能体运行时与沙箱','Agent runtimes and sandboxes')}</h1>
      {english ? <>
        <p className="focus">I work on task recovery in <Out href={source + deer}>DeerFlow</Out> and sandbox cleanup in <Out href={source + sandbox}>OpenSandbox</Out>.</p>
        <p>{rc && <>I built <Out href={rc.url}>rangeCode</Out>, a terminal coding assistant that picks up where the last session ended. </>}
          {gs && <>I use <Out href={gs.url} className="name">Great Skills</Out> to trace calls through unfamiliar code. </>}
          My <a href={href('/notes')}>technical notes</a> cover agent runtimes, containers and distributed systems.</p>
      </> : <>
        <p className="focus">我参与 <Out href={source + deer}>DeerFlow</Out> 和 <Out href={source + sandbox}>OpenSandbox</Out> 的开发，关注任务中断后的恢复和沙箱资源的回收。</p>
        <p>{rc && <>我写了 <Out href={rc.url}>rangeCode</Out>，一个能恢复上次会话的终端编程助手。</>}
          {gs && <>读源码时，我用 <Out href={gs.url} className="name">Great Skills</Out> 追踪调用链。</>}
          我的<a href={href('/notes')} className="name">技术笔记</a>主要记录智能体、容器和分布式系统的实现细节。</p>
      </>}
    </section>
    <Upstreams pulls={pulls} short/>
    {knowledge && <KnowledgeFeature project={knowledge}/>}
  </>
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
