import {useSyncExternalStore, type ReactNode} from 'react'
import {List, Rows2} from 'lucide-react'
import {useLocale} from './locale'

const preference = 'rangeegnar:range-portfolio:compact'
const changed = 'range:layout'
let ephemeral: boolean | undefined

function current() {
  try {return ephemeral ?? (localStorage.getItem(preference) === '1')}
  catch {return ephemeral ?? false}
}
function observe(notify:()=>void) {
  const storage = (event:StorageEvent) => {
    if (event.key===preference || event.key===null) { ephemeral=undefined;notify() }
  }
  window.addEventListener('storage',storage)
  window.addEventListener(changed,notify)
  return ()=>{
    window.removeEventListener('storage',storage)
    window.removeEventListener(changed,notify)
  }
}
function toggle() {
  const next = !current()
  try {localStorage.setItem(preference,next?'1':'0'); ephemeral=undefined}
  catch {ephemeral=next}
  window.dispatchEvent(new Event(changed))
}

export function ArchiveTitle({children}:{children:ReactNode}) {
  const {t}=useLocale()
  const compact=useSyncExternalStore(observe,current,()=>false)
  const Icon=compact?Rows2:List
  const action=compact?t('显示摘要','Show summaries'):t('收起摘要','Hide summaries')
  return <div className="archive-title">
    <h1>{children}</h1>
    <button type="button" className="view-switch" onClick={toggle} aria-expanded={!compact}
      title={action} aria-label={action}>
      <Icon size={17} aria-hidden="true" strokeWidth={1.7}/>
      <span>{action}</span>
    </button>
  </div>
}

// Group the filtered result, not the source, so empty dates vanish with their last row.
export function Journal<T>({items,day,children}:{items:T[];day:(item:T)=>string;children:(item:T)=>ReactNode}){
  const groups = new Map<string,T[]>()
  for (const item of items){
    const date=day(item)
    if(!groups.has(date))groups.set(date,[])
    groups.get(date)!.push(item)
  }
  return <div className="journal">
    {[...groups.entries()].map(([date,rows])=><div key={date} className="date-group">
      <div className="date-rail">{date && <time dateTime={date}>{date}</time>}</div>
      <div className="date-entries">{rows.map(children)}</div>
    </div>)}
  </div>
}
