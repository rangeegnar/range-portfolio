import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Site} from '../components/range/site.tsx'

const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url),'utf8'))
const render = (page,lang)=>renderToStaticMarkup(createElement(Site,{page,lang,initial:seed}))
test('every preview remains a real, local image link for readers without JavaScript',()=>{
  for(const lang of ['zh','en']){
    const home = render('home',lang)
    const projects = render('projects',lang)
    const links = [...(home + projects).matchAll(/<a [^>]*aria-haspopup="dialog"[^>]*>/g)].map(m=>m[0])
    assert.equal(links.length,5)
    for(const asset of ['01-library-overview.jpg','10-parse-timeline.jpg','15-wiki-graph-overview.jpg','18-chat-retrieval.jpg','gateway-sse.png']){
      assert.equal(links.filter(a=>a.includes('href="/images/'+asset+'"')).length,1)
    }
    assert.doesNotMatch(home,/<dialog[ ^>]+open|<img[^>]*gateway-sse/)
    assert.doesNotMatch(render('notes',lang),/aria-haspopup="dialog"/)
  }
})

test('gallery navigation wraps inside a project, never between projects',async()=>{
  const {nextPhoto,photos}=await import('../components/range/photos.ts')
  assert.equal(nextPhoto('library',-1),'retrieval')
  assert.equal(nextPhoto('retrieval',1),'library')
  assert.equal(nextPhoto('flowchart',1),'flowchart')
  for(const key of Object.keys(photos)){
    assert.equal(nextPhoto(nextPhoto(key,1),-1),key)
    assert.ok(photos[key].zh && photos[key].en)
    assert.match(photos[key].src,/^\/images\/[a-z0-9-]+\.(jpg|png)$/)
    assert.ok(photos[key].width>0 && photos[key].height>0)
  }
})
