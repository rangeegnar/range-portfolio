import type {ReactNode} from 'react'
import {ArrowRight} from 'lucide-react'
import {Icon} from './icons'
import {useLocale} from './locale'
import {sitePath} from './paths'

export function Out({href, children, className}: {href: string; children: ReactNode; className?: string}) {
  return <a href={sitePath(href)} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
}

export function RepoLink({href, children}: {href: string; children: ReactNode}) {
  return <Out href={href} className="icon-link"><Icon name="mark-github"/><span>{children}</span></Out>
}

type HeadingProps = {
  id?: string
  children: ReactNode
  more?: {path: string; label: string}
}
export function Heading({id, children, more}: HeadingProps) {
  const {href} = useLocale()
  return <div className="section-line">
    <h2 className="section-heading" id={id}>{children}</h2>
    {more && <a className="section-link" href={href(more.path)}>
      {more.label}<ArrowRight size={16} strokeWidth={1.65} aria-hidden="true"/>
    </a>}
  </div>
}
