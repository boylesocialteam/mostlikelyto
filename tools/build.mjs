// Optional developer tool. The website itself needs no build step.
//   npm i three@0.188.0 esbuild        once, in any folder; point TOOLS at it
//   node tools/build.mjs three         rebuild tv/vendor/three.js
//   node tools/build.mjs preview out   write the standalone TV preview to a single HTML file
//   node tools/build.mjs mobile out    write the standalone phone preview, with a choice of screen sizes
import {readFileSync, writeFileSync, readdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), {build} = createRequire(process.env.TOOLS || path.join(root, 'package.json'))('esbuild')
const read = f => readFileSync(path.join(root, f), 'utf8'), [task, out] = process.argv.slice(2)
const safe = js => js.replaceAll('</script', '<\\/script').replaceAll('<!--', '<\\!--')
if (task === 'three') await build({entryPoints: [path.join(root, 'tools/three-entry.js')], nodePaths: [path.join(path.dirname(process.env.TOOLS || ''), 'node_modules')], bundle: true, minify: true, format: 'esm', legalComments: 'inline', outfile: path.join(root, 'tv/vendor/three.js')})
const pack = async (entry, plugins = []) => (await build({entryPoints: [path.join(root, entry)], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'inline', plugins, define: {'import.meta.url': '"file:///"'}})).outputFiles[0].text
const offline = {name: 'offline', setup(b) { b.onLoad({filter: /net\.js$/}, () => ({contents: "const m=new Map,t=new Map;export const load=k=>m.get(k)??'',store=(k,v)=>m.set(k,v),tabStore=(k,v)=>t.set(k,JSON.stringify(v)),tabLoad=k=>JSON.parse(t.get(k)??'null'),myId='you',createClient=()=>({now:Date.now,resume(){}})"})) }}
if (task === 'mobile') {
  const classic = read('tv/Game-Night-Roulette-v9.1.2.html').replaceAll('location.search', "'?tv'")
  const page = read('roulette.html').replace('<link rel="stylesheet" href="roulette/style.css">', () => `<style>${read('roulette/style.css')}</style>`)
    .replace('<script type="module" src="roulette/phone.js"></script>', '\0'), js = safe(await pack('roulette/phone.js', [offline]))
  const phone = page.replace('\0', () => `<script>globalThis.ROULETTE_PREVIEW=true;globalThis.ROULETTE_FRAMES=${JSON.stringify({'Game-Night-Roulette-v9.1.2.html': classic}).replaceAll('<', '\\u003c')}</script><script>${js}</script>`)
  const html = read('tools/mobile-preview.html').replace('"PHONE"', () => JSON.stringify(phone).replaceAll('<', '\\u003c'))
  writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB')
}
if (task === 'preview') {
  const query = `<script>window.ROULETTE_QUERY='?tv&controls=0'</script>`
  const real = read('tv/Game-Night-Roulette-v9.2.html').replace('<canvas', () => query + '<canvas').replace('<script type="module" src="wheel3d/main.js"></script>', '\0')
  const [a, b] = real.split('\0'), js = safe(await pack('tv/wheel3d/main.js'))
  const classic = read('tv/Game-Night-Roulette-v9.1.2.html').replaceAll('location.search', "'?tv&controls=0'")
  const frames = {'Game-Night-Roulette-v9.2.html': `${a}<script>${js}</script>${b}`, 'Game-Night-Roulette-v9.1.2.html': classic}
  let page = read('roulette-tv.html').replace('<link rel="stylesheet" href="roulette/style.css">', () => `<style>${read('roulette/style.css')}</style>`)
  const tv = await pack('roulette/tv.js', [offline]), dir = path.join(root, 'tv/audio')
  const audio = Object.fromEntries(readdirSync(dir, {recursive: true}).filter(f => f.endsWith('.mp3')).map(f => [f.replaceAll('\\', '/').slice(0, -4), readFileSync(path.join(dir, f)).toString('base64')]))
  page = page.replace('<script type="module" src="roulette/tv.js"></script>', () => `<script>globalThis.ROULETTE_PREVIEW=true;globalThis.ROULETTE_AUDIO=${JSON.stringify(audio)};globalThis.ROULETTE_FRAMES=${JSON.stringify(frames).replaceAll('<', '\\u003c')}</script><script>${safe(tv)}</script>`)
  writeFileSync(out, page); console.log(out, Math.round(page.length / 1024) + ' KB')
}
