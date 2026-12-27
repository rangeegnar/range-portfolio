// This step alone gets ECNU_API_KEY. Only validated, plain-text fields are serialized.
import {readFile,writeFile,appendFile,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {generate,complete,fingerprint} from './editorial.mjs'
import {curlRequest} from './ecnu.mjs'

const {RUNNER_TEMP,GITHUB_OUTPUT,ECNU_API_KEY,GITHUB_EVENT_NAME}=process.env
if(!RUNNER_TEMP||!GITHUB_OUTPUT)throw Error('Missing runner paths')
const file=join(RUNNER_TEMP,'range-input.json')
const {data,previous,tasks}=JSON.parse(await readFile(file,'utf8'))
await unlink(file)
const result=await generate(tasks,previous,row=>complete(row,ECNU_API_KEY,curlRequest))
const {items,created,pending,calls,failures,reason}=result
console.log('ECNU: calls='+calls+' generated='+created+' pending='+pending+' cached='+ (items.length-created))
if(failures)console.warn('::warning::ECNU: '+reason+'; preserved existing text, pending work will retry.')
const hash=fingerprint([data,items])
const deploy=previous.hash!==hash||GITHUB_EVENT_NAME!=='schedule'
if(deploy){
  const state={}
  const checkedAt=Date.now()
  for(const [section,rows] of Object.entries(data))state[section]={data:rows,checkedAt,retryAt:0,warning:null}
  for(const [target,obj] of [['seed',state],['editorial',{version:1,hash,items}]]){
    const json=JSON.stringify(obj,null,2)+'\n'
    if(ECNU_API_KEY&&json.includes(ECNU_API_KEY))throw Error('Unsafe publication')
    await writeFile(new URL('../lib/range/'+target+'.json',import.meta.url),json)
  }
}
await appendFile(GITHUB_OUTPUT,'deploy='+deploy+'\n')
