import revisions from '../../lib/range/revisions.json'
import type {Note} from '../../lib/range/data'

// The annotation and date belong to this specific public blob. Never reuse them for an edited file.
const descriptions: Record<string, string> = {
  'deerflow/deerflow系统架构.md': '顺着一次请求看网关、后端服务和智能体运行时分别做了什么。',
  'opensandbox/Opensandbox 架构.md': '一个沙箱从创建到执行命令，哪些请求走控制面，哪些请求走数据面？',
  'MIT-65840/MapReduce.md': '梳理 Map 和 Reduce 两个阶段的执行顺序，以及主节点怎样记录任务进度。',
  'k8s/use.md': '整理 Kubernetes 的核心组件和各自的职责。',
  'RSI/study.md': '不同的模型需要不同的运行框架。怎样根据可观测数据改进编程智能体？',
  'opensandbox/opensandbox 链路.md': '从创建、查询到执行，追踪 OpenSandbox 如何把请求交给 Docker 容器。',
  'deerflow/Linux Docker 部署 DeerFlow 和 OpenSandbox.md': '在一台 Linux 主机上准备目录、安装依赖，并接通智能体、沙箱和知识库。',
  'deerflow/分布式部署教程.md': '从 VMware 创建虚拟机开始，记录安装 Ubuntu、配置网络和远程连接的步骤。',
  'opensandbox/Firecracker.md': '从宿主机、客户机和 KVM 之间的关系，看 microVM 如何减少虚拟化开销。',
  'opensandbox/docker.md': '从终端输入一条命令开始，看 Docker CLI 怎样选择主机并向引擎发出请求。',
  'opensandbox/k8s.md': '以 kube-apiserver 为起点，梳理资源操作和 List/Watch 机制。',
  'opensandbox/opendsandbox-use.md': '初始化服务端配置，用 Python SDK 启动和操作一个沙箱。',
  'opensandbox/opensandbox 文件目录.md': '按目录整理 API、中间件和服务层的分工，方便顺着请求查找代码。',
  'MIT-65840/READ.md': 'MIT 6.5840 第一讲：分布式系统中的抽象、可扩展性、可用性与一致性。',
  'k8s/bug.md': '两个工作节点同时连不上时，怎样检查网卡地址、重启网络服务和续租 IP。',
  'MIT-65840/paper/translate/atomicity-ch9.md': '从串行化和两阶段加锁，到多个节点怎样共同提交一次事务。',
  'MIT-65840/paper/translate/aurora.md': 'Aurora 如何在分布式存储中兼顾数据库的写入吞吐量和数据持久性。',
  'MIT-65840/paper/translate/craq.md': '在链式复制的基础上，让多个副本分担读请求，同时保持一致性。',
  'MIT-65840/paper/translate/gfs.md': '面对大文件、顺序读写和频繁的机器故障，GFS 怎样组织数据与副本？',
  'MIT-65840/paper/translate/mapreduce.md': '论文译文：用两个函数描述分布式计算，把任务调度和故障恢复交给运行时。',
  'MIT-65840/paper/translate/raft-extended.md': 'Raft 把共识问题拆分成选举、日志复制和安全性三个部分。',
  'MIT-65840/paper/translate/thekkath-frangipani.md': '多个文件服务器如何共享底层存储，并协调对文件系统的并发访问。',
  'MIT-65840/paper/translate/vm-ft.md': '借助确定性重放同步主备虚拟机，让备用机器能在故障后接手运行。',
  'MIT-65840/paper/translate/zookeeper.md': '从接口和一致性保证出发，理解分布式应用怎样用 ZooKeeper 协调多个进程。',
}
const known: Record<string, {sha: string; day: string}> = revisions
export function indexNote(item: Note) {
  const current = known[item.path]
  const verified = !!current && current.sha === item.sha
  return {
    ...item,
    day: verified ? current.day : '',
    description: verified ? descriptions[item.path] || '' : '',
  }
}
