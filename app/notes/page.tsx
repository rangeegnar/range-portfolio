import {Site} from '../../components/range/site'
import {portfolio} from '../../lib/range/store'
export const metadata={title:'技术笔记'}
export const dynamic='force-dynamic'
export default async function Page(){
  return <Site page="notes" initial={await portfolio.peek()}/>
}
