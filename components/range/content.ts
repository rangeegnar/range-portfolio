import type {Pull} from '../../lib/range/data'
import {pullCopy} from '../../lib/range/annotations'
import stories from '../../lib/range/stories.json'
import type {Language} from './routes'

export const deer = 'bytedance/deer-flow'
export const sandbox = 'opensandbox-group/OpenSandbox'
export const k8s = 'kubernetes/kubernetes'
export const sgl = 'sgl-project/sglang'
const names: Record<string, string> = {
  [deer]: 'DeerFlow', [sandbox.toLowerCase()]: 'OpenSandbox', [k8s]: 'Kubernetes', [sgl]: 'SGLang',
  'ray-project/ray': 'Ray',
}
export const repoName = (key: string) => names[key.toLowerCase()] || key.split('/')[1] || key

const writing: Record<string,Record<Language,string>> = stories
export function pullSummary(p:Pull,lang:Language) {
  if (p.status === 'closed') return ''
  return writing[p.repo+'#'+p.number]?.[lang] || pullCopy(p)?.[lang].summary || ''
}

// Keep the author's chosen lead, then surface recent work without repeating it.
export function highlights(prs:Pull[],lang:Language,short:boolean) {
  const chosen = Object.keys(writing).find(id=>prs.some(p=>p.repo+'#'+p.number===id))
  const items = prs.map(p=>({id:p.repo+'#'+p.number,text:pullSummary(p,lang)})).filter(p=>p.text)
  const lead = items.find(p=>p.id===chosen)
  return (lead ? [lead,...items.filter(p=>p!==lead)] : items).slice(0,short?1:2)
}

const summaries:Record<string,string>={
  'bytedance/deer-flow#9256':'用 Tab 把下一句建议填入草稿，发送前仍可编辑',
  'bytedance/deer-flow#9216':'修复任务已完成、重试请求却一直等待的问题',
  'bytedance/deer-flow#9282':'等待配置加载完成，避免漏掉后续对话建议',
  'bytedance/deer-flow#9063':'在侧栏显示对话和定时任务的运行状态',
  'opensandbox-group/OpenSandbox#3713':'启动失败时，清理临时的 execd 容器',
  'opensandbox-group/OpenSandbox#3826':'卸载工具缺失或超时时，继续清理 Docker 资源',
  'opensandbox-group/OpenSandbox#3859':'流式响应复用反向代理缓冲区',
  'opensandbox-group/OpenSandbox#3818':'恢复 Docker 出站代理意外中断的暂停状态',
  'opensandbox-group/OpenSandbox#3817':'Docker 容器查询超时后，重试沙箱过期处理',
  'opensandbox-group/OpenSandbox#3776':'补充重启后过期沙箱清理共享 OSSFS 挂载的测试',
  'bytedance/deer-flow#9388':'给 RedisStreamBridge 增加 Redis Cluster 支持',
  'kubernetes/kubernetes#145270':'把 PodSpec.RuntimeClassName 迁移到声明式校验',
  'sgl-project/sglang#61863':'记录在 A2 上部署和调优 Qwen3.8-27B 的过程',
}
const english: Record<string, [string, string]> = {
  'bytedance/deer-flow#9388': ['Redis Cluster', 'Support Redis Cluster in RedisStreamBridge'],
  'bytedance/deer-flow#9256': ['Editable drafts', 'Press Tab to edit a suggested reply before sending it'],
  'bytedance/deer-flow#9282': ['Follow-up prompts', 'Wait for settings to load before suggesting the next message'],
  'bytedance/deer-flow#9216': ['Run retries', 'Return the saved result when a retry arrives after stream cleanup'],
  'bytedance/deer-flow#9063': ['Sidebar status', 'Show chat and scheduled task status in the sidebar'],
  'opensandbox-group/OpenSandbox#3859': ['Buffer reuse', 'Reuse reverse proxy buffers when streaming responses'],
  'opensandbox-group/OpenSandbox#3818': ['Egress recovery', 'Recover interrupted pauses of Docker egress sidecars'],
  'opensandbox-group/OpenSandbox#3817': ['Expiry retries', 'Retry sandbox expiration when a Docker lookup times out'],
  'opensandbox-group/OpenSandbox#3776': ['Mount tests', 'Test shared OSSFS mount cleanup after a restart'],
  'opensandbox-group/OpenSandbox#3826': ['Unmount errors', 'Continue Docker cleanup when the OSSFS unmount tool is missing or times out'],
  'opensandbox-group/OpenSandbox#3713': ['Startup cleanup', 'Remove temporary execd containers when sandbox startup fails'],
  'kubernetes/kubernetes#145270': ['Validation', 'Move PodSpec.RuntimeClassName to declarative validation'],
  'sgl-project/sglang#61863': ['A2 deployment', 'Document how to deploy and tune Qwen3.8-27B on A2'],
}
export function cleanPull(p: Pull, lang: Language = 'zh') {
  const id = p.repo + '#' + p.number
  return (lang === 'en' ? english[id]?.[1] : summaries[id]) || pullCopy(p)?.[lang].title || p.title
}
// Short captions belong to known contributions only. Never use this map to choose which PRs to show.
const captions: Record<string, string> = {
  'bytedance/deer-flow#9388': 'Redis 集群',
  'bytedance/deer-flow#9256': '草稿编辑',
  'bytedance/deer-flow#9282': '建议加载',
  'bytedance/deer-flow#9216': '重试处理',
  'bytedance/deer-flow#9063': '侧栏状态',
  'opensandbox-group/OpenSandbox#3859': '缓冲区复用',
  'opensandbox-group/OpenSandbox#3818': '出站代理恢复',
  'opensandbox-group/OpenSandbox#3817': '过期重试',
  'opensandbox-group/OpenSandbox#3776': '挂载清理测试',
  'opensandbox-group/OpenSandbox#3826': '卸载异常处理',
  'opensandbox-group/OpenSandbox#3713': '启动清理',
  'kubernetes/kubernetes#145270': '声明式校验',
  'sgl-project/sglang#61863': 'A2 部署与调优',
}
export function pullCaption(p: Pull, lang: Language = 'zh') {
  const id = p.repo + '#' + p.number
  return (lang === 'en' ? english[id]?.[0] : captions[id]) || pullCopy(p)?.[lang].title || p.title
}
export function matchText(query: string, ...words: string[]) {
  const text = words.join(' ').normalize('NFKC').toLowerCase()
  return query.normalize('NFKC').toLowerCase().trim().split(/\s+/).every(q => text.includes(q))
}
