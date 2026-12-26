# Range 的个人网站

记录我在 DeerFlow、OpenSandbox 等项目里的开源贡献，以及自己做的开发工具和[技术笔记](https://github.com/rangeegnar/range-study)。

![个人网站首页预览](docs/preview.png)

## 本地运行

需要 Node.js 22.13 或更高版本及 npm。无需登录，也不用配置 GitHub Token。

```sh
git clone https://github.com/rangeegnar/range-portfolio.git
cd range-portfolio
npm ci
npm run preview:local
```

打开 [http://127.0.0.1:4326](http://127.0.0.1:4326)。网站使用 Next.js、React 和 TypeScript，动态同步需要 Node.js 服务端。

## 内容与更新

- **项目**：先列开源贡献，再列个人项目。[WeKnora Knowledge Suite](https://github.com/deer-flow/deerflow-extension-knowledge-suite) 是我开发维护的个人项目，代码托管在 DeerFlow 组织下，个人镜像不重复展示。
- **开源贡献**：按上游仓库、状态和关键词检索，可直接输入 PR 编号。只展示进行中（含草稿）和已合并的记录。关闭未合并的 PR 不进入页面、筛选、计数或接口响应；重新打开后会随下次同步恢复。
- **技术笔记**：目录仅来自 [range-study](https://github.com/rangeegnar/range-study)，原文在 GitHub 阅读。

三个栏目独立缓存一小时。页面先显示已保存的内容；打开页面时检查缓存，只有到期的栏目才请求 GitHub。无人访问时不轮询。并发请求在同一服务实例内合并。限流或网络失败时保留上次结果，到重试时间后由下次访问触发。进程重启后可从仓库内的公开快照恢复。

## 代码与素材

- [页面组件](components/range) · [配色与排版](app/globals.css) · [移动端](app/small.css)
- [公开数据来源](lib/range/github.ts) · [同步与缓存](lib/range/sync.ts) · [PR 展示规则](lib/range/visibility.ts)
- [项目截图、头像、标志与字体来源](SOURCES.md)

## 测试与生产运行

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm start
```
