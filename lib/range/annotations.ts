import index from './editorial.json'
import type {Pull,Project} from './data'

type Copy = {title:string;summary:string}
type Entry = {id:string;source:string;day:string;zh:Copy;en:Copy}

export function copyIndex(rows:Entry[]){
  const map = new Map(rows.map(row=>[row.id,row]))
  return (id:string,source?:string) => {
    const entry=map.get(id)
    return entry && entry.source===source ? entry : undefined
  }
}
export const annotation = copyIndex(index.items)
export function pullCopy(p:Pull){
  return p.status==='closed'? undefined : annotation('pull:'+p.repo+'#'+p.number,p.title)
}
export const projectCopy = (item:Project) => annotation('project:'+item.repo,item.description)
