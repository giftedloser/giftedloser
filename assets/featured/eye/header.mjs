// Draws the header, header-eye.webp: an eye with the logo in its pupil that looks around and blinks.
// It renders eye.html in Chrome and keeps one picture per pose, so the still moments cost nothing.
//
//   npm i --no-save playwright-core && python -m pip install pillow
//   node assets/featured/eye/header.mjs            header-eye.webp
//   node assets/featured/eye/header.mjs 0 2.5 4    just these moments, as PNGs in eye/work
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url)), work = path.join(here, 'work'); fs.mkdirSync(work, { recursive: true })
const { chromium } = (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : 'playwright-core')).default
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] })
const page = await browser.newPage(); await page.goto(pathToFileURL(path.join(here, 'eye.html')).href)
await page.evaluate(([a, b]) => load(a, b), ['eye.frag', 'logo.svg'].map((f) => fs.readFileSync(path.join(here, f), 'utf8')))
const save = async (t, name) => fs.writeFileSync(path.join(work, name), Buffer.from((await page.evaluate((t) => (frame(t), out.toDataURL('image/png')), t)).split(',')[1], 'base64'))
const some = process.argv.slice(2).map(Number)
if (some.length) for (const t of some) await save(t, `at-${t}.png`)
else {
  const FPS = 25, loop = await page.evaluate(() => LOOP), list = []
  let last = ''
  for (let i = 0; i < loop * FPS; i++) {
    const t = i / FPS, pose = await page.evaluate((t) => JSON.stringify(Object.values(window.pose(t)).map((v) => +v.toFixed(4))), t)
    if (pose === last) { list.at(-1).ms += 1000 / FPS; continue }
    last = pose; const name = `f-${String(i).padStart(3, '0')}.png`; await save(t, name); list.push({ name, ms: 1000 / FPS })
  }
  fs.writeFileSync(path.join(work, 'frames.json'), JSON.stringify(list))
  console.log(execFileSync('python', [path.join(here, 'pack.py')], { encoding: 'utf8' }).trim())
}
await browser.close()
