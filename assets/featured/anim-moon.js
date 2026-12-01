// Moon's animated card stage: raw HTML scrolls while a moon's terminator sweeps
// across the document, waxing into the rendered page and waning back to code.
// t = 0 is the still: the terminator part way across, code on the left and the
// rendered page on the right.
(() => {
  const { MONO, SANS, SERIF, INK, clamp, smooth, ramp, mix, rgba, rr, dot, drawMascot, run } = AK;
  const TEAL = [143, 217, 191], DIM = [113, 113, 122], GREY = [161, 161, 170];
  const LOOP = 8;
  const WIN = { x: 40, y: 38, w: 526, h: 282 };
  const BODY = { x: WIN.x, y: WIN.y + 28, w: WIN.w, h: WIN.h - 28 };
  const X0 = BODY.x, X1 = BODY.x + BODY.w, CY = BODY.y + BODY.h / 2, HH = BODY.h / 2;

  const CODE = [
    "<!doctype html>", '<html lang="en">', "<head>", '  <meta charset="utf-8">', "  <title>Field notes</title>",
    '  <link rel="stylesheet" href="notes.css">', "</head>", "<body>", '  <header class="hero">', '    <img src="crescent.png" alt="">',
    "    <h1>Field notes</h1>", '    <p class="lede">Waxing gibbous, 92% lit.</p>', "  </header>", "  <main>", "    <h2>Tonight</h2>",
    '    <ul class="list">', "      <li>Moonrise 6:41 pm</li>", "      <li>Highest at 11:58 pm</li>", "      <li>Sets 5:12 am</li>",
    "    </ul>", "    <button>Save to notes</button>", "  </main>", "</body>", "</html>",
  ];
  const LINE = 16, SCROLL = (CODE.length * LINE) / LOOP;   // one full pass per loop, so it wraps cleanly

  // How far through the cycle the moon is: 0 to 1 waxes (the page grows in from
  // the right), 1 to 2 wanes (code comes back from the right).
  function phase(t) {
    if (t < 1.6) return smooth((t + LOOP - 5.6) / 4.0);
    if (t < 3.0) return 1;
    if (t < 5.2) return 1 + smooth((t - 3.0) / 2.2);
    if (t < 5.6) return 2;
    return smooth((t - 5.6) / 4.0);
  }
  // The terminator bows a little, like the shadow line on a real moon.
  const termX = (X, y) => X - 12 * (1 - ((y - CY) / HH) ** 2);

  function tokens(line) {
    const out = [];
    const re = /(<\/?[a-z0-9!]+)|([a-z-]+=)|("[^"]*")|(>)|([^<>"]+?(?=<|$|[a-z-]+=|"))/gi;
    let m;
    while ((m = re.exec(line))) {
      const c = m[1] ? TEAL : m[2] ? [196, 181, 253] : m[3] ? [233, 196, 140] : m[4] ? TEAL : [212, 212, 216];
      out.push([m[0], c]);
    }
    return out;
  }
  const TOKENS = CODE.map(tokens);

  function drawCode(g, t) {
    g.fillStyle = "rgba(11,13,14,0.97)"; g.fillRect(BODY.x, BODY.y, BODY.w, BODY.h);
    g.save(); g.beginPath(); g.rect(BODY.x, BODY.y, BODY.w, BODY.h); g.clip();
    // One line at a time with a quick ease, so most frames hold still (and the WebP stays small).
    const steps = (t * SCROLL) / LINE, whole = Math.floor(steps), frac = steps - whole;
    const off = ((whole + smooth(frac / 0.3)) * LINE) % (CODE.length * LINE);
    g.font = `11px ${MONO}`;
    for (let rep = 0; rep < 2; rep++)
      for (let i = 0; i < CODE.length; i++) {
        const y = BODY.y + 16 + (rep * CODE.length + i) * LINE - off;
        if (y < BODY.y - LINE || y > BODY.y + BODY.h + LINE) continue;
        g.fillStyle = rgba(DIM, 0.6); g.textAlign = "right"; g.fillText(String(i + 1), BODY.x + 30, y); g.textAlign = "left";
        let x = BODY.x + 42;
        for (const [s, c] of TOKENS[i]) { g.fillStyle = rgba(c); g.fillText(s, x, y); x += g.measureText(s).width; }
      }
    g.restore();
  }

  // The crescent on the rendered page, in Moon's halftone.
  function crescent(g, cx, cy, r) {
    const S = 3.4;
    for (let y = cy - r; y <= cy + r; y += S)
      for (let x = cx - r; x <= cx + r; x += S) {
        const d = Math.hypot(x - cx, y - cy) / r;
        if (d > 1) continue;
        const shadow = Math.hypot(x - (cx - r * 0.55), y - (cy - r * 0.12)) / (r * 0.98);
        const lit = clamp((shadow - 0.92) / 0.2) * clamp((1 - d) / 0.08 + 0.3);
        const v = 0.15 + 0.85 * lit;
        dot(g, x, y, 0.35 + 1.25 * v, rgba(mix([40, 60, 56], TEAL, v), 0.95));
      }
  }

  // Two columns, so the still's terminator falls in the gutter between them.
  function drawPage(g) {
    const x = BODY.x, y = BODY.y, R = x + 236;
    g.fillStyle = "rgb(15,18,18)"; g.fillRect(x, y, BODY.w, BODY.h);
    crescent(g, x + 90, y + 112, 60);
    g.font = `10px ${MONO}`; g.fillStyle = rgba(TEAL, 0.85); g.textAlign = "center"; g.fillText("92% LIT", x + 90, y + 200); g.textAlign = "left";
    g.fillStyle = rgba(INK); g.font = `32px ${SERIF}`; g.fillText("Field notes", R, y + 50);
    g.fillStyle = rgba(GREY); g.font = `13px ${SANS}`; g.fillText("Waxing gibbous, 92% lit.", R + 2, y + 82);
    g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(R, y + 106, BODY.w - 236 - 24, 1);
    g.fillStyle = rgba(INK); g.font = `600 14px ${SANS}`; g.fillText("Tonight", R, y + 134);
    g.font = `13px ${SANS}`;
    ["Moonrise 6:41 pm", "Highest at 11:58 pm", "Sets 5:12 am"].forEach((s, i) => {
      dot(g, R + 5, y + 160 + i * 22, 2.6, rgba(TEAL));
      g.fillStyle = rgba([212, 212, 216]); g.fillText(s, R + 16, y + 160 + i * 22);
    });
    rr(g, R + 160, y + 160, 118, 30, 9);
    g.fillStyle = rgba(TEAL, 0.12); g.fill(); g.strokeStyle = rgba(TEAL, 0.7); g.lineWidth = 1; g.stroke();
    g.fillStyle = rgba(TEAL); g.font = `500 12.5px ${SANS}`; g.textAlign = "center";
    g.fillText("Save to notes", R + 219, y + 175.5); g.textAlign = "left";
  }

  function renderRegion(g, X, waxing) {
    g.beginPath();
    const steps = 24;
    if (waxing) {
      g.moveTo(X1, BODY.y);
      for (let i = 0; i <= steps; i++) { const y = BODY.y + (BODY.h * i) / steps; g.lineTo(termX(X, y), y); }
      g.lineTo(X1, BODY.y + BODY.h);
    } else {
      g.moveTo(X0, BODY.y);
      for (let i = 0; i <= steps; i++) { const y = BODY.y + (BODY.h * i) / steps; g.lineTo(termX(X, y), y); }
      g.lineTo(X0, BODY.y + BODY.h);
    }
    g.closePath();
  }

  run(LOOP, (g, t) => {
    // The window.
    g.save();
    g.shadowColor = rgba(TEAL, 0.18); g.shadowBlur = 40;
    rr(g, WIN.x, WIN.y, WIN.w, WIN.h, 12); g.fillStyle = "rgb(12,14,15)"; g.fill();
    g.restore();
    g.save(); rr(g, WIN.x, WIN.y, WIN.w, WIN.h, 12); g.clip();

    const p = phase(t), waxing = p < 1;
    const X = X1 - (waxing ? p : p - 1) * BODY.w;
    drawCode(g, t);
    g.save(); renderRegion(g, X, waxing); g.clip(); drawPage(g); g.restore();

    // The terminator: a lit edge, with the page developing out of halftone dots behind it.
    const moving = X > X0 + 1 && X < X1 - 1;
    if (moving) {
      const S = 6, dir = waxing ? 1 : -1;
      for (let y = BODY.y + 3; y < BODY.y + BODY.h; y += S) {
        const tx = termX(X, y);
        for (let k = 0; k < 7; k++) {
          const x = tx + dir * (k * 5 + 3), e = 1 - k / 7;
          if (x < X0 || x > X1) continue;
          const jitter = AK.hash(Math.round(y) * 7 + k) * 0.6;
          dot(g, x, y, (0.5 + 2.1 * e * e) * (0.7 + jitter), rgba(TEAL, 0.25 + 0.6 * e));
        }
      }
      g.beginPath();
      for (let i = 0; i <= 24; i++) { const y = BODY.y + (BODY.h * i) / 24; i ? g.lineTo(termX(X, y), y) : g.moveTo(termX(X, y), y); }
      g.save(); g.shadowColor = rgba(TEAL, 0.9); g.shadowBlur = 14; g.strokeStyle = rgba([220, 255, 243], 0.95); g.lineWidth = 1.4; g.stroke(); g.restore();
    }
    g.restore();

    // Title bar.
    rr(g, WIN.x + 0.5, WIN.y + 0.5, WIN.w - 1, WIN.h - 1, 12); g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(WIN.x + 1, WIN.y + 28, WIN.w - 2, 1);
    rr(g, WIN.x + 10, WIN.y + 5, 112, 18, 6); g.fillStyle = "rgba(255,255,255,0.05)"; g.fill();
    dot(g, WIN.x + 21, WIN.y + 14, 3, rgba(TEAL));
    g.font = `10.5px ${MONO}`; g.fillStyle = rgba(INK, 0.85); g.fillText("index.html", WIN.x + 30, WIN.y + 14.5);
    const showing = p === 1 ? "render" : p === 2 ? "code" : "code + render";
    g.fillStyle = rgba(DIM); g.textAlign = "right"; g.fillText(showing, WIN.x + WIN.w - 14, WIN.y + 14.5); g.textAlign = "left";

    drawMascot(g, t, { typing: [5.6, 7.6], accent: TEAL });
  });
})();
