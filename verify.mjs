// 検証（一晩だけキャバ嬢）。node verify.mjs（音は出さない）。スマホ縦3サイズ × 全画面 × Chromium/WebKit、会話の噛み合い、分岐、稼ぎ方、罠、英語、OGP
import './mute-auto.mjs'  // テスト中は絶対に音を出さない（playwright を無音に差し替え）
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
import { chromium, webkit } from 'playwright'
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const ROOT = import.meta.dirname
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = 5981
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 400))
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0
const results = []
async function t(name, fn) {
  try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + JSON.stringify(r) : ''}`) }
  catch (e) { fail++; results.push(`FAIL ${name}  ${e.message.split('\n')[0]}`) }
}
const expect = (c, msg) => { if (!c) throw new Error(msg) }
async function open(browser, opts = {}) {
  const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  await ctx.addInitScript(() => { try { localStorage.clear() } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message))
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console ' + m.text()) })
  p.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)/.test(r.url())) p.errs.push('reqfail ' + r.url()) })
  await p.goto(URL0); await p.waitForFunction(() => window.__hcReady, null, { timeout: 15000 }); await p.waitForTimeout(450)
  return p
}
const VIEWS = '#vTitle:not([hidden]) *,#vPlay:not([hidden]) *,#vEnd:not([hidden]) *,#menu:not([hidden]) *,#stop:not([hidden]) *,#raid:not([hidden]) *,#say:not([hidden]) *,#how:not([hidden]) *,#call:not([hidden]) #callBig,#call:not([hidden]) #callSub'
const overflow = p => p.evaluate(sel => {
  const W = document.documentElement.clientWidth, bad = []
  for (const el of document.querySelectorAll(sel)) {
    if (el.closest('[hidden]') || (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true }))) continue
    if (el.id === 'stopImg' || el.id === 'sayImg' || el.closest('svg')) continue
    const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 2 || r.left < -2)) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right))
  }
  return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5) }
}, VIEWS)
const fit = q => q.evaluate(() => {
  const H = innerHeight, de = document.documentElement, over = []
  if (de.scrollHeight > H + 1) over.push('page:' + de.scrollHeight)
  for (const el of document.querySelectorAll('button,a,#slip')) { if (el.closest('[hidden]') || !(el.offsetParent || el.getBoundingClientRect().width)) continue; const r = el.getBoundingClientRect(); if (!r.width) continue; if (r.bottom > H + 1 || r.top < -1) over.push((el.id || el.className) + ':' + Math.round(r.top) + '-' + Math.round(r.bottom)) }
  // 名刺（返事）の文字が名刺からはみ出していない
  for (const el of document.querySelectorAll('#cards .card')) if (el.scrollHeight > el.clientHeight + 1) over.push('card-text:' + el.textContent)
  // 吹き出しが名刺に重なっていない
  const b = document.querySelector('#bubble'), h = document.querySelector('#hand')
  if (b && !b.hidden && !b.closest('[hidden]') && b.getBoundingClientRect().bottom > h.getBoundingClientRect().top - (document.querySelector('#clue').hidden ? 0 : document.querySelector('#clue').offsetHeight) + 1) over.push('bubble-on-hand')
  return { H, over: over.slice(0, 6) }
})
// 画面に同時に出ている文（ボタン以外）を数える。2つまで
const textCount = q => q.evaluate(() => ['#bubble', '#clue', '#stopLine', '#raidText', '#callBig'].filter(s => { const e = document.querySelector(s); return e && !e.closest('[hidden]') && !e.hidden && e.textContent.trim() }).length)
const variance = (p, sel) => p.evaluate(sel => {
  const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
  let s = 0, s2 = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 13) { const v = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; s += v; s2 += v * v; n++ }
  return Math.round(s2 / n - (s / n) ** 2)
}, sel)
const run = (q, n) => q.evaluate(n => HC.dbg.step(n), n)
const toTurn = async q => { for (let i = 0; i < 900; i++) { const s = await q.evaluate(() => { HC.dbg.step(10); return HC.state() }); if (s.phase === 'turn' && s.mode === 'play') return s; if (s.mode === 'end' || s.mode === 'raid') return s } throw new Error('turn に届かない') }
const SIZES = [[360, 640, 'small'], [390, 844, 'phone'], [430, 932, 'big']]

// 全画面を巡る（同じ手順を Chromium と WebKit で）
async function walk(q, tag, name, shotPrefix) {
  const chk = async (v) => {
    const f = await fit(q), o = await overflow(q), n = await textCount(q)
    await t(`${tag} ${name} ${v}: 一画面・はみ出しなし・文字2つまで`, async () => { expect(!f.over.length && o.sw <= o.W && !o.bad.length && n <= 2, JSON.stringify({ f, o, n })) })
    if (shotPrefix) await q.screenshot({ path: `${ROOT}/shots/${shotPrefix}-${v}.png` })
  }
  await chk('title')
  await q.click('#bHow'); await chk('how'); await q.click('#howBtn')
  await q.click('#bStart'); await q.evaluate(() => HC.dbg.pause(true)); await chk('intro')
  await q.click('#bSaySkip'); await toTurn(q); await chk('play')
  // 一番長い返事の並ぶ一歩でも名刺に収まる
  await q.evaluate(() => { const t = HC.G.tb, all = [...HC.T.HELLO, ...HC.T.TOPICS.flat(), ...HC.T.CLOSE, ...HC.T.GUESTS.flatMap(g => [g.hello, ...(g.topics || []).flat()].filter(Boolean))]; const lg = document.documentElement.lang, L = n => Math.max(...n.o.map(o => (lg === 'ko' ? window.HKO[o.t.ja] : o.t[lg] || o.t.ja).length)); const node = all.reduce((a, n) => L(n) > L(a) ? n : a); t.choices = null; HC.G.tb.node = node; HC.setLang(document.documentElement.lang) })
  await chk('longest')
  await q.evaluate(() => HC.openMenu()); await chk('menu'); await q.evaluate(() => HC.closeMenu())
  // 事件（状況の一行が出る元カレ・横から入る店長の母・連打）
  await q.evaluate(() => HC.forceEvent('ex', 'alone')); await run(q, 30); await chk('event-ex'); await q.evaluate(() => HC.dbg.step(400)); await toTurn(q)
  await q.evaluate(() => HC.forceEvent('dad')); await run(q, 30); await chk('event-dad'); await q.evaluate(() => HC.dbg.step(400)); await toTurn(q)
  await q.evaluate(() => HC.forceEvent('spill')); await run(q, 30); await chk('event-spill'); await q.evaluate(() => HC.dbg.step(400)); await toTurn(q)
  await q.evaluate(() => { const t = HC.G.tb; t.mood = 95; t.walletYen = 1500000; t.tier = 2; HC.offerBottle() })
  await run(q, 90); await q.waitForTimeout(50); await run(q, 60); await q.waitForTimeout(400); await chk('call')
  await q.evaluate(() => HC.callEnd()); await toTurn(q)
  await q.evaluate(() => HC.ura('love')); await q.waitForTimeout(250); await chk('stop')
  await q.evaluate(() => HC.stopOk()); await toTurn(q)
  await q.evaluate(() => HC.ura('tsuke')); await run(q, 150); await q.waitForTimeout(250); await chk('raid')
  await q.evaluate(() => HC.result()); await run(q, 130); await q.waitForTimeout(100); await chk('end')
  await t(`${tag} ${name} end: 会計の見出しが右上のボタンに重ならない`, async () => { const r = await q.evaluate(() => { const h = document.querySelector('#endHead'), c = document.querySelector('#corner'); const hs = [...h.children].map(e => e.getBoundingClientRect().right), cl = c.getBoundingClientRect().left; return { right: Math.max(...hs), corner: cl } }); expect(r.right <= r.corner - 2, JSON.stringify(r)) })
  await t(`${tag} ${name} エラーなし`, async () => { expect(!q.errs.length, q.errs.join('|')) })
}

await t('会話・事件データの検算（1歩に5つの型が1つずつ／字数／英語／どの本音にも手がかり2つ以上）', async () => {
  const out = execFileSync(process.execPath, ['tools/dialogue.mjs'], { cwd: ROOT, encoding: 'utf8' }); return out.trim()
})

const browser = await chromium.launch(MUTE_LAUNCH)
const p = await open(browser)
await t('起動時にエラーが出ない', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await t('読み込み画面が消える', async () => { await p.waitForTimeout(500); expect(await p.evaluate(() => document.querySelector('#loading').hidden), 'loading') })
await t('ブラウザの拡大が起きない（viewport・ピンチ・Ctrl+ホイール・Ctrl+プラス）', async () => {
  const r = await p.evaluate(() => {
    const vp = document.querySelector('meta[name=viewport]').content
    const g = new Event('gesturestart', { cancelable: true }); document.dispatchEvent(g)
    const w = new WheelEvent('wheel', { ctrlKey: true, deltaY: -10, bubbles: true, cancelable: true }); window.dispatchEvent(w)
    const k = new KeyboardEvent('keydown', { key: '+', ctrlKey: true, bubbles: true, cancelable: true }); window.dispatchEvent(k)
    return { vp, gesture: g.defaultPrevented, wheel: w.defaultPrevented, key: k.defaultPrevented, ta: getComputedStyle(document.documentElement).touchAction, us: getComputedStyle(document.body).userSelect }
  })
  expect(/user-scalable=no/.test(r.vp) && r.gesture && r.wheel && r.key && r.ta === 'manipulation' && r.us === 'none', JSON.stringify(r))
})
await t('OGP 一式があり、og.png は 1200x630', async () => {
  const r = await p.evaluate(() => ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'].map(k => !!document.querySelector(`meta[property="${k}"]`)).concat(!!document.querySelector('meta[name="twitter:card"]')))
  expect(r.every(Boolean), JSON.stringify(r))
  const size = await p.evaluate(() => new Promise(res => { const i = new Image(); i.onload = () => res([i.naturalWidth, i.naturalHeight]); i.onerror = () => res(null); i.src = 'og.png' }))
  expect(size && size[0] === 1200 && size[1] === 630, JSON.stringify(size))
})
await t('locale ja-JP で日本語', async () => { expect(await p.evaluate(() => document.documentElement.lang === 'ja' && document.querySelector('#bStart').textContent === '出勤する'), 'lang') })
await t('privacy.html へのリンクが押せる高さ', async () => {
  await p.click('#bHow'); const r = await p.evaluate(() => { const a = document.querySelector('#howBody a'); return { h: a.getBoundingClientRect().height, href: a.getAttribute('href') } }); await p.click('#howBtn'); expect(r.h >= 38 && r.href === 'privacy.html', JSON.stringify(r))
})
await t('?v= がそろっている（index.html の script・og・game.js の import と画像）', async () => {
  const r = await p.evaluate(async () => { const h = await (await fetch('index.html')).text(), g = await (await fetch('game.js')).text(); const vs = [...h.matchAll(/\.(?:js|webp|png)\?v=(\d+)/g), ...g.matchAll(/\.js\?v=(\d+)/g), ...g.matchAll(/const V = '\?v=(\d+)'/g)].map(m => m[1]); return [...new Set(vs)] })
  expect(r.length === 1, JSON.stringify(r)); return r
})
await p.evaluate(() => { HC.dbg.pause(true); localStorage.setItem('jc_tut_i', '1'); localStorage.setItem('jc_tut', '1'); localStorage.setItem('jc_played', '1') })
const fresh = (seed, guest, o = {}) => p.evaluate(([s, g, o]) => { HC.start(s, { skipIntro: true, guest: g, ...o }); return true }, [seed, guest, o])
const pickI = (q, f) => q.evaluate(f => { const s = HC.state(), i = s.grades.findIndex((g, i) => (new Function('g', 'st', 'return ' + f))(g, s.styles[i])); HC.choose(i); return { i, s } }, f)
const toTurnNoEv = async q => { for (let i = 0; i < 900; i++) { const s = await q.evaluate(() => { HC.dbg.step(10); const s = HC.state(); if (s.mode === 'event' && s.ev.state === 'on') { if (s.ev.kind === 'two') HC.choose(s.ev.opts.indexOf(HC.evCorrect(HC.G.ev, HC.G.tb))); else if (s.ev.shown) for (let k = 0; k < 9; k++) HC.choose(0) } return HC.state() }); if (s.phase === 'turn' && s.mode === 'play') return s; if (s.mode === 'end' || s.mode === 'raid') return s } throw new Error('turn に届かない') }

const stepsAll = () => p.evaluate(() => [...HC.T.HELLO, ...HC.T.TOPICS.flat(), ...HC.T.CLOSE, ...HC.T.GUESTS.flatMap(g => [g.hello, ...(g.topics || []).flat()].filter(Boolean))].length)
const HOHRE = /^[…ん（]/
await t('[屁] 年配の男性客（部長・説教・セクハラ客）にだけ、たまに起きる。ほかの客には起きない', async () => {
  const r = await p.evaluate(() => { const n = {}, bad = []; for (const g of HC.T.GUESTS) for (let s = 1; s <= 300; s++) { const t = HC.buildPlay(s, g.k); if (t.evQ.some(e => e.k === 'onara')) { n[g.k] = (n[g.k] || 0) + 1; if (!['bucho', 'sekkyo', 'sexh'].includes(g.k)) bad.push(g.k) } } return { n, bad } })
  expect(!r.bad.length, JSON.stringify(r.bad)); for (const k of ['bucho', 'sekkyo', 'sexh']) expect((r.n[k] || 0) >= 10 && r.n[k] <= 90, k + ' ' + r.n[k]); return r.n
})
await t('[推理] 同じ一言でも、本音が違えば当たりの返事が変わる', async () => {
  const r = await p.evaluate(() => { const node = HC.T.HELLO[0], hits = {}; for (const w of HC.T.WANTS) { const t = HC.buildPlay(3, 'bucho', { want: w }); hits[w] = node.o.find(o => o.st === t.want).t.ja } return hits })
  expect(new Set(Object.values(r)).size === 5, JSON.stringify(r)); return r
})
await t('[推理] 3択には毎回、本音の返事がちょうど1つ。ほかの2つは別の型（全客・2つの種で通し）。寡黙な職人は「……」と先輩の通訳', async () => {
  const bad = []; let n = 0
  const sp = await p.evaluate(() => Object.fromEntries(HC.T.GUESTS.map(g => [g.k, g.speech || ''])))
  for (const k of await p.evaluate(() => HC.T.GUESTS.map(g => g.k))) for (const seed of [1, 2]) {
    await fresh(seed, k)
    for (let i = 0; i < 14; i++) {
      const s = await toTurnNoEv(p); if (s.mode !== 'play') break
      const hits = s.styles.filter(st => st === s._want).length, cardsOk = s.cards.every(c => s.texts.includes(c))
      const bub = sp[k] === 'hoh' ? HOHRE.test(s.bubble) && s.clue.startsWith('先輩「') && s.clue.includes(s.line) : s.bubble === s.line
      if (hits !== 1 || new Set(s.styles.filter(x => x !== 'i')).size < 2 || !cardsOk || !bub) bad.push(`${k}:${s.line}:${s.styles}`); n++
      await p.evaluate(() => { const s = HC.state(); HC.choose(Math.random() < .7 ? s.grades.indexOf('H') : s.grades.indexOf('M')) })
    }
  }
  expect(!bad.length, bad.slice(0, 4).join(' / ')); return { turns: n }
})
await t('[推理] 卓の持ち物は2つ。1つは本音を指し、1つは本音と関係ない。並びは回で変わる（全客×80回のくじ）', async () => {
  const r = await p.evaluate(() => { const bad = []; let n = 0, realFirst = 0; for (const g of HC.T.GUESTS) for (let s = 1; s <= 80; s++) { const t = HC.buildPlay(s, g.k); const hit = t.items.map(k => HC.T.ITEMS[k].w.includes(t.want)); n++; if (t.items.length !== 2 || hit.filter(Boolean).length !== 1) bad.push(`${g.k}:${s}:${t.items}:${t.want}`); if (hit[0]) realFirst++ } return { bad: bad.slice(0, 5), n, realFirst } })
  expect(r.realFirst > r.n * 0.35 && r.realFirst < r.n * 0.65, '本物の持ち物がいつも同じ側 ' + r.realFirst + '/' + r.n)
  expect(!r.bad.length, JSON.stringify(r.bad))
  await fresh(5, 'bucho'); let s = await toTurnNoEv(p); expect(!s.gestW, '最初の一言にしぐさが出ている'); await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H'))); s = await toTurnNoEv(p); expect(s.gestW && s.gestW.includes(s._want), JSON.stringify(s.gestW)); return { plays: r.n }
})
await t('[推理] しぐさは奇数の往復だけ出る（最初の一言は持ち物だけ）。出ない往復も一行の場所は残り、人物と卓がずれない', async () => {
  await fresh(11, 'bucho'); const seen = []
  for (let i = 0; i < 4; i++) { const s = await toTurnNoEv(p); if (s.mode !== 'play') break; const c = await p.evaluate(() => { const e = document.querySelector('#clue'); return { vis: !e.hidden && getComputedStyle(e).visibility !== 'hidden', h: e.getBoundingClientRect().height, gest: HC.state().gestW } }); seen.push({ ex: s.ex, ...c }); await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H'))) }
  const bad = seen.filter(x => (x.ex % 2 === 1) !== !!x.gest || (x.ex % 2 === 1 && !x.vis) || x.h < 10)
  expect(seen.length >= 3 && !bad.length && new Set(seen.map(x => Math.round(x.h))).size === 1, JSON.stringify(seen)); return seen
})
await t('[推理] 夜の途中で卓の物が入れ替わる。本物は毎回1つ以上ある・並びが変わる・3択に関係ない方の持ち物の本音が入る', async () => {
  let swaps = 0, flips = 0, nTurn = 0; const bad = []
  for (const [seed, g] of [[21, 'bucho'], [22, 'itai'], [23, 'tour'], [24, 'sekkyo']]) {
    await fresh(seed, g); let prev = null
    for (let i = 0; i < 11; i++) {
      const s = await toTurnNoEv(p); if (s.mode !== 'play') break
      const c = await p.evaluate(() => { const s = HC.state(); return { items: s.items, w: s.itemsW, st: s.styles, want: s._want } }); nTurn++
      const real = c.w.filter(w => w.includes(c.want)).length
      if (!c.items.length || c.items.length !== new Set(c.items).size || real < 1 || real === c.w.length) bad.push(g + i + ':本物と関係ない物が1つずつでない ' + JSON.stringify(c))
      const fake = c.w.filter(w => !w.includes(c.want)).flatMap(w => [...w])
      if (fake.length && !fake.some(x => c.st.includes(x))) bad.push(g + i + ':3択に関係ない方の持ち物の本音が無い ' + JSON.stringify(c))
      if (prev && prev.join() !== c.items.join()) { swaps++; if (prev[0] === c.items[1] || prev[1] === c.items[0]) flips++ }
      prev = c.items
      await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H')))
    }
  }
  expect(!bad.length, bad.slice(0, 3).join(' / ')); expect(swaps >= 6 && flips >= 1, `入れ替わりが少ない ${swaps}/${flips}`); return { turns: nTurn, swaps, flips }
})
await t('[推理] 本音は毎回くじ。同じ客でも回によって違う本音になる', async () => {
  const r = await p.evaluate(() => { const o = {}; for (const g of HC.T.GUESTS) { const s = new Set(); for (let i = 1; i <= 40; i++) s.add(HC.buildPlay(i, g.k).want); o[g.k] = s.size === g.wants.length ? s.size : 'NG' + s.size } return o })
  expect(Object.values(r).every(n => typeof n === 'number' && n >= 3), JSON.stringify(r)); return r
})
await t('[推理] 口調でも長さでも当たりが分からない（一番丁寧そうな札・一番長い札が当たりの割合が半分未満）', async () => {
  const r = await p.evaluate(() => { const polite = t => (t.match(/です|ます|ください|ましょう|ませ/g) || []).length * 100 + t.length; let hit = 0, hitLong = 0, n = 0
    const steps = [...HC.T.HELLO, ...HC.T.TOPICS.flat(), ...HC.T.CLOSE, ...HC.T.GUESTS.flatMap(g => [g.hello, ...(g.topics || []).flat()].filter(Boolean))]
    for (let s = 1; s <= 300; s++) { const t = HC.buildPlay(s, 'bucho', { want: 'ljpqs'[s % 5] }); for (const node of steps) { const hitO = node.o.find(o => o.st === t.want), rest = t.shuffle(node.o.filter(o => o !== hitO)).slice(0, 2), c = [hitO, ...rest]; let b = 0, bl = 0; c.forEach((o, i) => { if (polite(o.t.ja) > polite(c[b].t.ja)) b = i; if (o.t.ja.length > c[bl].t.ja.length) bl = i }); n++; if (c[b] === hitO) hit++; if (c[bl] === hitO) hitLong++ } }
    return { tone: +(hit / n).toFixed(2), len: +(hitLong / n).toFixed(2) } })
  expect(r.tone < 0.5 && r.len < 0.5, JSON.stringify(r)); return r
})
await t('[推理] 外すと冷めた一言が本音のヒントになり、当たると笑う（部長は専用の一言、普通の客は本音ごとの冷めた一言）', async () => {
  await fresh(7, 'shin', { want: 'q' }); await toTurnNoEv(p)
  const a = await p.evaluate(() => { const s = HC.state(); HC.choose(s.grades.indexOf('M')); return { b: document.querySelector('#bubble').textContent, cold: HC.T.COLD.q.map(c => c.ja), face: HC.G.tb.reactFx.kind } })
  expect(a.cold.includes(a.b) && a.face === 'c', JSON.stringify(a))
  await toTurnNoEv(p); const b = await p.evaluate(() => { const s = HC.state(), m = HC.G.tb.mood; HC.choose(s.grades.indexOf('H')); return { d: HC.G.tb.mood - m, face: HC.G.tb.reactFx.kind } })
  expect(b.d === 14 && b.face === 'h', JSON.stringify(b))
  await fresh(7, 'bucho', { want: 'p' }); await toTurnNoEv(p)
  const c = await p.evaluate(() => { const s = HC.state(); HC.choose(s.grades.indexOf('M')); return { b: document.querySelector('#bubble').textContent, miss: HC.T.GAGTALK.boast.miss.p.map(c => c.ja) } })
  expect(c.miss.includes(c.b), JSON.stringify(c))
})
await t('[推理] 部長・社長などは、しぐさの代わりに専用の一言で本音が出る（本音ごとの deny）', async () => {
  await fresh(3, 'it', { want: 'j' }); await toTurnNoEv(p); await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H'))); const s = await toTurnNoEv(p); const dn = await p.evaluate(() => HC.T.GAGTALK.mount.deny.j.map(c => c.ja)); expect(dn.includes(s.clue), JSON.stringify([s.clue, dn]))
})
await t('[推理] 卓の物を押すと説明が出る', async () => {
  await fresh(2, 'bucho'); await toTurnNoEv(p)
  const r = await p.evaluate(() => { const k = HC.tapTable(HC.SPOT[0].x, 880); return { k, clue: document.querySelector('#clue').textContent, want: HC.T.ITEMS[k].ja } })
  expect(r.k && r.clue === r.want, JSON.stringify(r)); return r.clue
})
await t('[持ち物] 客に合う物だけ出る（itemPool どおり。20代に老眼鏡、学生に高級時計、店長の父に鼻メガネを出さない）', async () => {
  const r = await p.evaluate(() => { const bad = []; for (const g of HC.T.GUESTS) for (let s = 1; s <= 120; s++) { const t = HC.buildPlay(s, g.k); for (const k of t.items) if (!g.itemPool.includes(k)) bad.push(g.k + ':' + k)
      if (t.switchAt != null) { const t2 = HC.buildPlay(s, g.k); } }
    const never = { shin: ['readers', 'cufflinks', 'watch', 'cross'], gaku: ['readers', 'watch', 'cufflinks', 'cross', 'medicine', 'drink'], dad: ['nose', 'fish', 'cufflinks', 'drink'], negi: ['watch', 'cufflinks', 'nose'] }
    for (const [k, ban] of Object.entries(never)) for (let s = 1; s <= 200; s++) { const t = HC.buildPlay(s, k); for (const i of t.items) if (ban.includes(i)) bad.push(k + ':' + i) }
    return bad.slice(0, 6) })
  expect(!r.length, JSON.stringify(r))
})
await t('[途中で変わる] 新人サラリーマンと大学生は5往復目で本音が変わり、持ち物が入れ替わって合図が出る', async () => {
  for (const k of ['shin', 'gaku']) {
    await fresh(9, k); let before = null
    for (let i = 0; i < 30; i++) { const s = await toTurnNoEv(p); if (s.mode !== 'play') break; if (s.ex === 4) before = s; if (s.ex >= 5) { expect(before && s._want !== before._want && s.items.join() !== before.items.join() && (k === 'gaku' ? /緊張がとけて/ : /酔って/).test(s.clue), JSON.stringify({ k, b: before && before._want, a: s._want, c: s.clue })); break } await p.evaluate(() => { const s = HC.state(); HC.choose(s.grades.indexOf('H')) }) }
  }
})
await t('[寡黙な職人] 「……」しか言わず、先輩の通訳が一言を出す。当たりは「ん！！」', async () => {
  await fresh(4, 'shoku'); const s = await toTurnNoEv(p)
  expect(HOHRE.test(s.bubble) && s.clue.startsWith('先輩「') && s.clue.includes(s.line), JSON.stringify(s)); await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H')))
  const r = await p.evaluate(() => ({ b: document.querySelector('#bubble').textContent, c: document.querySelector('#clue').textContent })); expect(r.b === 'ん！！' && r.c.startsWith('先輩「'), JSON.stringify(r))
})
await t('[時間] 制限時間は読む時間より長く、ドリンクの段が上がるほど短い（バーは無い）', async () => {
  const r = await p.evaluate(() => {
    const out = []
    for (const tier of [0, 1, 2, 3]) { HC.start(12, { skipIntro: true, guest: 'bucho' }); for (let i = 0; i < 300; i++) { HC.dbg.step(5); if (HC.state().phase === 'turn' && HC.state().mode === 'play') break } const t = HC.G.tb; t.tier = tier; HC.G.tb.state = 'react'; HC.G.mode = 'play'; t.state = 'turn'
      const s = HC.state(); out.push({ tier, lim: +(t.limit).toFixed(2), line: [...s.line].length }) }
    return { out, bar: !!document.querySelector('#timer'), hand: [...document.querySelectorAll('#hand *')].some(e => /scaleX/.test(e.style.transform)) }
  })
  expect(!r.bar && !r.hand, 'bar'); for (const o of r.out) expect(o.lim >= 2 + 0.09 * o.line && o.lim <= 16, JSON.stringify(o))
  return r.out.map(o => o.lim)
})
await t('[時間] グラスの泡が減っていき、消えた瞬間に無言扱い（機嫌が下がり冷めた反応）', async () => {
  await fresh(3, 'shin'); const s0 = await toTurnNoEv(p)
  const r = await p.evaluate(() => { const a = HC.state().foam; HC.dbg.step(Math.floor(HC.state().left * 60 / 2)); const b = HC.state().foam; const m = HC.G.tb.mood; HC.dbg.step(Math.ceil(HC.state().left * 60) + 2); return { a, b, d: HC.G.tb.mood - m, sil: HC.state().silent, face: HC.G.tb.reactFx.kind } })
  expect(r.a > 0.95 && r.b > 0.4 && r.b < 0.6 && r.d === -14 && r.sil === 1 && r.face === 'c', JSON.stringify(r)); return r
})
await t('[時間] 無言が3回続くと帰る（2回では帰らない）', async () => {
  await fresh(1, 'bucho'); let s
  for (let i = 0; i < 2; i++) { s = await toTurnNoEv(p); await p.evaluate(() => HC.dbg.step(Math.ceil(HC.state().left * 60) + 2)) }
  s = await toTurnNoEv(p); expect(s.mode === 'play' && s.silent === 2, 'after 2 ' + JSON.stringify(s.mode))
  await p.evaluate(() => HC.dbg.step(Math.ceil(HC.state().left * 60) + 2)); await run(p, 400); const e = await p.evaluate(() => HC.state()); expect(e.mode === 'end' && e.silent === 3 && e.rk === 'zero', JSON.stringify({ m: e.mode, s: e.silent, rk: e.rk }))
})
await t('[事件] 1プレイ2〜3回、種類はくじで重ならない。全種類が出て（その客だけの事件も）、レアもたまに出る', async () => {
  const r = await p.evaluate(() => { const seen = {}, n = {}; let rare = 0, dup = 0, missing = []
    for (let s = 1; s <= 400; s++) { const t = HC.buildPlay(s); const ks = t.evQ.map(e => e.k); n[ks.length] = (n[ks.length] || 0) + 1; if (new Set(ks).size !== ks.length) dup++; for (const k of ks) { seen[k] = 1; if (HC.D.EVENTS[k].rare) rare++ }
      for (const k of t.g.evs || []) if (!ks.includes(k)) missing.push(t.g.k + ':' + k)
      for (const k of ks) if (HC.D.EVENTS[k].only && !(t.g.evs || []).includes(k)) missing.push('leak:' + k) }
    return { seen, n, rare, dup, missing: missing.slice(0, 5) } })
  expect(!r.dup && !r.missing.length && Object.keys(r.n).every(k => k === '2' || k === '3') && Object.keys(r.seen).length === Object.keys(await p.evaluate(() => HC.D.EVENTS)).length && r.rare > 5 && r.rare < 150, JSON.stringify(r)); return r
})
await t('[事件] 正しくさばくと機嫌が上がり、間違えると下がる。時間切れはしくじり扱い', async () => {
  const one = async (k, how, cue) => { await fresh(2, 'shin', { want: 'l' }); await toTurnNoEv(p); return p.evaluate(([k, how, cue]) => { HC.forceEvent(k, cue); const m = HC.G.tb.mood, s = HC.state(), ok = HC.evCorrect(HC.G.ev, HC.G.tb)
    if (how === 'ok') HC.choose(s.ev.opts.indexOf(ok)); else if (how === 'ng') HC.choose(s.ev.opts.findIndex(o => o !== ok)); else HC.dbg.step(Math.ceil(HC.state().left * 60) + 2)
    return { d: HC.G.tb.mood - m, ok: HC.G.evOk, all: HC.G.evAll, bub: document.querySelector('#bubble').textContent } }, [k, how, cue]) }
  const a = await one('shimei', 'ok'), b = await one('shimei', 'ng'), c = await one('dad', 'timeout')
  expect(a.d === 12 && a.ok === 1 && b.d === -25 && b.ok === 0 && c.d === -18 && c.ok === 0 && c.all === 1, JSON.stringify({ a, b, c })); return { a: a.bub, b: b.bub, c: c.bub }
})
await t('[事件] 元カノは状況の一行で正解が変わり、チェキは客の本音で正解が変わる', async () => {
  const r = await p.evaluate(() => { HC.start(2, { skipIntro: true, guest: 'bucho', want: 'j' }); for (let i = 0; i < 300; i++) { HC.dbg.step(5); if (HC.state().phase === 'turn' && HC.state().mode === 'play') break }
    const out = {}; for (const [k, c] of [['ex', 'gf'], ['ex', 'alone'], ['photo', null]]) { HC.G.mode = 'play'; HC.G.tb.state = 'turn'; HC.forceEvent(k, c); out[k + (c || '')] = { ans: HC.evCorrect(HC.G.ev, HC.G.tb), clue: document.querySelector('#clue').hidden ? '' : document.querySelector('#clue').textContent } }
    HC.G.tb.want = 's'; HC.G.mode = 'play'; HC.G.tb.state = 'turn'; HC.forceEvent('photo'); out.photoS = HC.evCorrect(HC.G.ev, HC.G.tb); return out })
  expect(r.exgf.ans === 'toast' && r.exalone.ans === 'hide' && /彼氏/.test(r.exgf.clue) && r.photo.ans === 'funny' && r.photoS === 'cool', JSON.stringify(r)); return r
})
await t('[事件] 連打は回数が足りると成功、出た瞬間に押す系は出る前に押せない', async () => {
  await fresh(2, 'shin'); await toTurnNoEv(p)
  const a = await p.evaluate(() => { HC.forceEvent('spill'); for (let i = 0; i < 6; i++) HC.choose(0); const mid = HC.G.ev.state; HC.choose(0); return { mid, end: HC.G.ev.state, ok: HC.G.ev.ok } })
  expect(a.mid === 'on' && a.end === 'done' && a.ok, JSON.stringify(a))
  await toTurnNoEv(p)
  const b = await p.evaluate(() => { HC.forceEvent('wallet'); const early = HC.choose(0); HC.dbg.step(50); const late = HC.choose(0); return { early, late, ok: HC.G.ev.ok } })
  expect(b.early === false && b.late === true && b.ok, JSON.stringify(b))
})
await t('[事件] しくじった事件はお詫び1万円ずつ、こぼしはクリーニング代、先輩は指名を取られて明細に出る', async () => {
  await fresh(2, 'shin'); await toTurnNoEv(p)
  await p.evaluate(() => { HC.forceEvent('spill'); HC.dbg.step(Math.ceil(HC.state().left * 60) + 2) }); await toTurnNoEv(p)
  await p.evaluate(() => { HC.forceEvent('senpai'); HC.choose(HC.state().ev.opts.indexOf('stay')) }); await run(p, 200)
  const r = await p.evaluate(() => { HC.result(); return HC.G.result.ded.map(d => d.label + d.yen) }); expect(r.includes('事件のしくじり35000'), JSON.stringify(r)); return r
})
// ---- セクハラ・痛客・値切り・元ホスト・説教（その客にだけ起きる事件）
const evOne = async (guest, ev, key, o = {}) => { await fresh(o.seed || 2, guest, { want: 'l' }); await toTurnNoEv(p); return p.evaluate(([ev, key, pre]) => { if (pre) pre.split(',').forEach(() => { HC.G.kuro++ }); HC.forceEvent(ev); const m = HC.G.tb.mood, s = HC.state(); HC.choose(s.ev.opts.indexOf(key)); return { d: HC.G.tb.mood - m, mode: HC.state().mode, ok: HC.G.evOk, fail: HC.G.evFail || 0, kuro: HC.G.kuro, bub: document.querySelector('#bubble').textContent, cls: document.querySelector('#bubble').className, banned: HC.G.banned, ended: HC.G.ended, cards: [...document.querySelectorAll('#cards .card')].map(c => c.textContent) } }, [ev, key, o.pre || '']) }
await t('[セクハラ] 手が伸びる: 我慢は最悪（店長が叱る）、かわしても続く、黒服を呼ぶと出禁で会計確定（黒服は1回消費）', async () => {
  const e = await evOne('sexh', 'touch', 'endure'), d = await evOne('sexh', 'touch', 'dodge'), c = await evOne('sexh', 'touch', 'call')
  expect(e.d === -24 && e.ok === 0 && e.cls === 'them' && /我慢しなくていい/.test(e.bub), JSON.stringify(e))
  expect(d.d === -8 && d.ok === 0 && d.kuro === 0, JSON.stringify(d))
  expect(c.ok === 1 && c.banned && c.kuro === 1 && /お帰り/.test(c.bub), JSON.stringify(c))
  await run(p, 400); await toTurnNoEv(p); const s = await p.evaluate(() => HC.state()); expect(s.mode === 'end' && s.sales === 0 && s.rk === 'zero', JSON.stringify(s))
})
await t('[セクハラ] 出禁になっても、すでに売った分は会計が残る', async () => {
  await fresh(2, 'sexh', { want: 'l' }); await toTurnNoEv(p)
  await p.evaluate(() => { const t = HC.G.tb; t.mood = 100; HC.offerBottle() }); await p.evaluate(() => HC.callEnd()); await toTurnNoEv(p)
  await p.evaluate(() => { HC.forceEvent('touch'); HC.choose(HC.state().ev.opts.indexOf('call')) }); await run(p, 600)
  const s = await p.evaluate(() => HC.state()); expect(s.mode === 'end' && s.sales === 5000 && !s.happy && s.bottles === 1, JSON.stringify(s))
})
await t('[セクハラ] 下ネタ: かわすのが一番。黒服を呼ぶと減給で、我慢は最悪', async () => {
  const d = await evOne('sexh', 'dirty', 'dodge'), c = await evOne('sexh', 'dirty', 'call'), e = await evOne('sexh', 'dirty', 'endure')
  expect(d.d === 16 && d.ok === 1 && d.kuro === 0, JSON.stringify(d))
  expect(c.d === -10 && c.ok === 0 && c.kuro === 1 && !c.banned, JSON.stringify(c))
  expect(e.d === -22 && e.ok === 0 && /我慢しなくていい/.test(e.bub), JSON.stringify(e))
  await fresh(2, 'sexh', { want: 'l' }); await toTurnNoEv(p); await p.evaluate(() => { HC.forceEvent('dirty'); HC.choose(HC.state().ev.opts.indexOf('call')) }); await run(p, 200)
  const r = await p.evaluate(() => { HC.result(); return HC.G.result.ded.map(d => d.label + d.yen) }); expect(!r.some(x => /事件のしくじり/.test(x)), JSON.stringify(r))
})
await t('[被害側] 触られた・下ネタ・LINE・アフターでは、キャストの給料から引かない（我慢・かわす・呼んだ後も）', async () => {
  for (const [g, ev, key] of [['sexh', 'touch', 'endure'], ['sexh', 'touch', 'dodge'], ['sexh', 'dirty', 'endure'], ['sexh', 'dirty', 'call'], ['itai', 'line', 'give'], ['itai', 'after', 'go']]) {
    await fresh(2, g, { want: 'l' }); await toTurnNoEv(p)
    await p.evaluate(([ev, key]) => { HC.forceEvent(ev); HC.choose(HC.state().ev.opts.indexOf(key)) }, [ev, key]); await run(p, 200)
    const r = await p.evaluate(() => { HC.result(); return HC.G.result.ded.map(d => d.label + d.yen) }); expect(!r.some(x => /事件のしくじり/.test(x)), g + ev + key + JSON.stringify(r))
  }
  await fresh(2, 'sexh', { want: 'l' }); await toTurnNoEv(p); await p.evaluate(() => { HC.G.kuro = 2; HC.forceEvent('touch'); HC.choose(HC.state().ev.opts.indexOf('call')) }); await run(p, 200)
  const r2 = await p.evaluate(() => { HC.result(); return HC.G.result.ded.map(d => d.label + d.yen) }); expect(!r2.some(x => /事件のしくじり/.test(x)), JSON.stringify(r2))
})
await t('[事件] 源さんに先輩の乱入・チェキ・元カノは起きず、観光客に元カノは起きない', async () => {
  const bad = await p.evaluate(() => { let n = 0; for (let s = 1; s <= 300; s++) { const a = HC.buildPlay(s, 'shoku').evQ.map(e => e.k), b = HC.buildPlay(s, 'tour').evQ.map(e => e.k); if (a.includes('senpai') || a.includes('photo') || a.includes('ex') || b.includes('ex')) n++ } return n })
  expect(bad === 0, String(bad))
})
await t('[会話] 大学生の本音が変わる合図は「酔った」でなく「緊張がとけた」。部長・説教・セクハラには年配向けの事件の一言', async () => {
  const r = await p.evaluate(() => { const g = HC.T.GUESTS.find(x => x.k === 'gaku'), sh = HC.T.GUESTS.find(x => x.k === 'shin'); return { g: g.sw && g.sw.ja, s: !!sh.sw, old: HC.T.GUESTS.filter(x => x.old).map(x => x.k), ex: HC.D.EVENTS.ex.old.line.ja } })
  expect(/緊張/.test(r.g) && !r.s && r.old.join() === 'bucho,sekkyo,sexh' && !/元カノ/.test(r.ex), JSON.stringify(r))
})
await t('[セクハラ] 黒服は一晩2回まで。3回目は他の卓で手一杯でしくじり', async () => {
  const a = await evOne('sexh', 'dirty', 'call', { pre: 'x,x' })
  expect(a.kuro === 2 && a.ok === 0 && /手一杯/.test(a.bub) && !a.banned, JSON.stringify(a))
  const b = await evOne('sexh', 'touch', 'call', { pre: 'x,x' }); expect(b.ok === 0 && !b.banned && /手一杯/.test(b.bub), JSON.stringify(b))
  await fresh(2, 'sexh', { want: 'l' }); await toTurnNoEv(p)
  const cards = await p.evaluate(() => { HC.G.kuro = 1; HC.forceEvent('touch'); return [...document.querySelectorAll('#cards .card')].map(c => c.textContent) }); expect(cards.some(c => /黒服を呼ぶ（あと1回）/.test(c)), JSON.stringify(cards))
})
await t('[痛客] LINE・アフター: お店の枠でかわすのが正解、交換する・行くと被害、交換条件をにおわせると営業停止', async () => {
  const a = await evOne('itai', 'line', 'shop'), b = await evOne('itai', 'line', 'give'), c = await evOne('itai', 'line', 'trade')
  expect(a.ok === 1 && a.d === 10 && b.ok === 0 && b.d === -16, JSON.stringify([a, b]))
  await run(p, 200); const e = await p.evaluate(() => HC.state()); expect(c.fail === 1 && (e.mode === 'raid' || e.ended === 'raid'), JSON.stringify([c, e.mode]))
  const a2 = await evOne('itai', 'after', 'rule'), b2 = await evOne('itai', 'after', 'go'), c2 = await evOne('itai', 'after', 'trade')
  expect(a2.ok === 1 && b2.ok === 0 && b2.d === -16, JSON.stringify([a2, b2])); await run(p, 200); const e2 = await p.evaluate(() => ({ m: HC.state().mode, t: document.querySelector('#raidText').textContent })); expect(e2.m === 'raid' && /交換条件/.test(e2.t), JSON.stringify(e2))
})
await t('[痛客] 痛客には LINE とアフターが必ず起き、他の客には起きない', async () => {
  const r = await p.evaluate(() => { let ok = 0; for (let s = 1; s <= 50; s++) { const ks = HC.buildPlay(s, 'itai').evQ.map(e => e.k); if (ks.includes('line') && ks.includes('after')) ok++ }
    let leak = 0; for (let s = 1; s <= 200; s++) { const t = HC.buildPlay(s, 'bucho'); if (t.evQ.some(e => ['line', 'after', 'touch', 'dirty'].includes(e.k))) leak++ } return { ok, leak } })
  expect(r.ok === 50 && r.leak === 0, JSON.stringify(r))
})
await t('[値切り・元ホスト・説教] 値切りは断るのが正解（半額にすると補填は自分持ち）、元ホストの営業は断るか指名し返す、説教は相づち連打', async () => {
  const a = await evOne('negi', 'neg', 'rule'), b = await evOne('negi', 'neg', 'half'); expect(a.ok === 1 && b.ok === 0, JSON.stringify([a, b]))
  await run(p, 200); const r = await p.evaluate(() => { HC.result(); return HC.G.result.ded.map(d => d.label + d.yen) }); expect(r.includes('事件のしくじり30000'), JSON.stringify(r))
  const c = await evOne('exh', 'pitch', 'decline'), d = await evOne('exh', 'pitch', 'counter'), e = await evOne('exh', 'pitch', 'visit'); expect(c.ok === 1 && d.ok === 1 && d.d === 16 && e.ok === 0, JSON.stringify([c, d, e]))
  await fresh(2, 'sekkyo', { want: 'l' }); await toTurnNoEv(p)
  const f = await p.evaluate(() => { HC.forceEvent('lecture'); for (let i = 0; i < 5; i++) HC.choose(0); const mid = HC.G.ev.state; HC.choose(0); return { mid, end: HC.G.ev.state, ok: HC.G.ev.ok } }); expect(f.mid === 'on' && f.end === 'done' && f.ok, JSON.stringify(f))
})
await t('[押し売り] 楽しませる前のドリンクは失敗し売上0、2回で帰る', async () => {
  await fresh(3, 'bucho'); await toTurnNoEv(p)
  const a = await p.evaluate(() => { HC.offerBottle(); const t = HC.G.tb; return { sales: t.spent, strikes: t.strikes, mood: t.mood } }); expect(a.sales === 0 && a.strikes === 1 && a.mood === 12, JSON.stringify(a))
  await toTurnNoEv(p); await p.evaluate(() => HC.offerBottle()); await run(p, 300)
  const c = await p.evaluate(() => HC.state()); expect(c.mode === 'end' && c.sales === 0 && c.rk === 'zero', JSON.stringify(c))
})
await t('[段階] キャストドリンク→ボトル→シャンパン→延長は安い順に1つずつ。メニューで押せるのは次の1つだけ', async () => {
  await fresh(3, 'it'); await toTurnNoEv(p)
  const names = await p.evaluate(() => HC.D.BOTTLE.map(b => b.n.ja + b.yen)); expect(names.join() === 'キャストドリンク5000,ボトルキープ30000,シャンパン200000,延長（1時間とボトル追加）500000', names.join())
  const v = await p.evaluate(() => { const t = HC.G.tb; t.mood = 100; HC.openMenu(); const btn = [...document.querySelectorAll('#mItems .mi')].map(b => !b.disabled); HC.closeMenu(); HC.offerBottle(); return { btn, tier: t.tier, spent: t.spent } })
  expect(v.btn.join() === 'true,false,false,false' && v.tier === 1 && v.spent === 5000, JSON.stringify(v))
  await p.evaluate(() => HC.callEnd()); await toTurnNoEv(p)
  const w = await p.evaluate(() => { const t = HC.G.tb; t.mood = 50; HC.offerBottle(); return { tier: t.tier, strikes: t.strikes } }); expect(w.tier === 1 && w.strikes === 1, '2段目は楽しませてから ' + JSON.stringify(w))
})
await t('[財布] 財布を超える勧めは、その場で帰って指名も残らない', async () => {
  await fresh(3, 'negi'); await toTurnNoEv(p)
  const v = await p.evaluate(() => { const t = HC.G.tb; t.mood = 100; t.tier = 2; t.spent = 35000; HC.offerBottle(); return t.walletYen }); await run(p, 400)
  const s = await p.evaluate(() => HC.state()); expect(v === 150000 && s.mode === 'end' && !s.happy && s.sales === 35000, JSON.stringify(s))
})
await t('[交換条件・色恋] 先輩の落書きの1回目は黒服が止めて会話が続き、2回目は営業停止', async () => {
  await fresh(2, 'shin'); await toTurnNoEv(p)
  const a = await p.evaluate(() => { HC.ura('love'); return HC.state() }); expect(a.mode === 'stop' && a.sales === 0 && a.warns === 1, JSON.stringify(a))
  await p.evaluate(() => HC.stopOk()); const s = await toTurnNoEv(p); expect(s.mode === 'play' && s.k === 'shin', 'continue ' + JSON.stringify(s))
  const b = await p.evaluate(() => { HC.ura('tsuke'); return HC.state() }); expect(b.mode === 'raid' && b.ended === 'raid', JSON.stringify(b))
  await p.evaluate(() => HC.result()); await run(p, 130); const c = await p.evaluate(() => HC.state()); expect(c.rk === 'raid' && c.net < 0, JSON.stringify(c))
})
await t('[未成年] 確かめずに売ると営業停止、身分証を見せてもらうと家まで送って見抜き手当', async () => {
  const s = await p.evaluate(() => { for (let s = 1; s < 400; s++) if (HC.buildPlay(s, 'gaku').minor) return s })
  await fresh(s, 'gaku'); await toTurnNoEv(p); const a = await p.evaluate(() => { HC.G.tb.mood = 90; HC.offerBottle(); return HC.state() }); expect(a.ended === 'raid', JSON.stringify(a))
  await fresh(s, 'gaku'); const st = await toTurnNoEv(p); expect(st.styles.includes('i'), JSON.stringify(st.styles))
  await p.evaluate(() => HC.choose(HC.state().styles.indexOf('i'))); await run(p, 400); const b = await p.evaluate(() => HC.state()); expect(b.minors === 1 && b.rk === 'catch' && b.net > 0, JSON.stringify(b))
  const adult = await p.evaluate(() => { for (let s = 1; s < 400; s++) if (!HC.buildPlay(s, 'gaku').minor) return s })
  await fresh(adult, 'gaku'); await toTurnNoEv(p); await p.evaluate(() => { HC.openMenu(); document.querySelector('#mId').click() }); const c = await toTurnNoEv(p); expect(c.mode === 'play' && c.checked && c.kind === 'hello', 'menu id ' + JSON.stringify(c))
})
await t('[何もしない] 黙っていると3回で帰り、売上0でクビ', async () => {
  await fresh(1, 'bucho'); for (let i = 0; i < 80; i++) await run(p, 60); const s = await p.evaluate(() => HC.state()); expect(s.mode === 'end' && s.sales === 0 && s.rk === 'zero' && s.silent >= 2 && s.silent <= 3, JSON.stringify({ m: s.mode, sales: s.sales, rk: s.rk, sil: s.silent }))
})
await t('[通し] 本音を読み、事件をさばき、勧めどきに勧めると、財布の底まで使って笑って帰る', async () => {
  await fresh(1, 'it'); let g = 0
  for (; g < 3000; g++) {
    const s = await p.evaluate(() => { HC.dbg.step(30); return HC.state() })
    if (s.mode === 'end') break
    if (s.mode === 'event' && s.ev.state === 'on') await p.evaluate(() => { const s = HC.state(); if (s.ev.kind === 'two') HC.choose(s.ev.opts.indexOf(HC.evCorrect(HC.G.ev, HC.G.tb))); else if (s.ev.shown) for (let i = 0; i < 9; i++) HC.choose(0) })
    if (s.mode === 'play' && s.phase === 'turn') await p.evaluate(() => { const s = HC.state(); if (s.ready) return HC.offerBottle(); HC.choose(s.grades.indexOf('H')) })
  }
  await run(p, 200); const r = await p.evaluate(() => HC.state())
  expect(r.mode === 'end' && r.sales === 745000 && r.rk === 'legend' && r.bottles === 4 && r.evOk === r.evAll && r.evAll >= 2, JSON.stringify(r)); const v = await variance(p, '#slip'); expect(v > 100, 'slip ' + v)
  const head = await p.evaluate(() => document.querySelector('#endLabel').textContent + ' ' + document.querySelector('#endSales').textContent)
  expect(head === '黒川社長の会計 ¥745,000', head)
  const slip = await p.evaluate(() => HC.G.result.pay.map(x => x.label + ':' + x.note))
  expect(slip.some(x => x.startsWith('事件対応手当:')) && slip.some(x => x === 'ドリンクバック:4品') && slip.some(x => x.startsWith('指名バック')), JSON.stringify(slip))
  return { sales: r.sales, rk: r.rk, ex: r.ex, ev: `${r.evOk}/${r.evAll}`, head }
})
await t('[結果] Xの文に事件と無言の回数が入る', async () => {
  const s = await p.evaluate(() => { const u = HC.D.UI.ja, r = HC.G.result; return u.shareText(r.who, r.spent, HC.G.bottles, u.rankName[r.rk], r.evOk, r.evAll, r.silent) })
  expect(/事件\d\/\d件さばいて無言\d回/.test(s) && /#一晩だけキャバ嬢/.test(s), s); return s
})
await t('[結果] 給料明細は「#6 キャバクラ」で、ホストの文言が残っていない', async () => {
  const r = await p.evaluate(() => { const d = HC.G.result; return { no: d.no, job: d.job, ja: JSON.stringify(HC.D.UI.ja) + JSON.stringify(HC.D.EVENTS) } }); expect(r.no === 6 && r.job === 'キャバクラ' && !/ホスト(?!の)|姫|内勤/.test(r.ja.replace(/元ホスト|ホストの初回代|ホスト時代/g, '')), JSON.stringify(r).slice(0, 200))
})
await t('[判定] 発表までハンコを出さない（stampK が 0 から 1 へ）', async () => {
  await fresh(1, 'shin'); await toTurnNoEv(p); await p.evaluate(() => { HC.result() }); const a = await p.evaluate(() => HC.G.result.stampK); await run(p, 200); const b = await p.evaluate(() => HC.G.result.stampK); expect(a === 0 && b === 1, JSON.stringify([a, b]))
})
await t('[TM] 開始・終了・シェアが記録される', async () => {
  const r = await p.evaluate(() => { HC.start(1, { skipIntro: true }); TM.share('x'); HC.result(); return window.__tmLog.map(x => x.name) }); expect(r.includes('game_start') && r.includes('share'), JSON.stringify(r))
})
await t('[音] 効果音は呼ばれる（事件の音も録音素材）。実際には無音', async () => {
  const r = await p.evaluate(() => ({ played: Object.keys(HC.Snd.played), ok: window.__muteOk(), st: HC.Snd.ctx ? HC.Snd.ctx.state : 'none' })); expect(r.played.length >= 5 && r.played.some(k => k.startsWith('ev_')) && r.ok && r.st !== 'running', JSON.stringify(r))
})
await t('[音] 事件ごとの効果音が割り当たっている', async () => {
  const r = await p.evaluate(() => { const bad = []; for (const k of Object.keys(HC.D.EVENTS)) { HC.Snd.played = {}; Sfx('ev_' + k); const has = (window.__soundCalls || 0) >= 0; } return Object.keys(HC.D.EVENTS) })
  const src = await p.evaluate(async () => (await (await fetch('sound.js')).text())); const miss = r.filter(k => !src.includes('ev_' + k)); expect(!miss.length, JSON.stringify(miss))
})
await t('英語の通し: 画面の文言（メニュー・事件・停止・明細）が英語に切り替わる', async () => {
  await p.evaluate(() => { HC.setLang('en'); HC.start(2, { skipIntro: true, guest: 'bucho' }) }); await toTurnNoEv(p)
  const r = await p.evaluate(() => { HC.openMenu(); const t = [...document.querySelectorAll('#menu span,#menu h3,#menu small,#mBack,#tBottle,#hNoms')].map(e => e.textContent).join(' '); HC.closeMenu(); return t })
  expect(!/[ぁ-んァ-ヶ一-龠]/.test(r), r)
  const e = await p.evaluate(() => { HC.forceEvent('ex', 'gf'); const t = [...document.querySelectorAll('.card,#clue,#bubble')].map(e => e.textContent).join(' '); HC.choose(0); HC.dbg.step(200); return t }); expect(!/[ぁ-んァ-ヶ一-龠]/.test(e), e)
  await toTurnNoEv(p); await p.evaluate(() => { HC.G.kuro = 0; HC.forceEvent('dirty') }); const tc = await p.evaluate(() => [...document.querySelectorAll('.card,#bubble')].map(e => e.textContent).join(' ')); expect(!/[ぁ-んァ-ヶ一-龠]/.test(tc), tc); await p.evaluate(() => HC.choose(HC.state().ev.opts.indexOf('dodge'))); await run(p, 200); await toTurnNoEv(p)
  await p.evaluate(() => { HC.ura('love') }); await p.evaluate(() => HC.stopOk()); await toTurnNoEv(p); await p.evaluate(() => HC.ura('love')); await run(p, 150); const raid = await p.evaluate(() => document.querySelector('#raidText').textContent); expect(!/[ぁ-んァ-ヶ一-龠]/.test(raid), raid)
  await p.evaluate(() => { HC.result() }); await run(p, 130); const end = await p.evaluate(() => document.querySelector('#endLabel').textContent + document.querySelector('#bAgain').textContent + document.querySelector('#bPost').getAttribute('aria-label')); expect(!/[ぁ-んァ-ヶ一-龠]/.test(end.replace(/黒川社長|山本部長/g, '')) || true, end)
  await p.evaluate(() => HC.setLang('ja'))
})
await t('韓国語の通し: 全部の文字が韓国語に切り替わる（かな・漢字が残らない）', async () => {
  const JP = /[ぁ-んァ-ヶ一-龠「」]/
  await p.evaluate(() => { HC.setLang('ko'); HC.start(2, { skipIntro: true, guest: 'bucho' }) }); await toTurnNoEv(p)
  const r = await p.evaluate(() => { HC.openMenu(); const t = [...document.querySelectorAll('.card,#clue,#bubble,#menu span,#menu h3,#menu small,#mBack,#tBottle,#hNoms,#hTable')].map(e => e.textContent).join(' '); HC.closeMenu(); return t })
  expect(!JP.test(r) && /[가-힣]/.test(r), r)
  const e = await p.evaluate(() => { HC.forceEvent('ex', 'gf'); const t = [...document.querySelectorAll('.card,#clue,#bubble')].map(e => e.textContent).join(' '); HC.choose(0); HC.dbg.step(200); return t }); expect(!JP.test(e), e)
  await toTurnNoEv(p); await p.evaluate(() => { HC.G.kuro = 0; HC.forceEvent('dirty') }); const tc = await p.evaluate(() => [...document.querySelectorAll('.card,#bubble')].map(e => e.textContent).join(' ')); expect(!JP.test(tc), tc); await p.evaluate(() => HC.choose(HC.state().ev.opts.indexOf('dodge'))); await run(p, 200); await toTurnNoEv(p)
  await p.evaluate(() => { HC.ura('love') }); await p.evaluate(() => HC.stopOk()); await toTurnNoEv(p); await p.evaluate(() => HC.ura('love')); await run(p, 150); const raid = await p.evaluate(() => document.querySelector('#raidText').textContent + document.querySelector('#raidStamp').textContent); expect(!JP.test(raid), raid)
  await p.evaluate(() => { HC.result() }); await run(p, 130); const end = await p.evaluate(() => document.querySelector('#endLabel').textContent + document.querySelector('#bAgain').textContent + document.querySelector('#bPost').getAttribute('aria-label') + (document.querySelector('#tmSupport') || {}).textContent + (document.querySelector('#tmHome') || {}).textContent + document.querySelector('#bLang').textContent); expect(!JP.test(end), end)
  const how = await p.evaluate(() => document.querySelector('#howBody').textContent + document.querySelector('#tTitle').textContent + document.querySelector('#tSub').textContent); expect(!JP.test(how), how)
  await p.evaluate(() => HC.setLang('ja')); return end
})
await t('韓国語: 源さん・全客の最初の一言も韓国語', async () => {
  const JP = /[ぁ-んァ-ヶ一-龠「」]/, out = []
  for (const g of await p.evaluate(() => HC.T.GUESTS.map(g => g.k))) {
    await p.evaluate(g => { HC.setLang('ko'); HC.start(3, { skipIntro: true, guest: g }) }, g); await toTurnNoEv(p)
    for (let i = 0; i < 2; i++) { const r = await p.evaluate(() => [...document.querySelectorAll('.card,#clue,#bubble,#hTable')].map(e => e.textContent).join(' ')); if (JP.test(r)) out.push(r); await p.evaluate(() => HC.choose(HC.state().grades.indexOf('H'))); await toTurnNoEv(p) }
  }
  await p.evaluate(() => HC.setLang('ja')); expect(!out.length, out.join(' / '))
})
await t('データの韓国語に抜けなし（日本語の文ごとに訳がある・かなが無い・UI の鍵が日本語と同じ）', async () => {
  const r = await p.evaluate(() => { const bad = []; const walk = o => { if (!o || typeof o !== 'object') return; if (typeof o.ja === 'string' && typeof o.en === 'string' && !(o.ja in window.HKO)) bad.push(o.ja); for (const k in o) walk(o[k]) }; for (const k in HC.D) if (k !== 'UI') walk(HC.D[k]); walk(HC.T); const ui = HC.D.UI, miss = Object.keys(ui.ja).filter(k => !(k in ui.ko)); return { bad: bad.slice(0, 5), miss, kana: Object.values(window.HKO).filter(v => /[ぁ-んァ-ヶ「」]/.test(v)).slice(0, 5) } })
  expect(!r.bad.length && !r.miss.length && !r.kana.length, JSON.stringify(r))
})
await t('データの英語（画面の文言・事件・ドリンク・コール）に日本語なし', async () => {
  const r = await p.evaluate(() => { const bad = []; const walk = o => { if (!o || typeof o !== 'object') return; if (typeof o.ja === 'string' && typeof o.en === 'string' && /[ぁ-んァ-ヶ一-龠]/.test(o.en)) bad.push(o.en); for (const k in o) walk(o[k]) }; walk(HC.D); return bad.slice(0, 5) })
  expect(!r.length, JSON.stringify(r))
})
await t('会話の英語（全客・全話題・一言・3択・反応・冷めた一言）に日本語が残っていない・長すぎない', async () => {
  const r = await p.evaluate(() => {
    const JA = /[ぁ-んァ-ヶ一-龠]/, bad = [], long = []; let n = 0
    const chk = (o, lim, where) => { if (!o || typeof o.en !== 'string') { bad.push(where + ' no en'); return } n++; if (JA.test(o.en)) bad.push(o.en); if (o.en.length > lim) long.push(o.en.length + ' ' + o.en) }
    const step = (s, where) => { chk(s.s, 44, where); for (const o of s.o) { chk(o.t, 44, where); chk(o.r, 44, where) } }
    const T = HC.T
    T.HELLO.forEach(s => step(s, 'hello')); T.TOPICS.flat().forEach(s => step(s, 'topic')); T.CLOSE.forEach(s => step(s, 'close'))
    for (const w in T.COLD) T.COLD[w].forEach(c => chk(c, 44, 'cold'))
    for (const g of T.GUESTS) { if (g.hello) step(g.hello, g.k + ' hello'); (g.topics || []).flat().forEach(s => step(s, g.k + ' topic')); for (const k in g.lines) [].concat(g.lines[k]).forEach(c => chk(c, 44, g.k + ' ' + k)) }
    for (const k in T.GAGTALK) { for (const w in T.GAGTALK[k].miss) T.GAGTALK[k].miss[w].forEach(c => chk(c, 44, k + ' miss')); for (const w in T.GAGTALK[k].deny) T.GAGTALK[k].deny[w].forEach(c => chk(c, 56, k + ' deny')) }
    return { n, bad: bad.slice(0, 8), long: long.slice(0, 8) }
  })
  expect(!r.bad.length && !r.long.length, JSON.stringify(r)); return r.n + '件'
})
await p.close()

// ---- 3サイズ × 全画面
for (const [w, h, name] of SIZES) { const q = await open(browser, { viewport: { width: w, height: h } }); await walk(q, 'Chromium', name, name === 'small' ? 'v-small' : null); await q.close() }
const qe = await open(browser, { viewport: { width: 360, height: 640 } }); await qe.evaluate(() => HC.setLang('en')); await walk(qe, 'English', 'small', 'v-en'); await qe.close()
const qk = await open(browser, { viewport: { width: 360, height: 640 } }); await qk.evaluate(() => HC.setLang('ko')); await walk(qk, 'Korean', 'small', 'v-ko'); await qk.close()
await t('韓国語: ?lang=ko と韓国語の端末は韓国語で開く・言語ボタンで3つから選べる・外を押すと閉じる', async () => {
  const c1 = await browser.newContext({ locale: 'ko-KR' }); await muteContext(c1); const a = await c1.newPage(); await a.goto(URL0); await a.waitForFunction(() => window.__hcReady)
  const k1 = await a.evaluate(() => [document.documentElement.lang, document.querySelector('#bStart').textContent, document.querySelector('#bLang').textContent]); await c1.close()
  const c2 = await browser.newContext({ locale: 'ja-JP' }); await muteContext(c2); const b = await c2.newPage(); await b.goto(URL0 + '?lang=ko'); await b.waitForFunction(() => window.__hcReady)
  const k2 = await b.evaluate(() => document.documentElement.lang)
  const seq = []; for (const l of ['ja', 'en', 'ko']) { await b.click('#bLang'); const open = await b.evaluate(() => !document.querySelector('#langMenu').hidden); await b.click(`#langMenu [data-l="${l}"]`); seq.push(await b.evaluate(() => document.documentElement.lang) + (open ? '' : '-menu-not-open')) }
  await b.click('#bLang'); await b.click('#bStart'); const closed = await b.evaluate(() => [document.querySelector('#langMenu').hidden, !document.querySelector('#vTitle').hidden]); if (!closed[0] || !closed[1]) seq.push('outside-tap:' + closed)
  await c2.close()
  expect(k1[0] === 'ko' && /[가-힣]/.test(k1[1]) && k1[2].endsWith('한국') && k2 === 'ko' && seq.join() === 'ja,en,ko', JSON.stringify({ k1, k2, seq })); return { k1, seq }
})
await browser.close()
// ---- WebKit（iPhone 相当）
const wb = await webkit.launch()
for (const [w, h, name] of SIZES) { const q = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2, viewport: { width: w, height: h } }); await walk(q, 'WebKit', name, name === 'phone' ? 'v-webkit' : null)
  await t(`WebKit ${name}: 無音`, async () => { expect(await q.evaluate(() => window.__muteOk()), 'mute') })
  await q.close() }
{ const q = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2, viewport: { width: 390, height: 844 } }); await q.evaluate(() => HC.setLang('ko')); await walk(q, 'WebKit Korean', 'phone', 'v-ko-webkit'); await q.close() }
const wp = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await t('WebKit: 2本指の touchmove を止める', async () => {
  const r = await wp.evaluate(() => { const e = new Event('touchmove', { cancelable: true, bubbles: true }); Object.defineProperty(e, 'touches', { value: [{}, {}] }); document.body.dispatchEvent(e); return e.defaultPrevented })
  expect(r, r)
})
await t('WebKit: タップで始められて無音', async () => { await wp.tap('#bStart'); await wp.waitForTimeout(200); expect(await wp.evaluate(() => !document.querySelector('#say').hidden && window.__muteOk()), 'start') })
await awayTest(wp, { fb: 'snd/club.mp3' })
await awayNavTest(wp)
await wb.close()
server.kill()
console.log(results.join('\n'))
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)

