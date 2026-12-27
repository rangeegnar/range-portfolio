import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {RepositoryLogo,logoChoices} from '../components/range/repository-logo.tsx'

const render=(repo,compact=false)=>renderToStaticMarkup(createElement(RepositoryLogo,{repo,compact}))
test('curated marks precede GitHub avatars; unknown projects use only an owner-scoped public image',()=>{
  for(const [repo,image] of [['bytedance/deer-flow','deer.svg'],['opensandbox-group/OpenSandbox','opensandbox.svg'],['kubernetes/kubernetes','k8s.png'],['sgl-project/sglang','sglang.png']]){
    const html=render(repo)
    assert.ok(html.includes('/images/'+image))
    assert.doesNotMatch(html,/avatars\.githubusercontent/)
    assert.equal(logoChoices(repo).length,2)
    assert.ok(render(repo,true).includes('/images/'+image))
  }
  assert.deepEqual(logoChoices('ray-project/ray'),['https://avatars.githubusercontent.com/ray-project?s=96'])
  assert.deepEqual(logoChoices('ray-project/another'),logoChoices('ray-project/ray'))
  assert.equal(logoChoices('opensandbox-group/opensandbox')[0],'/images/opensandbox.svg')
  for(const compact of [false,true]){
    const html=render('ray-project/ray',compact)
    assert.match(html,/referrerPolicy="no-referrer"/i)
    assert.match(html,/avatars\.githubusercontent\.com\/ray-project\?s=96/)
    assert.match(html,/>Ray</)
  }
})
test('an untrusted owner cannot change the avatar host; the GitHub icon remains the last resort',()=>{
  for(const repo of ['bad.host/repo','../org/repo','evil?redirect=example/repo','__proto__/x','other/../test','@root/repo','/missing','x.y/z']){
    assert.deepEqual(logoChoices(repo),[])
    const html=render(repo)
    assert.doesNotMatch(html,/<img /)
    assert.match(html,/data-icon="mark-github"/)
  }
  assert.ok(render('example/project').includes('>project<'))
})
