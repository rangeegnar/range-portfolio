import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {mkdir, cp, readFile, readdir, writeFile, unlink} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = path.join(root, 'pages-dist')
const base = '/range-portfolio'
process.env.NODE_ENV = 'production'
process.env.NEXT_PUBLIC_PAGES_BASE = base

// Import after the base path is set so the HTML and browser links agree.
const {createElement} = await import('react')
const {renderToString} = await import('react-dom/server')
const {Site} = await import('../components/range/site.tsx')
const {noScriptStyle,themeScript} = await import('../components/range/theme.ts')
const {pages, pageNames, pageTitle, description, langTag, languages, localPath, localizedRoute} =
  await import('../components/range/routes.ts')
const seed = JSON.parse(await readFile(path.join(root, 'lib/range/seed.json'), 'utf8'))
const output = await build({
  absWorkingDir: root, entryPoints: ['scripts/pages-client.tsx'],
  bundle: true, minify: true, write: false, target: 'es2020', platform: 'browser',
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env.NEXT_PUBLIC_PAGES_BASE': JSON.stringify(base),
  },
  legalComments: 'eof',
})
const js = output.outputFiles[0].contents
const css = (await Promise.all(['globals','archive','small','gallery','print'].map(
  file => readFile(path.join(root,'app', file + '.css'), 'utf8')
))).join('\n')
const name = (blob, extension) => 'range-' + createHash('sha256').update(blob).digest('hex').slice(0,12) + '.' + extension
const script = name(js, 'js')
const style = name(css, 'css')
await mkdir(out, {recursive:true})
await writeFile(path.join(out,'.nojekyll'),'')
// Public bilingual copy only. Never publish the input evidence, credentials or runner directory.
await cp(path.join(root,'lib/range/editorial.json'),path.join(out,'range-digest.json'))
await writeFile(path.join(out,script),js)
await writeFile(path.join(out,style),css)
for (const dir of ['images','licenses']) {
  await cp(path.join(root,'public',dir),path.join(out,dir),{recursive:true})
}
for (const lang of languages) for (const key of pageNames) {
  const {path: pathname} = pages[key]
  const route = localizedRoute(pathname,lang)
  const title = pageTitle(key,lang)
  const html = renderToString(createElement(Site, {page:key,lang,initial:seed}))
  const dir = path.join(out, route.slice(1))
  await mkdir(dir,{recursive:true})
  await writeFile(path.join(dir,'index.html'), [
    '<!doctype html><html lang="' + langTag(lang) + '"><head>',
    '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    '<script>' + themeScript + '</script>',
    '<noscript><style>' + noScriptStyle + '</style></noscript>',
    '<title>' + title + '</title>',
    '<meta name="description" content="' + description[lang] + '">',
    ...languages.map(l => '<link rel="alternate" hreflang="' + langTag(l) + '" href="' + localPath(pathname,l) + '">'),
    '<link rel="icon" href="' + base + '/images/profile.jpg">',
    '<link rel="stylesheet" href="' + base + '/' + style + '">',
    '<script defer src="' + base + '/' + script + '"></script>',
    '</head><body><div id="portfolio" data-page="' + key + '">' + html + '</div></body></html>',
  ].join('\n'))
  console.log(localPath(pathname,lang), title)
}
// Keep the generated directory deterministic on repeated local builds.
for (const file of await readdir(out)) {
  if (/^range-[a-f0-9]{12}\.(js|css)$/.test(file) && ![style,script].includes(file)) {
    await unlink(path.join(out, file))
  }
}
console.log('Static files: pages-dist/', style, script)
