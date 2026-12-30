// Local browser harness: static site server plus an in-memory stand-in for the Realtime Database REST API.
// Every request to the live database host is intercepted. Nothing leaves this computer.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'
const root = path.resolve(import.meta.dirname, '..')
const need = createRequire(process.env.PLAYWRIGHT_FROM || path.join(root, 'package.json'))
export const {chromium} = need('playwright')
const types = {".png":"image/png",'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json'}
export async function serve() {
  const s = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname))
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end() }
    r.writeHead(200, {'content-type': types[path.extname(f)] || 'text/plain'}); r.end(fs.readFileSync(f))
  })
  await new Promise(ok => s.listen(0, '127.0.0.1', ok)); return {url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close()}
}
const clean = x => Array.isArray(x) ? (x.length ? x.map(clean) : undefined) : x && typeof x === 'object' ? (e => e.length ? Object.fromEntries(e) : undefined)(Object.entries(x).map(([k, v]) => [k, v === null ? undefined : clean(v)]).filter(([, v]) => v !== undefined)) : x
export function database() {
  const rows = new Map(), log = [], cors = {'access-control-allow-origin': '*', 'access-control-expose-headers': 'etag,date', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}
  const db = {rows, log, puts: 0, conflicts: 0, lag: 25, down: new Set(), loseReply: null, room: c => rows.get('rooms/gn-roulette-' + c)?.v,
    async attach(ctx, who) {
      ctx.who = who
      await ctx.route(/firebasedatabase\.app/, async route => {
        const q = route.request(), k = new URL(q.url()).pathname.slice(1).replace(/\.json$/, ''), m = q.method()
        if (m === 'OPTIONS') return route.fulfill({status: 200, headers: cors})
        if (db.down.has(who)) return route.abort('internetdisconnected')
        await new Promise(r => setTimeout(r, db.lag * (.5 + Math.random())))
        const row = rows.get(k) || {v: null, tag: 'null_etag'}, headers = {...cors, etag: row.tag, date: new Date().toUTCString(), 'content-type': 'application/json'}
        if (m === 'PUT') {
          if (q.headers()['if-match'] && q.headers()['if-match'] !== row.tag) { db.conflicts++; return route.fulfill({status: 412, headers, body: 'null'}) }
          const v = clean(JSON.parse(q.postData())) ?? null, tag = 't' + ++db.puts; rows.set(k, {v, tag}); log.push({who, k, at: Date.now(), v: structuredClone(v)})
          if (db.loseReply?.(who, v)) { db.loseReply = null; return route.abort('connectionreset') }
          return route.fulfill({status: 200, headers: {...headers, etag: tag}, body: JSON.stringify(v)})
        }
        return route.fulfill({status: 200, headers, body: JSON.stringify(row.v)})
      })
    }}
  return db
}
export const sleep = n => new Promise(r => setTimeout(r, n))
export async function until(fn, ms = 60000, why = 'condition') { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await sleep(100) } throw Error('Timed out waiting for ' + why) }
export async function world({tv = {width: 1280, height: 720}, record} = {}) {
  const site = await serve(), db = database(), errors = []
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN,args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=user-gesture-required']})
  async function device(who, viewport, extra = {}) {
    const ctx = await browser.newContext({viewport, ...(record ? {recordVideo: {dir: record, size: viewport}} : {}), ...extra})
    await db.attach(ctx, who); const page = await ctx.newPage(); page.who = who
    page.on('pageerror', e => errors.push(who + ': ' + e.message)); page.on('dialog', d => d.accept())
    page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errors.push(who + ': ' + m.text()) })
    return page
  }
  const openTV = () => device('tv', tv)
  const phone = (who, size = {width: 390, height: 844}) => device(who, size, {hasTouch: true, isMobile: true, deviceScaleFactor: 2})
  const join = async (p, code, name) => { await p.goto(site.url + 'roulette.html?room=' + code); await p.fill('#name', name); await p.click('[data-a=join]'); await p.waitForSelector('#phone:not([hidden])') }
  return {site, db, errors, browser, device, openTV, phone, join, async done() { await browser.close(); site.close() }}
}
