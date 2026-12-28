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
- **项目**：先列开源贡献，再列个人项目。[WeKnora Knowledge Suite](https://github.com/deer-flow/deerflow-extension-knowledge-suite) 是我开发维护的个人项目，代码托管在 DeerFlow 组织下，个人镜像不重复展示。首页在它下方展示最近新建的两个公开原创项目，按 GitHub 创建时间排序，不按最后一次推送排序。网站本身和已归档项目只在完整列表展示；笔记仓库、个人资料仓库、私有仓库和 fork 不参与。没有双语介绍时先显示仓库名和已有描述或语言。
- **开源贡献**：按上游仓库、状态和关键词检索，可直接输入 PR 编号。只展示进行中（含草稿）和已合并的记录。关闭未合并的 PR 不进入页面、筛选、计数或接口响应；重新打开后会随下次同步恢复。
- **技术笔记**：目录仅来自 [range-study](https://github.com/rangeegnar/range-study)。首页展示最近的三篇原创笔记，标题打开原文，主题进入相应分类。笔记与 PR 都按日期分组，可收起摘要快速浏览。这个偏好保存在当前浏览器中，跨语言和栏目共用。
- **检索**：点击项目旁的“进行中”或“已合并”可以查看[对应仓库的贡献](https://rangeegnar.github.io/range-portfolio/contributions/?repo=bytedance%2Fdeer-flow&state=open)。可以用中英文搜索标题、摘要和 PR 编号，例如 [sync.Pool](https://rangeegnar.github.io/range-portfolio/contributions/?q=sync.Pool)。收起摘要不影响搜索。切换语言、刷新及分享时保留筛选条件，可按 Esc 清空输入框。
- **阅读**：点击 WeKnora 截图可以放大、用左右键或滑动切换，用 Esc 关闭。Great Skills 的调用链示例也可以原尺寸查看。打印时自动使用浅底、隐藏导航和筛选控件。

GitHub Pages 先显示构建时的公开快照。首次访问时，浏览器匿名请求 GitHub；三个栏目各自在该浏览器中缓存一小时，四个页面共用。重新打开页面、切回标签页或恢复窗口焦点时只更新到期的栏目，不在后台轮询。遇到限流或网络故障时保留上次结果，等重试时间到了再由访问触发。禁用本地存储后仍能浏览，但不能跨页面复用缓存。Next.js 版改由服务端共享一小时缓存。

## GitHub Pages 发布

在 `main` 分支安装依赖后运行 `npm run build:pages`。生成的 `pages-dist/` 对应网站的 `/range-portfolio/` 路径，包含四个页面各自的中英文 HTML、静态资源和 `.nojekyll`。

正式站由 [GitHub Actions](.github/workflows/portfolio.yml) 将静态产物发布到 Pages。推送到 `main` 或手动运行会立即检查。定时任务在每小时的第 08、23、38、53 分钟尝试触发；[时间检查](scripts/cadence.mjs) 会在过去 60 分钟内已有成功同步时跳过构建和模型。数据无变化也算一次成功同步，跳过的检查不续期，失败后下一次可重试。GitHub 可能延迟或漏跑，不能保证每小时准时更新。无需本地定时任务。

定时同步只在数据有变化时部署，不往主分支写机器人提交。浏览器可先发现新项目，双语摘要随下一次成功生成并发布的静态页面提供，重新载入页面即可查看。访问网站不会调用模型。

### 双语介绍的更新

1. 读取公开的 `rangeegnar/range-study` 笔记、外部开源贡献、个人项目 README。只处理公开内容，不读取评论，不下载或执行外部项目代码。保留人工撰写的介绍和与文件版本匹配的笔记摘要。
2. 对新笔记或改过的 Markdown、尚无手写介绍的公开 PR 和项目，按内容指纹去重。向华东师大 `ecnu-plus` 串行提交有限的相关段落、PR 描述和改动片段，每轮最多 8 次。不要在公开资料中放敏感信息。只有中英文标题和简述来自模型，链接、日期、作者和状态由 GitHub 数据决定。
3. 生成的双语文字随站点发布到 `range-digest.json`。后续构建读取上次发布的结果。无效输出不能替换有效内容；遇到限流时保留旧记录，未匹配到当前版本的笔记暂时只显示原文标题和链接。模型摘要可能有误，以链接原文为准。

密钥只放在 **Settings → Secrets and variables → Actions → Repository secrets → ECNU_API_KEY**，不进客户端、源码或发布包。更新密钥后可在 Actions 的 **Refresh Range portfolio** 手动运行。采集步骤仅使用只读 GitHub token；模型步骤仅有 ECNU 密钥；独立部署作业只接收静态产物。公开仓库不要把不受信任的 PR 代码放进任何有密钥的作业。

## 代码与素材

开源贡献优先使用已配置的项目标志。没有配置或加载失败时，使用上游仓库拥有者的 GitHub 头像（例如 Ray 使用 ray-project）。头像不一定是项目本身的商标，若无法加载则显示 GitHub 图标。新仓库由公开 PR 发现，不会因配置了名称或标志而凭空出现。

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
