// Orbit's animated card stage: a keystroke in Orbit broadcasts along the
// planet's orbit to a stack of six switches, and each one answers "ok".
// render(t) draws the frame at t seconds; t = 0 and t = LOOP are the same frame,
// and that frame is the finished still.
(() => {
  const W = 590, H = 400, LOOP = 7, DPR = 2;
  const cv = document.getElementById("anim");
  cv.width = W * DPR; cv.height = H * DPR;
  const g = cv.getContext("2d");

  const ORANGE = [242, 107, 42], CREAM = [255, 236, 214], WHITE = [255, 250, 244], GREEN = [74, 222, 128], IDLE = [63, 63, 70];
  const MONO = '"Geist Mono", monospace';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const ramp = (t, a, b) => smooth((t - a) / (b - a));
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

  // Scene layout, in the stage's own pixels (the stage starts 610px into the card).
  const TERM = { x: 26, y: 50, w: 250, h: 92 };
  const CURSOR = { x: 0, y: TERM.y + 58 };              // x is set once the font has measured the prompt
  const PLANET = { x: 318, y: 262, r: 94 };
  const RING = { rx: 252, ry: 60, rot: -15 * Math.PI / 180 };
  const UNIT = { x: 450, w: 128, h: 36, gap: 8, top: 62 };
  const BUS_X = 430;
  const units = Array.from({ length: 6 }, (_, i) => ({ i, y: UNIT.top + i * (UNIT.h + UNIT.gap) }));
  units.forEach((u) => (u.cy = u.y + UNIT.h / 2));

  // Timeline (seconds).
  const T_IDLE = [1.1, 1.5];       // the last answers fade before the next command
  const T_KEY = 2.0;               // Enter
  const T_DROP = [2.05, 2.4];      // the pulse drops from the prompt onto the ring
  const T_RING = [2.4, 3.25];      // it rides the front of the ring to the bus
  const BUS_SPEED = 1500;          // px/s up and down the bus, so all six hear it at once

  const ringPt = (th) => {
    const c = Math.cos(th), s = Math.sin(th), cr = Math.cos(RING.rot), sr = Math.sin(RING.rot);
    return { x: PLANET.x + RING.rx * c * cr - RING.ry * s * sr, y: PLANET.y + RING.rx * c * sr + RING.ry * s * cr };
  };
  // The whole ring as evenly spaced dots, each knowing whether it is behind the planet.
  const ring = [];
  { let prev = ringPt(0), acc = 0, next = 0;
    for (let k = 0; k <= 4000; k++) {
      const th = (k / 4000) * Math.PI * 2, p = ringPt(th);
      acc += Math.hypot(p.x - prev.x, p.y - prev.y); prev = p;
      if (acc >= next) { ring.push({ th, x: p.x, y: p.y, back: Math.sin(th) < 0 }); next += 3.6; }
    } }
  // The pulse path: down from the prompt to the ring's left end, then along the front to the bus.
  const START = ringPt(Math.PI);
  let crossTh = Math.PI / 2;
  for (let th = Math.PI / 2; th > 0; th -= 0.001) { if (ringPt(th).x >= BUS_X) { crossTh = th; break; } }
  const CROSS = ringPt(crossTh);
  const front = ring.filter((d) => !d.back && d.th <= Math.PI && d.th >= crossTh).sort((a, b) => b.th - a.th);
  front.forEach((d, i) => (d.s = i * 3.6));
  const RING_LEN = front.length * 3.6;
  const drop = (k) => { // a cubic from under the prompt to the ring's left end
    const p0 = { x: 112, y: TERM.y + TERM.h }, p1 = { x: 112, y: 230 }, p2 = { x: START.x - 4, y: START.y - 70 }, p3 = START;
    const u = 1 - k;
    return { x: u * u * u * p0.x + 3 * u * u * k * p1.x + 3 * u * k * k * p2.x + k * k * k * p3.x,
             y: u * u * u * p0.y + 3 * u * u * k * p1.y + 3 * u * k * k * p2.y + k * k * k * p3.y };
  };
  const dropDots = Array.from({ length: 34 }, (_, i) => ({ k: i / 33, ...drop(i / 33) }));

  // Orbit's planet: ordered-dither squares, lit from the upper left, like its icon.
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const planetCells = [];
  { const L = [-0.62, -0.5, 0.6], n = Math.hypot(...L), l = L.map((v) => v / n), C = 3.2;
    for (let y = PLANET.y - PLANET.r; y <= PLANET.y + PLANET.r; y += C)
      for (let x = PLANET.x - PLANET.r; x <= PLANET.x + PLANET.r; x += C) {
        const dx = (x - PLANET.x) / PLANET.r, dy = (y - PLANET.y) / PLANET.r, d2 = dx * dx + dy * dy;
        if (d2 > 1) continue;
        const nz = Math.sqrt(1 - d2), lit = clamp(dx * l[0] + dy * l[1] + nz * l[2]);
        const v = Math.pow(lit, 1.35) * 0.98 + (1 - nz) * 0.06;
        const gx = Math.round((x - PLANET.x) / C) & 3, gy = Math.round((y - PLANET.y) / C) & 3;
        if (v > (BAYER[gy * 4 + gx] + 0.5) / 16) planetCells.push({ x, y, v });
      } }

  const mascot = new Image();
  mascot.src = "src/mascot-halftone.png";
  const MASCOT = { x: 14, y: 324, w: 58 };

  window.ready = Promise.all([
    document.fonts.load(`500 12px ${MONO}`), document.fonts.load(`12px ${MONO}`),
    new Promise((ok) => { if (mascot.complete) ok(); else { mascot.onload = ok; mascot.onerror = ok; } }),
  ]).then(() => {
    g.font = `12px ${MONO}`;
    CURSOR.x = TERM.x + 16 + g.measureText("orbit ❯ show version").width + 3;
  });

  function roundRect(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  function drawRing(t, back, pulseS, wakeK) {
    for (const d of ring) {
      if (d.back !== back) continue;
      let k = 0;
      if (!back && d.s !== undefined && pulseS !== null) {
        const ahead = d.s - pulseS;
        k = ahead > 0 ? Math.exp(-(ahead * ahead) / 60) : Math.exp(ahead / 70) * wakeK;
      }
      const base = back ? 0.26 : 0.58;
      const r = 0.75 + 2.3 * k;
      const c = k > 0.6 ? mix(ORANGE, WHITE, (k - 0.6) / 0.4) : mix(CREAM, ORANGE, k / 0.6);
      g.fillStyle = rgba(c, base + (1 - base) * k);
      g.beginPath(); g.arc(d.x, d.y, r, 0, Math.PI * 2); g.fill();
    }
  }

  function spark(x, y, a, size = 1) {
    if (a <= 0) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, 18 * size);
    gr.addColorStop(0, rgba(WHITE, 0.95 * a)); gr.addColorStop(0.18, rgba(ORANGE, 0.55 * a)); gr.addColorStop(1, rgba(ORANGE, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 18 * size, 0, Math.PI * 2); g.fill();
    g.fillStyle = rgba(WHITE, a); g.beginPath(); g.arc(x, y, 1.8 * size, 0, Math.PI * 2); g.fill();
  }

  // A halftone ring spreading from the cursor on Enter.
  function keyRipple(t) {
    const k = (t - T_KEY) / 0.9;
    if (k <= 0 || k >= 1) return;
    const rad = 14 + smooth(k) * 150, fade = 1 - k, S = 7;
    for (let y = CURSOR.y - rad - 10; y <= CURSOR.y + rad + 10; y += S)
      for (let x = CURSOR.x - rad - 10; x <= CURSOR.x + rad + 10; x += S) {
        const gx = Math.round(x / S) * S, gy = Math.round(y / S) * S;
        const d = Math.hypot(gx - CURSOR.x, gy - CURSOR.y), e = Math.exp(-((d - rad) ** 2) / 70);
        if (e < 0.05) continue;
        g.fillStyle = rgba(ORANGE, 0.75 * e * fade);
        g.beginPath(); g.arc(gx, gy, 0.6 + 1.6 * e * fade, 0, Math.PI * 2); g.fill();
      }
  }

  function drawTerminal(t) {
    const { x, y, w, h } = TERM;
    g.save();
    g.shadowColor = rgba(ORANGE, 0.22); g.shadowBlur = 30;
    roundRect(x, y, w, h, 10); g.fillStyle = "rgba(14,14,17,0.94)"; g.fill();
    g.restore();
    roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 10); g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; g.stroke();
    [0, 1, 2].forEach((i) => { g.fillStyle = "#3f3f46"; g.beginPath(); g.arc(x + 14 + i * 10, y + 14, 2.6, 0, Math.PI * 2); g.fill(); });
    g.font = `10px ${MONO}`; g.fillStyle = "#71717a"; g.textBaseline = "middle";
    g.fillText("broadcast · 6 panes", x + 50, y + 14.5);
    g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(x + 1, y + 28, w - 2, 1);

    const flash = Math.exp(-Math.max(0, t - T_KEY) * 5) * (t >= T_KEY ? 1 : 0);
    g.font = `12px ${MONO}`;
    let cx = x + 16;
    const seg = (s, c) => { g.fillStyle = c; g.fillText(s, cx, CURSOR.y); cx += g.measureText(s).width; };
    seg("orbit ", "#a1a1aa"); seg("❯ ", rgba(ORANGE)); seg("show version", rgba(mix([244, 244, 245], ORANGE, flash * 0.5)));
    // The cursor blinks once a second, and holds solid around the keystroke.
    const held = t >= T_KEY - 0.25 && t <= T_KEY + 0.35;
    if (held || (t % 1) < 0.6) { g.fillStyle = rgba(ORANGE); g.fillRect(CURSOR.x, CURSOR.y - 7, 7, 14); }
    g.font = `10.5px ${MONO}`; g.fillStyle = "#52525b";
    g.fillText("# every pane gets every key", x + 16, y + 80);

    // The Enter keycap: pressed, then gone.
    const kc = ramp(t, T_KEY - 0.12, T_KEY - 0.02) * (1 - ramp(t, T_KEY + 0.45, T_KEY + 0.8));
    if (kc > 0) {
      const press = t >= T_KEY && t < T_KEY + 0.12 ? 2 : 0;
      const kx = x + w - 44, ky = y + h + 10 + press;
      g.globalAlpha = kc;
      roundRect(kx, ky, 34, 24, 6); g.fillStyle = "#18181b"; g.fill();
      g.strokeStyle = rgba(ORANGE, 0.7); g.stroke();
      g.fillStyle = rgba(ORANGE); g.font = `13px ${MONO}`; g.textAlign = "center"; g.fillText("↵", kx + 17, ky + 12.5); g.textAlign = "left";
      g.globalAlpha = 1;
    }
  }

  function unitState(t, u, hit) {
    // 0 = idle, 1 = answered. The previous round's answers hold until T_IDLE.
    if (t < T_IDLE[1]) return { on: 1 - ramp(t, T_IDLE[0], T_IDLE[1]), ok: 1 - ramp(t, T_IDLE[0], T_IDLE[1]), blink: 0 };
    if (hit === null || t < hit) return { on: 0, ok: 0, blink: 0 };
    const d = t - hit;
    const on = d < 0.1 ? 1 : d < 0.2 ? 0.15 : 1;      // blink, then hold
    return { on, ok: ramp(d, 0.22, 0.42), blink: Math.exp(-d * 4) };
  }

  function drawStack(t, busFront) {
    g.font = `9.5px ${MONO}`; g.fillStyle = rgba(ORANGE, 0.9); g.textBaseline = "middle";
    g.fillText("SW STACK · 6", UNIT.x, UNIT.top - 16);
    for (const u of units) {
      const hit = busFront === null ? null : T_RING[1] + Math.abs(u.cy - CROSS.y) / BUS_SPEED;
      const st = unitState(t, u, busFront === null ? null : hit);
      roundRect(UNIT.x, u.y, UNIT.w, UNIT.h, 7);
      g.fillStyle = "rgba(16,16,19,0.95)"; g.fill();
      g.strokeStyle = st.blink > 0.05 ? rgba(GREEN, 0.25 + 0.5 * st.blink) : "rgba(255,255,255,0.11)"; g.stroke();
      g.fillStyle = "#a1a1aa"; g.font = `10px ${MONO}`;
      g.fillText(`sw-0${u.i + 1}`, UNIT.x + 10, u.cy + 0.5);
      // Ports as a small halftone strip.
      for (let p = 0; p < 5; p++) for (let q = 0; q < 2; q++) {
        g.fillStyle = (p + q + u.i) % 3 === 0 ? rgba(ORANGE, 0.55) : "rgba(255,255,255,0.16)";
        g.fillRect(UNIT.x + 54 + p * 6, u.cy - 5 + q * 6, 3.4, 3.4);
      }
      // The status dot and its "ok".
      const lx = UNIT.x + UNIT.w - 30, c = mix(IDLE, GREEN, st.on);
      if (st.on > 0.05) {
        const gr = g.createRadialGradient(lx, u.cy, 0, lx, u.cy, 10);
        gr.addColorStop(0, rgba(GREEN, 0.5 * st.on)); gr.addColorStop(1, rgba(GREEN, 0));
        g.fillStyle = gr; g.beginPath(); g.arc(lx, u.cy, 10, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = rgba(c); g.beginPath(); g.arc(lx, u.cy, 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = rgba(GREEN, st.ok); g.font = `10px ${MONO}`; g.fillText("ok", lx + 8, u.cy + 0.5);
    }
  }

  function drawBus(t, busFront) {
    const top = units[0].cy, bot = units[5].cy;
    for (let y = top; y <= bot + 0.1; y += 5) {
      const lit = busFront !== null && Math.abs(y - CROSS.y) <= busFront;
      const fade = busFront === null ? 0 : 1 - ramp(t, 3.9, 5.2);
      const k = lit ? fade : 0;
      g.fillStyle = rgba(mix(CREAM, ORANGE, k), 0.28 + 0.6 * k);
      g.beginPath(); g.arc(BUS_X, y, 0.8 + 1.2 * k, 0, Math.PI * 2); g.fill();
    }
    for (const u of units) {
      const lit = busFront !== null && Math.abs(u.cy - CROSS.y) <= busFront;
      const k = lit ? 1 - ramp(t, 3.9, 5.2) : 0;
      for (let x = BUS_X + 5; x < UNIT.x; x += 5) {
        g.fillStyle = rgba(mix(CREAM, ORANGE, k), 0.28 + 0.6 * k);
        g.beginPath(); g.arc(x, u.cy, 0.8 + 1.2 * k, 0, Math.PI * 2); g.fill();
      }
    }
  }

  function drawMascot(t) {
    if (!mascot.naturalWidth) return;
    const typing = t > 0.35 && t < T_KEY + 0.15;
    const bob = typing ? Math.abs(Math.sin(t * 22)) * 1.4 : 0;
    const big = t >= T_KEY && t < T_KEY + 0.25 ? 2 : 0;
    const h = MASCOT.w * mascot.naturalHeight / mascot.naturalWidth;
    g.globalAlpha = 0.95;
    g.drawImage(mascot, MASCOT.x, MASCOT.y - bob + big, MASCOT.w, h);
    g.globalAlpha = 1;
    // A little dotted keyboard in front of it.
    const ky = MASCOT.y + h - 6;
    for (let i = 0; i < 9; i++) {
      const hit = typing && hash(Math.floor(t * 14) * 13 + i) > 0.8;
      const enter = i === 8 && t >= T_KEY - 0.05 && t < T_KEY + 0.2;
      g.fillStyle = enter ? rgba(ORANGE) : hit ? rgba([182, 226, 31], 0.95) : "rgba(255,255,255,0.22)";
      g.fillRect(MASCOT.x - 2 + i * 7, ky, 5, 3.5);
    }
  }

  window.LOOP = LOOP;
  window.render = (t) => {
    t = ((t % LOOP) + LOOP) % LOOP;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.clearRect(0, 0, W, H);

    // Where the pulse is: on the drop, on the ring, then out along the bus.
    let dropK = null, pulseS = null, busFront = null;
    if (t >= T_DROP[0] && t < T_DROP[1]) dropK = smooth((t - T_DROP[0]) / (T_DROP[1] - T_DROP[0]));
    if (t >= T_RING[0]) pulseS = t < T_RING[1] ? ((t - T_RING[0]) / (T_RING[1] - T_RING[0])) * RING_LEN : RING_LEN + (t - T_RING[1]) * 900;
    if (t >= T_RING[1]) busFront = (t - T_RING[1]) * BUS_SPEED;
    const wakeK = 1 - ramp(t, 3.6, 5.0);
    const restSpark = 1 - ramp(t, T_DROP[0], T_DROP[0] + 0.25) + ramp(t, 4.6, 5.6);

    drawRing(t, true, null, 0);
    for (const c of planetCells) {
      g.fillStyle = rgba(mix([120, 44, 14], ORANGE, clamp(c.v * 1.1)), 0.92);
      g.fillRect(c.x - 1.2, c.y - 1.2, 2.4, 2.4);
    }
    drawRing(t, false, pulseS, wakeK);
    const rest = ringPt(2.2);
    spark(rest.x, rest.y, clamp(restSpark), 0.9);

    // The drop line: always faintly there, lit as the pulse falls.
    for (const d of dropDots) {
      let k = 0;
      if (dropK !== null) k = d.k <= dropK ? Math.exp(-(dropK - d.k) * 6) : Math.exp(-((d.k - dropK) ** 2) * 900);
      else if (t >= T_DROP[1]) k = Math.exp(-(t - T_DROP[1]) * 3) * 0.6;
      g.fillStyle = rgba(mix(CREAM, ORANGE, k), 0.25 + 0.7 * k);
      g.beginPath(); g.arc(d.x, d.y, 0.75 + 1.8 * k, 0, Math.PI * 2); g.fill();
    }
    if (dropK !== null) { const p = drop(dropK); spark(p.x, p.y, 1, 0.8); }
    if (pulseS !== null && pulseS <= RING_LEN) {
      const d = front[Math.min(front.length - 1, Math.floor(pulseS / 3.6))];
      spark(d.x, d.y, 1, 1.1);
    }

    keyRipple(t);
    drawBus(t, busFront);
    drawStack(t, busFront);
    drawTerminal(t);
    drawMascot(t);
  };

  window.ready.then(() => {
    const t = parseFloat(new URLSearchParams(location.search).get("t") || "0");
    window.render(t);
    document.body.dataset.ready = "1";
  });
})();
