import type { Metadata } from 'next'
import {themeScript} from '../components/range/theme'
import './globals.css'
import './archive.css'
import './small.css'

export const metadata: Metadata = {
  title: {default: 'Range · 智能体运行时与沙箱', template: '%s · Range'},
  description: 'Range（@rangeegnar）的个人主页。智能体开发工具、DeerFlow 和 OpenSandbox 开源贡献，以及分布式系统和沙箱技术笔记。',
  icons: {icon: '/images/profile.jpg'},
}
export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="zh-CN" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html: themeScript}}/></head>
    <body>{children}</body>
  </html>
}
