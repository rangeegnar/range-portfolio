import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Site} from '../components/range/site.tsx'

const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json', import.meta.url),'utf8'))

test('each route offers a non-textual theme switch that has a keyboard-accessible name',()=>{
  for(const page of ['home','projects','contributions','notes']){
    const html = renderToStaticMarkup(createElement(Site,{page,initial:seed}))
    const toggle = html.match(/<button[^>]+class="theme-toggle"[^>]*>/)?.[0]
    assert.ok(toggle,page)
    assert.match(toggle,/type="button"/)
    assert.match(toggle,/aria-label="夜间模式"/)
    assert.match(toggle,/aria-pressed="false"/)
  }
})

test('before paint: valid choices override OS, invalid or blocked storage falls back to OS',async()=>{
  const {themeScript,themeKey}=await import('../components/range/theme.ts')
  for(const [stored,dark,expected] of [
    ['dark',false,'dark'],['light',true,'light'],[null,false,'light'],[null,true,'dark'],
    ['blue',true,'dark'],['blocked',true,'dark'],['blocked',false,'light']
  ]) {
    const root={dataset:{}}
    const keys=[]
    const sandbox={
      document:{documentElement:root},
      matchMedia:query=>({matches:dark&&query==='(prefers-color-scheme: dark)'}),
      localStorage:{getItem(key){keys.push(key);if(stored==='blocked')throw Error('privacy mode');return stored}},
    }
    runInNewContext(themeScript,sandbox)
    assert.deepEqual(keys,[themeKey])
    assert.equal(root.dataset.theme,expected)
  }
})

test('both color palettes keep the seal accent, GitHub states and input outlines legible',()=>{
  const css = readFileSync(new URL('../app/globals.css', import.meta.url),'utf8')
  function luminance(hex){
    const linear = hex.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16)/255)
      .map(c=>c<=0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4)
    return linear[0]*0.2126 + linear[1]*0.7152 + linear[2]*0.0722
  }
  for (const selector of [':root {', ':root[data-theme="dark"] {']) {
    const block = css.split(selector)[1].split('}')[0]
    const palette = Object.fromEntries(Array.from(block.matchAll(/--([a-z-]+): (#[\da-f]{6});/gi),m=>[m[1],m[2]]))
    if(selector === ':root {') assert.equal(palette.link, '#9b2034')
    for (const key of ['ink','title','headline','muted','link','open','merged','control']){
      const [low,high] = [palette.paper,palette[key]].map(luminance).sort((a,b)=>a-b)
      assert.ok((high+0.05)/(low+0.05)>=(key==='control'?3:4.5),selector+' '+key)
    }
  }
})
