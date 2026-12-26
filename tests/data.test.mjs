import { test } from 'node:test'
import assert from 'node:assert/strict'
import { projects, pulls, notes } from '../lib/range/data.ts'
const repo = full_name => ({full_name, private:false, fork:false, language:'TypeScript', description:'A', default_branch:'main'})
const me = 'rangeegnar/'
const ext = 'deerflow-extension-knowledge-suite'
test('project selection excludes forks, profile, notes and personal duplicate; retains future public work',()=>{
  const output=projects([repo(me+'New'),repo(me+'RaNgeCoDe'),repo(me+'range-study'),repo(me+'rangeegnar'),
    {...repo(me+'fork'),fork:true},{...repo(me+'test'),private:true},repo('someone/other'),repo(me+ext),repo('deer-flow/'+ext)])
  assert.deepEqual(output.map(r=>r.repo),['deer-flow/'+ext,me+'RaNgeCoDe',me+'New'])
  assert.equal(output[0].key,'suite')
  assert.equal(projects([repo(me+ext)])[0].repo,me+ext)
})
const pr = (full, n, merged_at=null, state='closed') => ({html_url:'https://github.com/'+full+'/pull/'+n, number:n, title:'fix: event',
 user:{login:'rangeegnar'},pull_request:{merged_at},state,updated_at:'2026-12-19T05:00:00Z',created_at:'2026-12-12T00:00:00Z'})
test('never treat closed as merged or collapse a matching number from another repo',()=>{
 const output = pulls([pr('a/b',1),pr('a/b',1),pr('c/b',1,'2026-12-15T01:00:00Z'),pr('x/a',3,null,'open'),pr(me+'fork',11),{...pr('x/y',22),user:{login:'wrong'}}, {...pr('m/m',22),html_url:'https://wrong.example'}])
 assert.equal(output.length,3)
 assert.deepEqual(output.map(x=>x.status).sort(),['closed','merged','open'])
 assert.equal(output.find(r=>r.status==='merged').date,'2026-12-15')
})
const blob = (path,size=8) => ({path, size,type:'blob',sha:'a'.repeat(40)})
test('readable notes and translations share titles but not paths; ignore empty files, asset folders and index',()=>{
 const out=notes([blob('MIT-65840/READ.md'),blob('MIT-65840/MapReduce.md'),blob('MIT-65840/paper/translate/mapreduce.md'),blob('MIT-65840/paper/README.md'),blob('opensandbox/Opensandbox.md',0),blob('new/含 空格.md'),blob('.github/test.md'),blob('k8s/assets/read.md'),blob('test.png')],'main')
 assert.equal(out.length,4);assert.equal(out.filter(n=>n.translation).length,1)
 assert.ok(out.find(n=>n.path.endsWith('READ.md')))
 assert.equal(out.find(n=>n.path.startsWith('new/')).url,'https://github.com/rangeegnar/range-study/blob/main/new/%E5%90%AB%20%E7%A9%BA%E6%A0%BC.md')
})
