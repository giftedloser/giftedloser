// Draws the five app cards, apps/<name>.webp, from card.html.
//   npm i --no-save playwright-core && python -m pip install pillow
//   node assets/featured/apps/cards.mjs          all five
//   node assets/featured/apps/cards.mjs orbit    just this one
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url))
const { chromium } = (await import(process.env.PLAYWRIGHT ? pathToFileURL(process.env.PLAYWRIGHT).href : 'playwright-core')).default
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage({ viewport: { width: 1200, height: 400 }, deviceScaleFactor: 2 })
for (const app of process.argv[2] ? process.argv.slice(2) : ['orbit', 'moon', 'reach', 'clipse', 'parsec']) {
  await page.goto(`${pathToFileURL(path.join(here, 'card.html')).href}?${app}`)
  await page.evaluate(() => Promise.all([document.fonts.ready, document.querySelector('img').decode()]))
  execFileSync('python', ['-c', 'import sys,io;from PIL import Image;Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1],quality=90,method=6)', path.join(here, `${app}.webp`)], { input: await page.screenshot({ omitBackground: true }) })
}
await browser.close()
