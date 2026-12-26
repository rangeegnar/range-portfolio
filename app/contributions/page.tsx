import {Site} from '../../components/range/site'
import {portfolio} from '../../lib/range/store'
export const metadata={title:'开源贡献'}
export const dynamic='force-dynamic'
export default async function Page(){
  return <Site page="contributions" initial={await portfolio.peek()}/>
}
