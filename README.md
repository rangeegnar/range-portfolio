# Range 的个人网站

[访问网站](https://rangeegnar.github.io/range-portfolio/) · [English](https://rangeegnar.github.io/range-portfolio/en/) · [项目](https://rangeegnar.github.io/range-portfolio/projects/) · [开源贡献](https://rangeegnar.github.io/range-portfolio/contributions/) · [技术笔记](https://rangeegnar.github.io/range-portfolio/notes/)

记录我在 DeerFlow、OpenSandbox 等项目里的开源贡献，以及自己做的开发工具和[技术笔记](https://github.com/rangeegnar/range-study)。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <img alt="个人网站首页预览" src="docs/preview.png">
</picture>

## 本地运行

需要 Node.js 22.13 或更高版本及 npm。无需登录，也不用配置 GitHub Token。

```sh
git clone https://github.com/rangeegnar/range-portfolio.git
cd range-portfolio
npm ci
npm run preview:local
```

打开 [http://127.0.0.1:4326](http://127.0.0.1:4326)。本地预览使用 Next.js。公开网站是同一套 React 和 TypeScript 组件生成的静态页面，无需运行 Node.js 服务端。

## 内容与更新

- **语言与外观**：右上角在中文与 English 之间切换，页面地址中的 `/en/` 可以直接分享。两种语言使用相同的 GitHub 数据和来源链接。未收录的新内容保留 GitHub 原文。日夜模式初次跟随系统，手动选择保存在浏览器里。
- **项目**：先列开源贡献，再列个人项目。[WeKnora Knowledge Suite](https://github.com/deer-flow/deerflow-extension-knowledge-suite) 是我开发维护的个人项目，代码托管在 DeerFlow 组织下，个人镜像不重复展示。
- **开源贡献**：按上游仓库、状态和关键词检索，可直接输入 PR 编号。只展示进行中（含草稿）和已合并的记录。关闭未合并的 PR 不进入页面、筛选、计数或接口响应；重新打开后会随下次同步恢复。
- **技术笔记**：目录仅来自 [range-study](https://github.com/rangeegnar/range-study)，原文在 GitHub 阅读。
- **检索**：点击项目旁的“进行中”或“已合并”可以查看[对应仓库的贡献](https://rangeegnar.github.io/range-portfolio/contributions/?repo=bytedance%2Fdeer-flow&state=open)。搜索支持中英文和 PR 编号，筛选条件会留在网址中，切换语言、刷新及分享时保留。清空输入框可按 Esc。
- **阅读**：点击 WeKnora 截图可以放大、用左右键或滑动切换，用 Esc 关闭。Great Skills 的调用链示例也可以原尺寸查看。打印时自动使用浅底、隐藏导航和筛选控件。

GitHub Pages 先显示构建时的公开快照。首次访问时，浏览器匿名请求 GitHub；三个栏目各自在该浏览器中缓存一小时，四个页面共用。再次打开页面时只更新到期的栏目，不在后台轮询。遇到限流或网络故障时保留上次结果，等重试时间到了再由访问触发。禁用本地存储后仍能浏览，但不能跨页面复用缓存。Next.js 版改由服务端共享一小时缓存。

## GitHub Pages 发布

在 `main` 分支安装依赖后运行 `npm run build:pages`。生成的 `pages-dist/` 对应网站的 `/range-portfolio/` 路径，包含四个页面各自的中英文 HTML、静态资源和 `.nojekyll`。

模板或样式变更后，把该目录的**内容**同步到独立的 `gh-pages` 分支根目录并提交推送。只发布生成文件，不上传本地配置或凭据。GitHub Pages 使用该分支的 `/ (root)` 目录。公开的项目、PR 状态和笔记目录更新无需重新部署。

## 代码与素材

- [页面组件](components/range) · [配色与排版](app/globals.css) · [移动端](app/small.css)
- [公开数据来源](lib/range/github.ts) · [浏览器缓存](lib/range/browser.ts) · [同步规则](lib/range/sync.ts) · [PR 展示规则](lib/range/visibility.ts)
- [项目截图、头像、标志与字体来源](SOURCES.md)

## 测试与生产运行

```sh
npm test
npm run typecheck
npm run lint
npm run build:pages
npm run build
npm start
```
