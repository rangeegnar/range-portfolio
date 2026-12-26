import {portfolio} from '../../../lib/range/store'

export const dynamic='force-dynamic'
export async function GET(){
  return Response.json(await portfolio.refresh(),{
    headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  })
}
