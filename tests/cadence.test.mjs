import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {refreshDue} from '../scripts/cadence.mjs'

const now=Date.parse('2026-12-28T12:08:00Z')
const time=age=>new Date(now-age*1000).toISOString()
const run=(id,age=60)=>({id,updated_at:time(age),conclusion:'success',head_branch:'main'})
function mock(runs,work={}){
  const calls=[]
  const get=async path=>{
    calls.push(path)
    if(path.startsWith('/actions/workflows/portfolio.yml/runs?'))return {workflow_runs:runs}
    const id=path.match(/^\/actions\/runs\/(\d+)\/jobs/)[1]
    const elapsed=work[id]
    return {jobs:[{name:'build',conclusion:elapsed===undefined?'skipped':'success',steps:elapsed===undefined?[]:[
      {name:'Summarize changed entries',completed_at:time(elapsed),conclusion:'success'},
    ]}]}
  }
  return {calls,get}
}

test('school model is never reached by the gate; a skipped probe does not restart the window',async()=>{
  const {calls,get}=mock([run(4),run(3,960),run(2,1750),run(1,3440)],{1:3450})
  assert.equal(await refreshDue('schedule',get,now),false)
  assert.equal(calls.length,5)
})

test('a successful no-change check counts; at one hour exactly the next slot is eligible',async()=>{
  assert.equal(await refreshDue('schedule',mock([run(1)],{1:3599}).get,now),false)
  assert.equal(await refreshDue('schedule',mock([run(1)],{1:3600}).get,now),true)
  assert.equal(await refreshDue('schedule',mock([run(1,3605)]).get,now),true)
  assert.equal(await refreshDue('schedule',mock([]).get,now),true)
})

test('failed jobs do not block a retry; explicit builds can refresh immediately',async()=>{
  const {get,calls}=mock([{...run(2),conclusion:'failure'},run(1,6000)],{2:45})
  assert.equal(await refreshDue('schedule',get,now),true)
  assert.equal(calls.length,1)
  for(const event of ['push','workflow_dispatch'])assert.equal(await refreshDue(event,()=>assert.fail('unexpected API read'),now),true)
  await assert.rejects(refreshDue('schedule',async()=>({}),now),/history/i)
})

test('the scheduled probes are staggered, while the privileged step is downstream of the time gate',()=>{
  const workflow=readFileSync(new URL('../.github/workflows/portfolio.yml',import.meta.url),'utf8')
  assert.match(workflow,/cron: '8,23,38,53 \* \* \* \*'/)
  assert.match(workflow,/needs: cadence\s+if: needs\.cadence\.outputs\.due == 'true'/)
  assert.match(workflow,/^  build:$/m)
  assert.match(workflow,/^      - name: Summarize changed entries$/m)
  assert.equal((workflow.match(/secrets\.ECNU_API_KEY/g)||[]).length,1)
  assert.doesNotMatch(workflow.slice(0,workflow.indexOf('  build:')),/ECNU_API_KEY/)
})
