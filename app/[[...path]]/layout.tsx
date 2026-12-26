import {langTag, locatePage} from '../../components/range/routes'
import {themeScript} from '../../components/range/theme'
import '../globals.css'
import '../archive.css'
import '../small.css'

type Props = {children: React.ReactNode; params: Promise<{path?: string[]}>}

export default async function RootLayout({children, params}: Props) {
  const route = locatePage((await params).path)
  return <html lang={langTag(route?.lang ?? 'zh')} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{__html: themeScript}}/></head>
    <body>{children}</body>
  </html>
}
