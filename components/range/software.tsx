import {recentProjects, type Project} from '../../lib/range/data'
import {projectCopy} from '../../lib/range/annotations'
import {useLocale} from './locale'
import {Heading, Out, RepoLink} from './elements'
import {Preview} from './gallery'
import {photos} from './photos'

const registry = 'https://github.com/deer-flow/deer-flow-registry/blob/main/catalog/extensions/knowledge-suite.json'
const release = 'https://pypi.org/project/deerflow-extension-knowledge-suite/0.1.0/'
const host = 'https://github.com/bytedance/deer-flow/issues/9155#issuecomment-7726603080'

export function PersonalProjects({projects}: {projects: Project[]}) {
  const {t, href, lang} = useLocale()
  const project = projects.find(p => p.key === 'suite')
  const recent = recentProjects(projects)
  const count = projects.length
  return <section className="paper-section">
    <Heading id="personal-projects" more={{
      path:'/projects#personal-projects',
      label:t('全部 ' + count + ' 个项目', count === 1 ? 'All projects' : 'All ' + count + ' projects'),
    }}>
      {t('个人项目','Personal projects')}
    </Heading>
    {project && <article className="spotlight" data-project={project.key}>
      <div>
        <h3><a href={href('/projects#knowledge')}>WeKnora Knowledge Suite</a></h3>
        <p>{t(
          '我为 DeerFlow 开发并维护这个知识库扩展。对话时可以指定要查的文件，拿到回答后，点开引用就能回到原文。',
          'I built and maintain this extension for DeerFlow. Choose the files a chat can search, then follow each citation back to the original document.'
        )}</p>
        <div className="references">
          <RepoLink href={project.url}>{t('项目仓库','Repository')}</RepoLink>
          <Out href={release}>PyPI 0.1.0</Out>
          <Out href={registry}>{t('扩展目录','Extension catalog')}</Out>
        </div>
      </div>
      <figure className="live-figure">
        <Preview photo="wiki"/>
      </figure>
    </article>}
    {recent.length > 0 && <div className="recent-projects">
      {recent.map(item => {
        const text = projectCopy(item)?.[lang].summary || item.description || item.language
        return <article key={item.key} data-project={item.key}>
          <h3><RepoLink href={item.url}>{item.name}</RepoLink></h3>
          {text && <p>{text}</p>}
        </article>
      })}
    </div>}
  </section>
}

function Suite({item}: {item: Project}) {
  const {t} = useLocale()
  return <article className="entry featured-project" data-project={item.key} id="knowledge">
    <div className="media project-pictures">
      <Preview photo="library"/>
      <Preview photo="timeline"/>
    </div>
    <div className="entry-text">
      <h3>WeKnora Knowledge Suite</h3>
      <p>{t(
        '我负责 DeerFlow 侧的知识中心扩展，代码托管在 DeerFlow 组织下。WeKnora 负责存储、解析和检索。',
        'I maintain the knowledge center extension in the DeerFlow organization. WeKnora handles storage, parsing and retrieval.'
      )}</p>
      <p><strong>{t('文档入库。','Library. ')}</strong>{t(
        '创建知识库、上传文件夹，再沿着时间线查看文档从上传到可检索的每一步。',
        'Create a knowledge base, upload a folder and follow a document from upload to indexing on a timeline.'
      )}</p>
      <p><strong>{t('对话检索。','Retrieval. ')}</strong>{t(
        '可以把检索范围限制在指定文件内，回答会标出引用来源，方便回到原文核对。',
        'Narrow the search to individual files. Each citation takes you to the source so you can verify the answer.'
      )}</p>
      <div className="references">
        <RepoLink href={item.url}>{t('项目仓库','Repository')}</RepoLink>
        <Out href={release}>PyPI 0.1.0</Out>
        <Out href={host}>{t('托管讨论','Hosting discussion')}</Out>
        <Out href={registry}>{t('维护者记录','Maintainers')}</Out>
        <Preview photo="retrieval">{t('检索示例','Example query')}</Preview>
      </div>
    </div>
  </article>
}

