import {useState} from 'react'
import {deer, sandbox, k8s, sgl, repoName} from './content'
import {Icon} from './icons'
import {Picture} from './picture'

const marks = new Map([
  [deer, {src:'/images/deer.svg', style:'deer'}],
  [sandbox.toLowerCase(), {src:'/images/opensandbox.svg', style:'sandbox'}],
  [k8s, {src:'/images/k8s.png', style:'kubernetes'}],
  [sgl, {src:'/images/sglang.png', style:'sglang'}],
])

export function logoChoices(repo:string) {
  // Never use URLs from a README, a model response or the browser cache as image sources.
  const match = /^([a-z\d](?:[a-z\d-]{0,37}[a-z\d])?)\/[\w.-]+$/i.exec(repo)
  if (!match) return []
  const avatar = 'https://avatars.githubusercontent.com/'+match[1].toLowerCase()+'?s=96'
  const mark = marks.get(repo.toLowerCase())
  return mark ? [mark.src,avatar] : [avatar]
}

type Props = {repo:string;compact?:boolean}

function Identity({repo,compact}:Props) {
  const [attempt,setAttempt] = useState(0)
  const src = logoChoices(repo)[attempt]
  const mark = attempt === 0 ? marks.get(repo.toLowerCase()) : undefined
  const label = repoName(repo)
  const compactClass = compact ? ' repo-compact' : ''
  const fail = () => setAttempt(attempt+1)
  // SGLang ships as a complete wordmark. Only repeat its name if the image fails.
  if (mark?.style === 'sglang') {
    return <Picture key={src} src={src} className={'sglang'+compactClass} alt={label}
      width={2392} height={728} onError={fail}/>
  }
  return <span className={'wordmark '+(mark?.style || 'generic-repo')+compactClass}>
    {src ? <Picture key={src} src={src} className={mark ? (mark.style === 'kubernetes' ? 'k8s' : 'repo-mark') : 'repo-avatar'}
      alt="" width={36} height={36} referrerPolicy="no-referrer" onError={fail}/>
      : <Icon name="mark-github"/>}
    <span className="repo-label">{label}</span>
  </span>
}

// Reset the fallback chain when a row changes repository after live filtering.
export function RepositoryLogo(props:Props) {
  return <Identity key={props.repo} {...props}/>
}
