import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {Site} from '../components/range/site.tsx'
import {indexNote} from '../components/range/note-index.ts'
import {cleanPull,pullCaption} from '../components/range/content.ts'

const seed = JSON.parse(readFileSync(new URL('../lib/range/seed.json',import.meta.url),'utf8'))
const render = (page,lang,initial=seed)=>renderToStaticMarkup(createElement(Site,{page,lang,initial}))
const titles={home:'Agent runtimes and sandboxes',projects:'Projects',contributions:'Open source contributions',notes:'Technical notes'}

test('translations are present in server HTML on all four pages, with real reciprocal links',()=>{
  for(const [page,title] of Object.entries(titles)){
    const en=render(page,'en'), zh=render(page,'zh')
    const path=page==='home'?'/':'/'+page
    assert.ok(en.includes(title),page)
    assert.ok(en.includes('East China Normal University'))
    assert.ok(en.includes('aria-label="Dark mode"'))
    assert.ok(en.includes('href="'+path+'"')&&en.includes('中文'))
    assert.ok(zh.includes('href="'+(page==='home'?'/en':'/en'+path)+'"')&&zh.includes('English'))
    assert.doesNotMatch(en.replace(/<[^>]+>/g,'').replaceAll('中文',''),/[\u3400-\u9fff]/u)
    assert.ok(en.includes('href="/en/notes"'))
    assert.ok(en.includes('src="/images/profile.jpg"'))
    assert.equal(render(page),zh)
  }
})

test('language is encoded in the page path, never in asset or source links',async()=>{
  const {locatePage,localPath}=await import('../components/range/routes.ts')
  assert.equal(localPath('/','en'),'/en')
  assert.equal(localPath('/projects#knowledge','en'),'/en/projects#knowledge')
  assert.equal(localPath('/notes?q=RAFT','zh'),'/notes?q=RAFT')
  assert.equal(localPath('/images/deer.svg','en'),'/images/deer.svg')
  assert.equal(localPath('https://github.com/rangeegnar','en'),'https://github.com/rangeegnar')
  for(const [segments,page,lang] of [[[],'home','zh'],[['en'],'home','en'],[['en','notes'],'notes','en'],[['projects'],'projects','zh']]){
    assert.deepEqual(locatePage(segments),{page,lang})
  }
  for(const bad of [['en','foo'],['notes','x'],['zh'],['en','en'],['__proto__']])assert.equal(locatePage(bad),null)
})

test('English study index follows GitHub blob revisions and links; unknown items are not invented',()=>{
  for(const note of seed.notes.data){
    const row=indexNote(note,'en')
    assert.equal(row.url,note.url)
    assert.ok(row.description&&row.title)
    assert.doesNotMatch(row.description+row.title,/[\u3400-\u9fff]/u)
    assert.equal(indexNote({...note,sha:'new'},'en').description,'')
    assert.equal(indexNote({...note,path:'new/a.md',title:'A note'},'en').title,'A note')
  }
  for(const p of seed.pulls.data){
    assert.doesNotMatch(cleanPull(p,'en')+pullCaption(p,'en'),/[\u3400-\u9fff]/u)
    assert.equal(pullCaption({...p,repo:'new/repo'},'en'),p.title)
  }
})

test('locale does not select the data: English and Chinese show the same public projects and PRs',()=>{
  const initial=structuredClone(seed)
  initial.pulls.data.push({...seed.pulls.data[0],number:100001,status:'closed',url:'https://github.com/example/hidden/pull/100001'})
  for(const lang of ['en','zh']){
    const project=render('projects',lang,initial)
    assert.ok(project.indexOf('id="contributions-title"')<project.indexOf('id="personal-projects"'))
    assert.ok(project.indexOf('WeKnora Knowledge Suite')>project.indexOf('id="personal-projects"'))
    assert.doesNotMatch(project,/example\/hidden/)
    const list=render('contributions',lang,initial)
    assert.equal((list.match(/data-pr="/g)||[]).length,seed.pulls.data.length)
    assert.doesNotMatch(list,/example\/hidden/)
  }
})
