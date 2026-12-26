import type {Pull} from '../../lib/range/data'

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
export const cleanPull=(p:Pull)=>summaries[p.repo+'#'+p.number]||p.title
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
export const pullCaption = (p: Pull) => captions[p.repo + '#' + p.number] || p.title
export const matchText=(query:string,...words:string[])=>query.toLowerCase().trim().split(/\s+/).every(q=>words.join(' ').toLowerCase().includes(q))
