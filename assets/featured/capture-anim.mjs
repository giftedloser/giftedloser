// Captures an animated card frame by frame with headless Microsoft Edge.
// card.html?app=<app>&anim=1 exposes render(t) and LOOP; each frame is rendered
// at t = i / fps and saved as a 2400x800 PNG with a transparent background.
//
//   node capture-anim.mjs <app> <fps> <out dir> [t1,t2,...]
//
// With a list of times it saves only those frames (t-<time>.png), for checking.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [app = "orbit", fpsArg = "15", outDir = path.join(os.tmpdir(), `featured-frames-${app}`), timesArg] = process.argv.slice(2);
const fps = Number(fpsArg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const edge = [
  path.join(process.env["ProgramFiles(x86)"] ?? "", "Microsoft/Edge/Application/msedge.exe"),
  path.join(process.env.ProgramFiles ?? "", "Microsoft/Edge/Application/msedge.exe"),
].find((p) => fs.existsSync(p));
if (!edge) throw new Error("Microsoft Edge was not found.");

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "featured-anim-"));
const proc = spawn(edge, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=0",  `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });

function connect(url) {
  const ws = new WebSocket(url);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      const { res, rej } = pending.get(d.id);
      pending.delete(d.id);
      d.error ? rej(new Error(`${d.error.message}`)) : res(d.result);
    }
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return new Promise((ok, fail) => { ws.onopen = () => ok({ ws, send }); ws.onerror = fail; });
}

let browser;
try {
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    try { port = fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split("\n")[0].trim(); } catch { await sleep(100); }
  }
  if (!port) throw new Error("Edge did not open its debugging port.");
  const version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  browser = await connect(version.webSocketDebuggerUrl);
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
    if (!page) await sleep(100);
  }
  if (!page) throw new Error("Edge opened no page.");
  const { send } = await connect(page.webSocketDebuggerUrl);
  const evaluate = async (expression, awaitPromise = false) =>
    (await send("Runtime.evaluate", { expression, awaitPromise, returnByValue: true })).result.value;

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 400, deviceScaleFactor: 2, mobile: false });
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  // An .html name is a page of its own (stats.html); anything else is an app card.
  const url = app.endsWith(".html") ? pathToFileURL(path.join(here, app)).href : `${pathToFileURL(path.join(here, "card.html")).href}?app=${app}&anim=1`;
  await send("Page.navigate", { url });
  for (let i = 0; i < 200; i++) {
    if (await evaluate("!!(document.body && document.body.dataset.ready === '1')")) break;
    if (i === 199) throw new Error("The card never finished loading.");
    await sleep(100);
  }
  await evaluate("document.fonts.ready.then(() => 1)", true);

  const loop = await evaluate("window.LOOP");
  const times = timesArg ? timesArg.split(",").map(Number) : Array.from({ length: Math.round(loop * fps) }, (_, i) => i / fps);
  fs.mkdirSync(outDir, { recursive: true });
  for (const [i, t] of times.entries()) {
    await evaluate(`render(${t}); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`, true);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    const name = timesArg ? `t-${t}.png` : `f${String(i).padStart(4, "0")}.png`;
    fs.writeFileSync(path.join(outDir, name), Buffer.from(shot.data, "base64"));
  }
  console.log(`${times.length} frames of ${app} at ${fps} fps -> ${outDir}`);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  try { await browser?.send("Browser.close"); } catch {}
  const exited = new Promise((r) => (proc.exitCode !== null ? r() : proc.once("exit", r)));
  await Promise.race([exited, sleep(5000)]);
  try { proc.kill(); } catch {}
  // Edge's helper processes can hold the profile for a moment after it exits.
  for (let i = 0; i < 20; i++) {
    try { fs.rmSync(profile, { recursive: true, force: true }); break; } catch { await sleep(500); }
  }
  process.exit(process.exitCode ?? 0);
}
