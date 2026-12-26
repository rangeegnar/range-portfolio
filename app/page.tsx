import {Site} from '../components/range/site'
import {portfolio} from '../lib/range/store'

export const dynamic='force-dynamic'
export default async function Page(){
  return <Site page="home" initial={await portfolio.peek()}/>
}
