import {notFound} from 'next/navigation'
import {Site} from '../../components/range/site'
import {description, localPath, locatePage, pages, pageTitle} from '../../components/range/routes'
import {portfolio} from '../../lib/range/store'

type Props = {params: Promise<{path?: string[]}>}
export const dynamic = 'force-dynamic'

export async function generateMetadata({params}: Props) {
  const route = locatePage((await params).path)
  if (!route) return {}
  const {page, lang} = route
  const path = pages[page].path
  return {
    title: pageTitle(page, lang), description: description[lang], icons: {icon: '/images/profile.jpg'},
    alternates: {languages: {'zh-CN': localPath(path, 'zh'), en: localPath(path, 'en')}},
  }
}

export default async function Page({params}: Props) {
  const route = locatePage((await params).path)
  if (!route) notFound()
  return <Site {...route} initial={await portfolio.peek()}/>
}
