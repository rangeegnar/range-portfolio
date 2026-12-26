import {Site} from '../../components/range/site'
import {portfolio} from '../../lib/range/store'
export const metadata={title:'项目'}
export const dynamic='force-dynamic'
export default async function Page(){
  return <Site page="projects" initial={await portfolio.peek()}/>
}