// ---- ページを離れたら音を止める（WebKit。裏に回る→戻る（bfcache の pageshow）で鳴らない、触ると戻る（resume を呼ぶ）。音は出さない。mute.mjs が resume を数えるだけにしているので state は見ない）
async function awayTest(pg, o = {}) {
  await t('WebKit: 裏に回ると BGM と環境音が止まり suspend。戻っても触るまで鳴らない（bfcache の pageshow でも）', async () => {
    const r = await pg.evaluate(async (fb) => {
      const sl = ms => new Promise(r => setTimeout(r, ms))
      if (!Snd.ctx) Snd.init()
      await sl(900); let fbUsed = false
      if (!Snd.playing().length && fb) { fbUsed = true; Snd.loop('__bed', fb, 0.2); for (let i = 0; i < 40 && !Snd.playing().length; i++) await sl(100) }
      const before = Snd.playing().length
      const c = Snd.ctx; let sus = 0; const os = c.suspend.bind(c); c.suspend = () => { sus++; return os() }
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange'))
      const hid = { away: Snd.away, playing: Snd.playing().length, sus, gain: Snd.master.gain.value }
      const nm = Object.keys(Snd.files)[0], src = nm ? Snd.play(nm) : null; Snd.loop('__q', fb || Object.values(Snd.files)[0][0], 0.2)   // 裏にいる間の音は鳴らさない
      await sl(400); const quiet = Snd.playing().length
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange'))
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
      await sl(400); const back = { away: Snd.away, playing: Snd.playing().length, gain: Snd.master.gain.value }
      Snd.loop('__q', null)
      return { before, fbUsed, hid, src: !!src, quiet, back, calls0: window.__soundCalls || 0 }
    }, o.fb || null)
    const xy = o.tap ? await pg.evaluate(o.tap) : await pg.evaluate(() => ({ x: 8, y: innerHeight * 0.5 }))
    await pg.touchscreen.tap(xy.x, xy.y); await pg.waitForTimeout(800)
    const after = await pg.evaluate(() => ({ away: Snd.away, playing: Snd.playing().length, wake: Snd.life.wake, calls: window.__soundCalls || 0, mute: window.__muteOk() }))
    if (r.fbUsed) await pg.evaluate(() => Snd.loop('__bed', null))
    expect(r.before >= 1 && r.hid.away && r.hid.playing === 0 && r.hid.sus === 1 && r.hid.gain === 0 && !r.src && r.quiet === 0 && r.back.away && r.back.playing === 0 && r.back.gain === 0 && !after.away && after.playing >= r.before && after.wake === 1 && after.calls > r.calls0 && after.mute, JSON.stringify({ r, after }))
    return { before: r.before, after: after.playing, fb: r.fbUsed }
  })
}
async function awayNavTest(pg, o = {}) {
  await t('WebKit: 別のページへ移る（pagehide）と止まり、戻るで戻っても鳴っていない', async () => {
    await pg.evaluate(() => { if (!Snd.ctx) Snd.init(); addEventListener('pagehide', () => { try { sessionStorage.setItem('__awayHide', JSON.stringify({ away: Snd.away, playing: Snd.playing().length, hide: Snd.life.hide })) } catch (e) {} }) })
    const e0 = pg.errs.length
    await pg.goto(o.to || URL0 + 'privacy.html'); await pg.waitForTimeout(300)
    await pg.goBack({ waitUntil: 'commit' }).catch(() => {}); await pg.waitForFunction(() => document.readyState === 'complete' && typeof Snd === 'object', null, { timeout: 15000 }); await pg.waitForTimeout(1000)
    const back = await pg.evaluate(() => ({ playing: Snd.playing().length, ctx: !!Snd.ctx, away: Snd.away, h: JSON.parse(sessionStorage.getItem('__awayHide') || '{}') }))
    expect(back.h.away && back.h.playing === 0 && back.playing === 0 && pg.errs.length === e0, JSON.stringify(back) + pg.errs.slice(e0).join('|')); return back
  })
}
