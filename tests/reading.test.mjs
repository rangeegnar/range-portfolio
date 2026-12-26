import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Site} from '../components/range/site.tsx'

const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url),'utf8'))
const render = (page,lang='zh',initial=seed)=>renderToStaticMarkup(createElement(Site,{page,lang,initial}))

test('a single linked heading identifies each upstream, even when it only has a logo',()=>{
  for(const lang of ['zh','en']){
    const html=render('projects',lang)
    const upstreams=[...html.matchAll(/<article[^>]+data-upstream="([^"]+)"[^>]*>([\s\S]+?)<\/article>/g)]
    assert.equal(upstreams.length,new Set(seed.pulls.data.map(p=>p.repo)).size)
    for(const [,repo,body] of upstreams){
      assert.equal((body.match(/<h3[ >]/g)||[]).length,1)
      const heading=body.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1]
      assert.ok(heading?.includes('href="https://github.com/'+repo+'"'))
      assert.ok(heading.includes('<img')||heading.includes('generic-repo'))
    }
    assert.equal((html.match(/>OpenSandbox</g)||[]).length,1)
  }
})

test('home puts archive links beside the relevant headings, with live counts instead of a second footer',()=>{
  for (const lang of ['zh','en']){
    const html=render('home',lang)
    const headings=[...html.matchAll(/<div class="section-line">([\s\S]+?)<\/div>/g)].map(m=>m[1])
    assert.equal(headings.length,3)
    const prefix=lang==='zh'?'':'/en'
    const sections=['/contributions','/projects#personal-projects','/notes']
    for(const [i,route] of sections.entries())assert.ok(headings[i].includes('href="'+prefix+route+'"'))
    assert.ok(headings[0].includes(String(seed.pulls.data.length)))
    assert.ok(headings[2].includes(String(seed.notes.data.length)))
    assert.doesNotMatch(html,/class="more"/)
  }
})

test('intro points to owned work without broken links when a repo is withdrawn',()=>{
  const initial=structuredClone(seed)
  initial.projects.data=initial.projects.data.filter(p=>!['great-skills','rangecode'].includes(p.key))
  for(const lang of ['zh','en']){
    const html=render('home',lang,initial)
    assert.doesNotMatch(html,/rangeCode|Great Skills/)
    assert.ok(html.includes('href="https://github.com/deer-flow/deerflow-extension-knowledge-suite"'))
  }
})