function useDetails(item: Project) {
  const {t,lang} = useLocale()
  const code = item.url + '/blob/main/'
  switch (item.key) {
    case 'rangecode': return {
      name: item.name,
      text: t('我用 Python 写的终端编程助手。它沿着调用链读代码，列出计划，等我确认后再编辑文件。恢复上次会话用',
        'My Python coding assistant traces calls, proposes a plan and waits for approval before editing files. Resume the last session with'),
      example: 'uv run python -m agents.main --resume',
      links: [
        [t('会话恢复','Resume a session'), code + 'agents/main.py#L406-L425'],
        [t('会话存储','Session storage'), code + 'agents/session.py'],
      ],
    }
    case 'great-skills': return {
      name: 'Great Skills',
      text: t('我把源码追踪、流程图绘制、技术翻译和 PR 选题整理成四个技能。下面的 SSE 示例记录了后台任务的事件怎样经由网关送到客户端。',
        'Four tools for tracing calls, drawing diagrams, translating technical writing and finding issues to work on. The SSE example tracks how events reach the client through the gateway.'),
      links: [
        [t('调用树原文','Call tree'), code + 'skills/write-call-chain/references/gateway-sse.md'],
        [t('流程图示例','Flowchart'), photos.flowchart.src],
        [t('示例源码','Example source'), code + 'skills/draw-call-chain/assets/gateway-sse-example.html'],
      ],
    }
    case 'english-study': return {
      name: 'WordBook',
      text: t('一个 Windows 桌面单词本。读英文时只记单词在当前语境里的意思，复习时只看没掌握的词。释义和发音都缓存在本地。',
        'A Windows vocabulary notebook that saves words in context and only quizzes me on the ones I still need to learn. Definitions and pronunciations stay on my machine.'),
      links: [[t('程序入口','Entry point'), code + 'main.py']],
    }
    case 'llm-campus-token-flash-sale-platforms': return {
      name: t('校园 LLM 额度抢购后端','Campus LLM quotas'),
      text: t('用 Redis 和 Lua 校验库存和领取资格，再通过 RabbitMQ 异步创建订单。仓库缺少部分文件，目前适合阅读后端设计，不能直接用于发放额度。',
        'Redis and Lua check stock and eligibility before orders enter a RabbitMQ queue. Some files are missing, so the repository is useful for studying the design rather than issuing live quotas.'),
      links: [
        [t('库存校验','Stock checks'), code + 'src/main/resources/seckill.lua'],
        [t('订单消费','Order consumer'), code + 'src/main/java/com/hmdp/listener/SeckillVoucherListener.java'],
      ],
    }
    case 'range-portfolio': return {
      name: t('个人网站','Personal website'),
      text: t('这个网站的源码。项目、贡献和笔记目录来自 GitHub，浏览器在访问时按需更新。',
        'The source code for this site. It reads public projects, pull requests and notes from GitHub on demand.'),
    }
    default: return {name: item.name, text: projectCopy(item)?.[lang].summary || item.description || item.repo}
  }
}

export function Software({item}: {item: Project}) {
  const {t} = useLocale()
  const details = useDetails(item)
  if (item.key === 'suite') return <Suite item={item}/>
  return <article className="entry software" data-project={item.key}>
    <div className="software-name">
      <h3>{details.name}{item.archived ? t('（已归档）',' (archived)') : ''}</h3>
    </div>
    <div className="entry-text">
      <p>{details.text}{details.example && <> <code>{details.example}</code>{t('。','.')}</>}</p>
      <div className="references">
        <RepoLink href={item.url}>{t('项目仓库','Repository')}</RepoLink>
        {details.links?.map(([label,url]) => url === photos.flowchart.src
          ? <Preview key={url} photo="flowchart">{label}</Preview>
          : <Out key={url} href={url}>{label}</Out>)}
      </div>
    </div>
  </article>
}
