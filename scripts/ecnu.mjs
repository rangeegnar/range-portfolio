import {spawnSync} from 'node:child_process'
import {service} from './editorial.mjs'

// Use the same verified TLS route as the runner's HTTPS check. No shell, curlrc,
// redirect, command-line credential, temp file, inherited secrets or raw error log.
export async function curlRequest(url,options,run=spawnSync){
  if(url!==service||options.method!=='POST'||options.redirect!=='error')throw Error('invalid destination')
  const auth=options.headers.Authorization
  if(typeof auth!=='string'||!/^Bearer [a-z0-9_./+=~-]{8,256}$/i.test(auth))throw Error('invalid credential')
  const body=options.body
  if(typeof body!=='string'||!body.startsWith('{')||/[\r\n\0]/.test(body)||body.length>24000)throw Error('invalid request')
  // JSON escaping keeps every piece of untrusted evidence inside one quoted value.
  const input='header = "Authorization: '+auth+'"\ndata-binary = '+JSON.stringify(body)+'\n'
  const env={PATH:process.env.PATH}
  if(process.platform==='win32')env.SystemRoot=process.env.SystemRoot
  const result=run('curl',[
    '-q','--silent','--proto','=https','--request','POST','--connect-timeout','20',
    '--max-time','65','--max-filesize','262144','--header','Content-Type: application/json',
    '--header','Accept: application/json','--config','-','--write-out','\\n%{http_code} %{content_type}',service,
  ],{input,env,encoding:'utf8',windowsHide:true,timeout:70000,maxBuffer:300000})
  if(result.status!==0){
    const code=({6:'ENOTFOUND',7:'ECONNREFUSED',28:'ETIMEDOUT',35:'ERR_TLS_HANDSHAKE',60:'CERT_UNTRUSTED'})[result.status]
    throw Error('transport',{cause:{code:code||'UND_ERR_CONNECTION'}})
  }
  const boundary=result.stdout.lastIndexOf('\n')
  const tail=result.stdout.slice(boundary+1)
  if(boundary<0||!/^[2-5]\d\d /.test(tail))throw Error('invalid response')
  const status=Number(tail.slice(0,3))
  const type=tail.slice(4).toLowerCase().includes('html')?'text/html':'application/json'
  return new Response(status===204||status===205||status===304?null:result.stdout.slice(0,boundary),
    {status,headers:{'Content-Type':type}})
}
