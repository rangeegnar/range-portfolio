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
