// Shared pieces for the animated card stages (anim-<app>.js): the canvas, colour
// and easing helpers, halftone ripples, sparks, and the typing mascot cameo.
// Each stage calls AK.run(LOOP, draw); draw(g, t) paints the frame at t seconds.
window.AK = (() => {
  const W = 590, H = 400, DPR = 2;
  const MONO = '"Geist Mono", monospace', SANS = '"Geist", sans-serif', SERIF = '"Geist Serif", serif';
  const WHITE = [255, 250, 244], INK = [244, 244, 245], LIME = [182, 226, 31];

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ramp = (t, a, b) => smooth((t - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const easeOutBack = (x) => { x = clamp(x); const c = 1.6; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const dot = (g, x, y, r, c) => { if (r <= 0) return; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };

  function spark(g, x, y, a, size, color) {
    if (a <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, 18 * size);
    gr.addColorStop(0, rgba(WHITE, 0.95 * a)); gr.addColorStop(0.18, rgba(color, 0.55 * a)); gr.addColorStop(1, rgba(color, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 18 * size, 0, Math.PI * 2); g.fill();
    dot(g, x, y, 1.8 * size, rgba(WHITE, a));
  }

  // A ring of halftone dots spreading from (cx, cy); k runs 0 to 1.
  function ripple(g, cx, cy, k, maxR, color, step = 7) {
    if (k <= 0 || k >= 1) return;
    const rad = 8 + smooth(k) * maxR, fade = 1 - k;
    for (let y = Math.round((cy - rad - 10) / step) * step; y <= cy + rad + 10; y += step)
      for (let x = Math.round((cx - rad - 10) / step) * step; x <= cx + rad + 10; x += step) {
        const e = Math.exp(-((Math.hypot(x - cx, y - cy) - rad) ** 2) / 70);
        if (e > 0.05) dot(g, x, y, 0.6 + 1.6 * e * fade, rgba(color, 0.75 * e * fade));
      }
  }

  // The hoodie mascot in the bottom-left corner, typing on a little dotted keyboard.
  const mascot = new Image();
  mascot.src = "src/mascot-halftone.png";
  const MASCOT = { x: 14, y: 324, w: 58 };
  function drawMascot(g, t, { typing = [0.4, 2], key = null, accent = LIME } = {}) {
    if (!mascot.naturalWidth) return;
    const on = t > typing[0] && t < typing[1];
    const bob = on ? Math.abs(Math.sin(t * 22)) * 1.4 : 0;
    const hit = key !== null && t >= key && t < key + 0.25;
    const h = MASCOT.w * mascot.naturalHeight / mascot.naturalWidth;
    g.globalAlpha = 0.95;
    g.drawImage(mascot, MASCOT.x, MASCOT.y - bob + (hit ? 2 : 0), MASCOT.w, h);
    g.globalAlpha = 1;
    const ky = MASCOT.y + h - 6;
    for (let i = 0; i < 9; i++) {
      const tap = on && hash(Math.floor(t * 14) * 13 + i) > 0.8;
      const enter = i === 8 && key !== null && t >= key - 0.05 && t < key + 0.2;
      g.fillStyle = enter ? rgba(accent) : tap ? rgba(LIME, 0.95) : "rgba(255,255,255,0.22)";
      g.fillRect(MASCOT.x - 2 + i * 7, ky, 5, 3.5);
    }
  }

  function run(LOOP, draw, extra = [], size = { w: W, h: H }) {
    const cv = document.getElementById("anim");
    cv.width = size.w * DPR; cv.height = size.h * DPR;
    const g = cv.getContext("2d");
    window.LOOP = LOOP;
    window.render = (t) => {
      t = ((t % LOOP) + LOOP) % LOOP;
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
      g.clearRect(0, 0, size.w, size.h);
      g.textBaseline = "middle"; g.textAlign = "left"; g.globalAlpha = 1;
      draw(g, t);
    };
    window.ready = Promise.all([
      document.fonts.load(`12px ${MONO}`), document.fonts.load(`500 12px ${SANS}`), document.fonts.load(`12px ${SANS}`),
      document.fonts.load(`600 12px ${SANS}`), document.fonts.load(`12px ${SERIF}`),
      new Promise((ok) => { if (mascot.complete) ok(); else { mascot.onload = ok; mascot.onerror = ok; } }),
      ...extra,
    ]).then(() => {
      window.render(parseFloat(new URLSearchParams(location.search).get("t") || "0"));
      document.body.dataset.ready = "1";
    });
  }

  return { mascot, W, H, MONO, SANS, SERIF, WHITE, INK, LIME, clamp, smooth, ramp, lerp, mix, rgba, hex, hash, easeOutBack, rr, dot, spark, ripple, drawMascot, run };
})();
