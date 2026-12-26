import {sitePath} from './paths'

export const languages = ['zh', 'en'] as const
export type Language = typeof languages[number]
export const pages = {
  home:          {path: '/',              zh: '首页',     en: 'Home'},
  projects:      {path: '/projects',      zh: '项目',     en: 'Projects'},
  contributions: {path: '/contributions', zh: '开源贡献', en: 'Contributions'},
  notes:         {path: '/notes',         zh: '技术笔记', en: 'Notes'},
} as const
export type PageName = keyof typeof pages
export const pageNames = Object.keys(pages) as PageName[]
export const langTag = (lang: Language) => lang === 'en' ? 'en' : 'zh-CN'
export const opposite = (lang: Language): Language => lang === 'en' ? 'zh' : 'en'

export function locatePage(segments: string[] = []): {page: PageName; lang: Language} | null {
  const lang = segments[0] === 'en' ? 'en' : 'zh'
  const path = lang === 'en' ? segments.slice(1) : segments
  if (path.length > 1) return null
  const page = pageNames.find(key => pages[key].path === '/' + (path[0] ?? ''))
  return page ? {page, lang} : null
}

export function localizedRoute(path: string, lang: Language) {
  const route = path.split(/[?#]/, 1)[0]
  if (lang === 'zh' || !pageNames.some(key => pages[key].path === route)) return path
  return '/en' + (route === '/' ? path.slice(1) : path)
}
export const localPath = (path: string, lang: Language) => sitePath(localizedRoute(path, lang))
export const pageTitle = (page: PageName, lang: Language) => {
  if (page === 'home') return lang === 'en' ? 'Range · Agent runtimes and sandboxes' : 'Range · 智能体运行时与沙箱'
  return pages[page][lang] + ' · Range'
}
export const description = {
  zh: 'Range（@rangeegnar）的开源贡献、个人项目与技术笔记。关注智能体运行时、沙箱和分布式系统。',
  en: 'Open source contributions, projects and technical notes by Range (@rangeegnar), focused on agent runtimes, sandboxes and distributed systems.',
}
