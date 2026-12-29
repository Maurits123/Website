// Headless Chrome render check for the local dev server.
// Usage: node scripts/check-render.mjs [url] [label] [--mobile] [--software] [--click="BUTTON TEXT"] [--frames=300,1200,2500]
// Writes <label>.png (full view) and <label>-scope.png (zoom on the first canvas) to %TEMP%\website-render.
// --frames also writes <label>-t<ms>.jpg at those times after navigation, for reviewing the load-in animation.
import { spawn } from 'node:child_process'
import { writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const flags = process.argv.slice(2).filter((a) => a.startsWith('--'))
const url = positional[0] ?? 'http://localhost:3000'
const label = positional[1] ?? 'render'
const mobile = flags.includes('--mobile')
const software = flags.includes('--software')
const clickText = flags.find((f) => f.startsWith('--click='))?.slice('--click='.length)
const frameTimes = (flags.find((f) => f.startsWith('--frames='))?.slice('--frames='.length) ?? '')
  .split(',').map(Number).filter((n) => n > 0).sort((a, b) => a - b)

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const outDir = join(tmpdir(), 'website-render')
const port = 9333
mkdirSync(join(outDir, 'profile'), { recursive: true })

const gpuArgs = software
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
const proc = spawn(chrome, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${join(outDir, 'profile')}`,
  '--window-size=1600,1000', '--no-first-run', ...gpuArgs, 'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let pageTarget
for (let i = 0; i < 60 && !pageTarget; i++) {
  try {
    const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
    pageTarget = targets.find((t) => t.type === 'page')
  } catch { /* Chrome is still starting. */ }
  if (!pageTarget) await sleep(250)
}
if (!pageTarget) { console.error('Chrome did not start; is another check still running?'); proc.kill(); process.exit(1) }

const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
await new Promise((r) => ws.addEventListener('open', r))
let id = 0
const pending = new Map()
const logs = []
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return }
  if (msg.method === 'Runtime.consoleAPICalled') {
    logs.push(`[console.${msg.params.type}] ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`)
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails
    logs.push(`[exception] ${d.exception?.description ?? d.text}`)
  } else if (msg.method === 'Log.entryAdded') {
    logs.push(`[log.${msg.params.entry.level}] ${msg.params.entry.text}`)
  }
})
const send = (method, params = {}) =>
  new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { returnByValue: true, expression })).result.result.value

await send('Runtime.enable')
await send('Log.enable')
await send('Page.enable')
if (mobile) await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
const navStart = Date.now()
await send('Page.navigate', { url })
for (const t of frameTimes) {
  await sleep(Math.max(0, navStart + t - Date.now()))
  let frame = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
  for (let i = 0; i < 10 && !frame.result?.data; i++) {
    await sleep(100)
    frame = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 })
  }
  writeFileSync(join(outDir, `${label}-t${t}.jpg`), Buffer.from(frame.result.data, 'base64'))
}
await sleep(Math.max(0, navStart + 15000 - Date.now()))

if (clickText) {
  const clicked = await evaluate(`(() => {
    const b = [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === ${JSON.stringify(clickText)});
    if (b) b.click();
    return !!b;
  })()`)
  console.log(`click "${clickText}":`, clicked ? 'ok' : 'NOT FOUND')
  await sleep(2500)
}

const canvas = await evaluate(`(() => {
  const c = document.querySelector('canvas');
  if (!c) return null;
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const r = c.getBoundingClientRect();
  return { rect: [r.left, r.top, r.width, r.height], size: [c.width, c.height], contextLost: gl ? gl.isContextLost() : null,
    renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null };
})()`)

writeFileSync(join(outDir, `${label}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'))
if (canvas) {
  const [x, y, w, h] = canvas.rect
  const zoom = await send('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale: 2 } })
  writeFileSync(join(outDir, `${label}-scope.png`), Buffer.from(zoom.result.data, 'base64'))
}

console.log('canvas:', JSON.stringify(canvas))
console.log('screenshots:', outDir)
const shown = logs.filter((l) => !/React DevTools/.test(l))
console.log(`--- ${shown.length} console entries ---`)
for (const l of shown) console.log(l.slice(0, 1500))
ws.close()
proc.kill()
process.exit(0)
