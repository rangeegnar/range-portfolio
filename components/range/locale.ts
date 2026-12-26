import {createContext, useContext} from 'react'
import {localPath, type Language} from './routes'

export const Locale = createContext<Language>('zh')

export function useLocale() {
  const lang = useContext(Locale)
  const english = lang === 'en'
  return {
    lang, english,
    t: (zh: string, en: string) => english ? en : zh,
    href: (path: string) => localPath(path, lang),
  }
}
