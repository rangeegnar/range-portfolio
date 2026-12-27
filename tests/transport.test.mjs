import {test} from 'node:test'
import assert from 'node:assert/strict'
import {complete,evidence} from '../scripts/editorial.mjs'
import {curlRequest} from '../scripts/ecnu.mjs'

const url='https://chat.ecnu.edu.cn/open/api/v1/chat/completions'
const key='local-placeholder-only'
const task=evidence('pull','ray-project/ray#1','retry',{patch:'\n"\\\nurl = "https://not-used.example"\n\\r\\n -K @something\n命令'})
test('curl sees a fixed HTTPS destination and no key in argv, environment or evidence',async()=>{
  let used=0
  const send=(host,config)=>curlRequest(host,config,(exe,args,opts)=>{
    used++
    assert.equal(exe,'curl')
    assert.equal(args.at(-1),url)
    assert.equal(args[0],'-q')
    assert.ok(!args.includes('--location')&&!args.includes('-k')&&!opts.shell)
    assert.ok(!JSON.stringify([args,opts.env]).includes(key))
    const lines=opts.input.trim().split('\n')
    assert.equal(lines.length,2)
    assert.equal(lines[0],'header = "Authorization: Bearer '+key+'"')
    const posted=JSON.parse(lines[1].slice('data-binary = '.length))
    assert.equal(posted,config.body)
    assert.ok(!posted.includes(key))
    const zh={title:'重试间隔',summary:'我为失败任务增加了重试间隔。'}
    const en={title:'Retry interval',summary:'I added an interval between retries for failed tasks.'}
    const json=JSON.stringify({choices:[{message:{content:JSON.stringify({zh,en})}}]})
    return {status:0,stdout:json+'\n200 application/json; charset=utf-8'}
  })
  assert.equal((await complete(task,key,send)).zh.title,'重试间隔')
  assert.equal(used,1)
})
test('no redirect, no foreign URL, no injected headers, and no raw server error logging',async()=>{
  const opts={headers:{Authorization:'Bearer '+key},method:'POST',body:'{}',redirect:'error'}
  const fake=()=>assert.fail('unexpected network attempt')
  await assert.rejects(curlRequest('https://other.example',opts,fake),/destination/)
  await assert.rejects(curlRequest(url,{...opts,headers:{Authorization:'Bearer foo\nbar'}},fake),/credential/)
  const send=(u,o)=>curlRequest(u,o,()=>({status:0,stdout:'sensitive\n302 text/html'}))
  await assert.rejects(complete(task,key,send),/^Error: HTTP 302$/)
  const failure=(u,o)=>curlRequest(u,o,()=>({status:28,stdout:'details',stderr:'private'}))
  await assert.rejects(complete(task,key,failure),/^Error: transport ETIMEDOUT$/)
})
