// The activity card: totals, streaks and languages over this year's graph in
// halftone dots. A wave of light runs across the year to today, where the
// mascot hops. t = 0 is the still.
(() => {
  const { mascot, MONO, SANS, SERIF, INK, WHITE, LIME, clamp, smooth, ramp, lerp, mix, rgba, hex, hash, dot, spark, ripple, run } = AK;
  const S = window.STATS;
  const PINK = [255, 79, 154], GREY = [161, 161, 170], DIM = [113, 113, 122], MOSS = [52, 70, 18];
  const LOOP = 8, W = 1200, H = 400;
  const fmt = (n) => n.toLocaleString("en-US");
  const day = (iso, opts = { month: "short", day: "numeric" }) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });

  // The graph: one column per week, Sunday at the top.
  const PITCH = 22, GX = 66, GY = 224;
  const cells = [];
  S.weeks.forEach((week, w) => week.forEach((c, d) => { if (c !== null) cells.push({ w, d, c, x: GX + w * PITCH, y: GY + d * PITCH }); }));
  cells.forEach((cell, i) => { cell.fromEnd = cells.length - 1 - i; cell.streak = cell.fromEnd < S.current.n; });
  const nonzero = cells.map((c) => c.c).filter((c) => c > 0).sort((a, b) => a - b);
  const cap = nonzero[Math.floor(nonzero.length * 0.95)] || 1;
  const level = (c) => (c <= 0 ? 0 : clamp(Math.log1p(c) / Math.log1p(cap)));
  const TODAY = cells[cells.length - 1];
  const WEEKS = S.weeks.length;

  const WAVE = [0.5, 3.4];
  const waveCol = (t) => lerp(-5, WEEKS + 1, smooth((t - WAVE[0]) / (WAVE[1] - WAVE[0])));
  const ARRIVE = WAVE[1] - 0.15;

  function label(g, text, x, y, color, size = 10.5, spacing = "0.14em") {
    g.font = `${size}px ${MONO}`; g.letterSpacing = spacing; g.fillStyle = color; g.fillText(text, x, y); g.letterSpacing = "0px";
  }

  // A little flame built from dots, flickering.
  function flame(g, x, y, t) {
    for (let i = 0; i < 26; i++) {
      const a = hash(i * 3.1), r = hash(i * 7.7);
      const fy = -r * 18, spread = (1 - r) * 6;
      const fx = (a - 0.5) * 2 * spread + Math.sin((t / LOOP) * Math.PI * 2 * 6 + i) * 0.8 * r;
      const k = 1 - r;
      dot(g, x + fx, y + fy, 0.8 + 1.4 * k, rgba(mix([255, 200, 90], PINK, r), 0.55 + 0.4 * k));
    }
  }

  function header(g, t) {
    label(g, `ACTIVITY · @${S.login.toUpperCase()}`, 56, 52, rgba(LIME), 12.5, "0.2em");
    g.font = `58px ${SERIF}`; g.fillStyle = rgba(INK); g.fillText(fmt(S.total), 54, 104);
    g.font = `14.5px ${SANS}`; g.fillStyle = rgba(GREY);
    g.fillText(`contributions since ${day(S.since, { month: "short", year: "numeric" })} · ${fmt(S.year)} this year`, 56, 146);

    const blocks = [
      { v: S.current.n, unit: S.current.n === 1 ? "day" : "days", k: "CURRENT STREAK", d: S.current.n ? `${day(S.current.start)} to ${day(S.current.end)}` : "starts today", c: PINK, fire: true },
      { v: S.longest.n, unit: "days", k: "LONGEST STREAK", d: `${day(S.longest.start)} to ${day(S.longest.end)}`, c: INK },
      { v: S.best.c, unit: "", k: "BEST DAY", d: day(S.best.date), c: INK },
    ];
    blocks.forEach((b, i) => {
      const x = 470 + i * 150;
      if (i) { g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x - 22, 64, 1, 84); }
      g.font = `600 30px ${SANS}`; g.fillStyle = rgba(b.c); g.fillText(String(b.v), x, 90);
      const vw = g.measureText(String(b.v)).width;
      g.font = `500 14px ${SANS}`; g.fillStyle = rgba(GREY); g.fillText(b.unit, x + vw + 6, 94);
      if (b.fire) flame(g, x + vw + 6 + g.measureText(b.unit).width + 14, 100, t);
      label(g, b.k, x, 124, rgba(b.fire ? PINK : DIM), 10);
      g.font = `10.5px ${MONO}`; g.fillStyle = rgba(GREY); g.fillText(b.d, x, 142);
    });

    // Languages: a halftone bar in each language's colour, then the legend.
    const LX = 930, LW = 214;
    label(g, "LANGUAGES", LX, 52, rgba(LIME), 10.5);
    let acc = 0;
    const segs = S.languages.map((l) => { const s = { ...l, from: acc }; acc += l.share; return s; });
    for (let x = 0; x < LW; x += 4.4) {
      const f = (x / LW) * acc, seg = segs.find((s) => f >= s.from && f < s.from + s.share) || segs[segs.length - 1];
      for (let r = 0; r < 3; r++) dot(g, LX + x + 2, 70 + r * 4.4, 1.6, rgba(hex(seg.color || "#888888"), 0.95));
    }
    S.languages.forEach((l, i) => {
      const x = LX + (i % 2) * 112, y = 104 + Math.floor(i / 2) * 20;
      dot(g, x + 4, y, 3.4, rgba(hex(l.color || "#888888")));
      g.font = `12px ${SANS}`; g.fillStyle = rgba(INK, 0.9); g.fillText(l.name, x + 14, y);
      const nw = g.measureText(l.name).width;
      g.font = `10px ${MONO}`; g.fillStyle = rgba(DIM); g.fillText(`${(l.share * 100).toFixed(0)}%`, x + 18 + nw, y + 0.5);
    });
  }

  function graph(g, t) {
    for (const m of S.months) label(g, m.label.toUpperCase(), GX + m.week * PITCH - 4, GY - 22, rgba(DIM), 9.5, "0.1em");
    const crest = waveCol(t);
    const pulse = 0.5 + 0.5 * Math.sin((t / LOOP) * Math.PI * 2 * 4);
    for (const cell of cells) {
      const k = level(cell.c);
      const wave = Math.exp(-(((cell.w - crest) / 2.4) ** 2)) * (t > WAVE[0] && t < WAVE[1] + 0.3 ? 1 : 0);
      let r = cell.c ? 2.3 + 5.6 * k : 1.3;
      let c = cell.c ? mix(MOSS, LIME, 0.25 + 0.75 * k) : [70, 70, 78];
      let a = cell.c ? 0.55 + 0.45 * k : 0.35;
      if (cell.streak) { c = PINK; r *= 1 + 0.12 * pulse; a = 1; }
      r *= 1 + 0.55 * wave; c = mix(c, WHITE, 0.55 * wave); a = Math.min(1, a + 0.4 * wave);
      dot(g, cell.x, cell.y, r, rgba(c, a));
    }
    // Today: a ring, and a pink ripple when the wave arrives.
    g.beginPath(); g.arc(TODAY.x, TODAY.y, 10.5, 0, Math.PI * 2); g.strokeStyle = rgba(PINK, 0.55 + 0.35 * pulse); g.lineWidth = 1.2; g.stroke();
    ripple(g, TODAY.x, TODAY.y, (t - ARRIVE) / 0.9, 70, PINK, 7);
    const flash = ramp(t, ARRIVE - 0.05, ARRIVE + 0.05) * (1 - ramp(t, ARRIVE + 0.1, ARRIVE + 0.8));
    if (flash > 0) spark(g, TODAY.x, TODAY.y, flash, 1.2, PINK);
  }

  // The mascot stands at the end of the year and hops when the wave reaches it.
  function cameo(g, t) {
    if (!mascot.naturalWidth) return;
    const w = 36, h = (w * mascot.naturalHeight) / mascot.naturalWidth;
    const k = (t - ARRIVE) / 0.45, hop = k > 0 && k < 1 ? Math.sin(Math.PI * k) * 16 : 0;
    const x = TODAY.x - w / 2 + 2, y = GY - 22 - h - hop;
    g.drawImage(mascot, x, y, w, h);
    const ck = (t - ARRIVE - 0.1) / 1.1;
    if (ck > 0 && ck < 1) for (let i = 0; i < 14; i++) {
      const a = hash(i * 5.3) * Math.PI - Math.PI, sp = 22 + hash(i * 9.1) * 30;
      const px = x + w / 2 + Math.cos(a) * sp * ck, py = y + 10 + Math.sin(a) * sp * ck + 30 * ck * ck;
      dot(g, px, py, 1.8 * (1 - ck), rgba(i % 2 ? PINK : LIME, 1 - ck));
    }
  }

  run(LOOP, (g, t) => { header(g, t); graph(g, t); cameo(g, t); }, [], { w: W, h: H });
})();
