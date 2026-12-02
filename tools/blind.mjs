// 目隠しの当たり率: 客の人柄（本音の候補 wants）だけ知っている人が、3択の型だけ見て当てる率（最初の一言と全客×300回）。目標は1/3前後
import '../mute-auto.mjs'
import { chromium } from 'playwright'
import { MUTE_LAUNCH, muteContext } from '../mute.mjs'
import { spawn } from 'node:child_process'
const PORT = 5996, srv = spawn(process.execPath, ['server.mjs'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, PORT: String(PORT) } }); await new Promise(r => setTimeout(r, 400))
const b = await chromium.launch(MUTE_LAUNCH), ctx = await b.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 } }); await muteContext(ctx)
await ctx.addInitScript(() => { try { localStorage.setItem('jc_played', '1'); localStorage.setItem('jc_tut_i', '1'); localStorage.setItem('jc_tut', '1') } catch (e) {} })
const p = await ctx.newPage(); p.on("console", m => console.log("C", m.text().slice(0,200))); p.on("pageerror", e => console.log("ERR", e.message)); await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => window.__hcReady)
const res = await p.evaluate(() => { const out = {}; let tot = 0, n = 0
  for (const g of HC.T.GUESTS) { let s = 0, m = 0; const W = g.wants
    for (let seed = 1; seed <= 300; seed++) { HC.dbg.pause(true); HC.start(seed * 31, { skipIntro: true, guest: g.k }); for (let i = 0; i < 40 && HC.state().phase !== 'turn'; i++) HC.dbg.step(10)
      const st = HC.state(); if (st.phase !== 'turn') continue; const cand = st.styles.filter(x => W.includes(x)); s += cand.includes(st._want) ? 1 / cand.length : 0; m++ }
    out[g.k] = +(s / m).toFixed(2); tot += s / m; n++ }
  out.avg = +(tot / n).toFixed(2); return out })
console.log(JSON.stringify(res)); await b.close(); srv.kill()
