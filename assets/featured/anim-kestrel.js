// Kestrel's animated card stage: a halftone kestrel hovers over the hub while
// content streams up into it, then dives along the row of TVs and lights each
// one with its menu. t = 0 is the still: the screens lit, the bird hovering.
(() => {
  const { MONO, SANS, INK, WHITE, clamp, smooth, ramp, lerp, mix, rgba, hash, rr, dot, spark, ripple, drawMascot, run } = AK;
  const RED = [236, 48, 19], CREAM = [255, 214, 170], DIM = [113, 113, 122];
  const LOOP = 8;
  const HUB = { x: 128, y: 196, w: 84, h: 50 };
  const HOVER = { x: 172, y: 104 };
  const TVS = [
    { title: "BREAKFAST", rows: [["Eggs & toast", "6"], ["Pancakes", "8"], ["Coffee", "3"]], place: "lobby" },
    { title: "HAPPY HOUR", rows: [["House IPA", "5"], ["Margarita", "7"], ["Wings", "9"]], place: "bar" },
    { title: "SPECIALS", rows: [["Street tacos", "3"], ["Green chili", "6"], ["Apple pie", "4"]], place: "patio" },
  ];
  TVS.forEach((tv, i) => Object.assign(tv, { x: 300 + i * 94, y: 222, w: 84, h: 54 }));

  // The flight: hover, dive to the first screen, sweep along the row, climb back.
  const bez = (p0, p1, p2, p3, k) => {
    const u = 1 - k;
    return { x: u ** 3 * p0.x + 3 * u * u * k * p1.x + 3 * u * k * k * p2.x + k ** 3 * p3.x,
             y: u ** 3 * p0.y + 3 * u * u * k * p1.y + 3 * u * k * k * p2.y + k ** 3 * p3.y };
  };
  const SWEEP_Y = 198;
  const LEGS = [
    { t: [3.0, 3.7], pts: [HOVER, { x: 210, y: 112 }, { x: 260, y: SWEEP_Y }, { x: 312, y: SWEEP_Y }], ease: (k) => k * k },
    { t: [3.7, 4.5], pts: [{ x: 312, y: SWEEP_Y }, { x: 400, y: SWEEP_Y }, { x: 480, y: SWEEP_Y }, { x: 566, y: SWEEP_Y - 6 }], ease: (k) => k },
    { t: [4.5, 6.0], pts: [{ x: 566, y: SWEEP_Y - 6 }, { x: 640, y: 40 }, { x: 260, y: 30 }, HOVER], ease: smooth },
  ];
  function flight(t) {
    for (const leg of LEGS) {
      if (t >= leg.t[0] && t < leg.t[1]) {
        const k = leg.ease((t - leg.t[0]) / (leg.t[1] - leg.t[0]));
        const p = bez(...leg.pts, k), q = bez(...leg.pts, Math.min(1, k + 0.02));
        return { ...p, vx: q.x - p.x, vy: q.y - p.y, dive: leg === LEGS[0] ? k : leg === LEGS[1] ? 1 : 1 - ramp(t, 4.5, 5.0) };
      }
    }
    return { x: HOVER.x, y: HOVER.y + Math.sin((t / LOOP) * Math.PI * 2 * 4) * 2.5, vx: 1, vy: 0, dive: 0 };
  }
  const litAt = (i) => 3.7 + ((TVS[i].x + TVS[i].w / 2 - 312) / (566 - 312)) * 0.8;
  function lit(i, t) {
    if (t < 1.3) return 1 - ramp(t, 0.8, 1.3);
    return ramp(t, litAt(i), litAt(i) + 0.35);
  }

  // The bird, drawn as a silhouette off screen and then laid down as halftone dots.
  const off = document.createElement("canvas");
  off.width = 220; off.height = 160;
  const o = off.getContext("2d");
  function silhouette(flap, fold) {
    o.setTransform(2, 0, 0, 2, 110, 80);
    o.clearRect(-55, -40, 110, 80);
    o.fillStyle = "#000";
    const wing = (dx, dy, scale) => {
      const S = { x: 2 + dx, y: -3 + dy };
      const tipFlap = { x: S.x - 6, y: S.y - 30 * flap * scale }, tipFold = { x: S.x - 26, y: S.y - 4 };
      const tip = { x: lerp(tipFlap.x, tipFold.x, fold), y: lerp(tipFlap.y, tipFold.y, fold) };
      o.beginPath(); o.moveTo(S.x + 8, S.y); o.lineTo(tip.x, tip.y);
      o.lineTo(lerp(S.x - 14, S.x - 20, fold), lerp(S.y - 18 * flap * scale, S.y - 2, fold)); o.lineTo(S.x - 8, S.y + 1); o.closePath(); o.fill();
    };
    o.globalAlpha = 0.55; wing(-3, -1, 0.85); o.globalAlpha = 1;
    o.beginPath(); o.ellipse(0, 0, 15, 6.5, 0, 0, Math.PI * 2); o.fill();
    o.beginPath(); o.arc(15, -3, 6, 0, Math.PI * 2); o.fill();
    o.beginPath(); o.moveTo(20, -4); o.lineTo(25, -1.5); o.lineTo(20, 0); o.fill();
    o.beginPath(); o.moveTo(-12, -2); o.lineTo(-31, -6 + fold * 3); o.lineTo(-31, 5 - fold * 3); o.lineTo(-12, 3); o.closePath(); o.fill();
    wing(0, 0, 1);
    return o.getImageData(0, 0, 220, 160).data;
  }
  function drawBird(g, t, f) {
    const flapRate = f.dive > 0.5 ? 0 : 1;
    const flap = (0.25 + 0.75 * Math.cos((t / LOOP) * Math.PI * 2 * 36)) * flapRate;   // wings up at t = 0
    const data = silhouette(flap, clamp(f.dive));
    const dir = f.vx < 0 ? -1 : 1;
    const ang = f.dive > 0.05 ? Math.atan2(f.vy, Math.abs(f.vx)) * clamp(f.dive * 1.4) : -0.42;
    const SC = 1.55, ca = Math.cos(ang) * SC, sa = Math.sin(ang) * SC, S = 1.75;
    for (let y = -38; y <= 38; y += S)
      for (let x = -54; x <= 54; x += S) {
        const a = data[((Math.round(y * 2 + 80)) * 220 + Math.round(x * 2 + 110)) * 4 + 3] / 255;
        if (a < 0.1) continue;
        const shade = clamp((y + 8) / 16);
        const gx = f.x + dir * (x * ca - y * sa), gy = f.y + x * sa + y * ca;
        dot(g, gx, gy, 0.55 + 0.85 * a, rgba(mix(RED, CREAM, shade * 0.7), 0.95));
      }
  }

  function drawHub(g, t) {
    const up = ramp(t, 1.0, 1.4) * (1 - ramp(t, 2.8, 3.2));
    g.save(); g.shadowColor = rgba(RED, 0.25 + 0.35 * up); g.shadowBlur = 26 + 20 * up;
    rr(g, HUB.x, HUB.y, HUB.w, HUB.h, 9); g.fillStyle = "rgba(16,14,14,0.96)"; g.fill(); g.restore();
    rr(g, HUB.x + 0.5, HUB.y + 0.5, HUB.w - 1, HUB.h - 1, 9); g.strokeStyle = rgba(RED, 0.35 + 0.4 * up); g.lineWidth = 1; g.stroke();
    g.font = `600 12px ${SANS}`; g.fillStyle = rgba(INK); g.fillText("hub", HUB.x + 12, HUB.y + 18);
    g.font = `9px ${MONO}`; g.fillStyle = rgba(DIM); g.fillText(up > 0.05 ? "receiving" : "3 screens", HUB.x + 12, HUB.y + 34);
    const pulse = up > 0 ? 0.5 + 0.5 * Math.sin(t * 18) : 1;
    dot(g, HUB.x + HUB.w - 14, HUB.y + 17, 3, rgba(up > 0 ? RED : [74, 222, 128], 0.6 + 0.4 * pulse));
  }

  // Content streaming up into the hub: three columns, one full lap per loop.
  function drawStream(g, t) {
    const boost = ramp(t, 1.0, 1.4) * (1 - ramp(t, 2.8, 3.2));
    const top = HUB.y + HUB.h + 4, bottom = 404, span = 160, speed = (span * 3) / LOOP;
    [-18, 0, 18].forEach((dx, c) => {
      for (let k = 0; k < 8; k++) {
        const y = bottom - ((t * speed + k * (span / 8) + c * 7) % span) * ((bottom - top) / span);
        const edge = clamp((bottom - y) / 30) * clamp((y - top) / 16);
        dot(g, HUB.x + HUB.w / 2 + dx, y, 1 + 1.3 * boost, rgba(mix(CREAM, RED, 0.5), (0.25 + 0.65 * boost) * edge));
      }
    });
  }

  function drawLinks(g, t) {
    TVS.forEach((tv, i) => {
      const end = { x: tv.x + tv.w / 2, y: tv.y - 4 }, start = { x: HUB.x + HUB.w, y: HUB.y + 14 };
      const ctrl = { x: (start.x + end.x) / 2, y: 140 };
      const flash = ramp(t, litAt(i) - 0.15, litAt(i)) * (1 - ramp(t, litAt(i) + 0.3, litAt(i) + 1.2));
      for (let k = 0; k <= 1.001; k += 0.04) {
        const u = 1 - k, x = u * u * start.x + 2 * u * k * ctrl.x + k * k * end.x, y = u * u * start.y + 2 * u * k * ctrl.y + k * k * end.y;
        dot(g, x, y, 0.7 + 1.2 * flash, rgba(mix([255, 236, 214], RED, flash), 0.2 + 0.6 * flash));
      }
    });
  }

  function drawTV(g, tv, L, t, i) {
    const { x, y, w, h } = tv;
    g.fillStyle = "#18181b"; g.fillRect(x + w / 2 - 3, y + h, 6, 8); rr(g, x + w / 2 - 16, y + h + 8, 32, 3, 1.5); g.fill();
    g.save(); if (L > 0.5) { g.shadowColor = rgba(RED, 0.35 * L); g.shadowBlur = 22; }
    rr(g, x, y, w, h, 5); g.fillStyle = "#0b0b0d"; g.fill(); g.restore();
    rr(g, x + 0.5, y + 0.5, w - 1, h - 1, 5); g.strokeStyle = "rgba(255,255,255,0.16)"; g.stroke();
    g.save(); rr(g, x + 2, y + 2, w - 4, h - 4, 3); g.clip();
    const reveal = y + 2 + (h - 4) * L;
    g.save(); g.beginPath(); g.rect(x, y, w, reveal - y); g.clip();
    g.fillStyle = "rgb(24,12,10)"; g.fillRect(x, y, w, h);
    g.fillStyle = rgba(RED); g.fillRect(x + 2, y + 2, w - 4, 12);
    g.font = `600 7.5px ${SANS}`; g.fillStyle = rgba(WHITE); g.fillText(tv.title, x + 6, y + 8.5);
    g.font = `7px ${MONO}`;
    tv.rows.forEach(([item, price], r) => {
      const ry = y + 22 + r * 10;
      g.fillStyle = rgba(INK, 0.9); g.fillText(item, x + 6, ry);
      g.fillStyle = rgba(CREAM); g.textAlign = "right"; g.fillText(price, x + w - 6, ry); g.textAlign = "left";
    });
    g.restore();
    if (L > 0 && L < 1) for (let xx = x + 3; xx < x + w; xx += 4) dot(g, xx, reveal, 1.2 + hash(xx) * 0.8, rgba(RED, 0.9));
    if (L < 1) dot(g, x + w - 6, y + h - 6, 1.4, rgba(RED, 0.5));   // standby light
    g.restore();
    g.font = `9px ${MONO}`; g.fillStyle = rgba(DIM); g.textAlign = "center"; g.fillText(tv.place, x + w / 2, y + h + 22); g.textAlign = "left";
  }

  run(LOOP, (g, t) => {
    drawStream(g, t);
    drawLinks(g, t);
    drawHub(g, t);
    TVS.forEach((tv, i) => drawTV(g, tv, lit(i, t), t, i));
    TVS.forEach((tv, i) => ripple(g, tv.x + tv.w / 2, tv.y + tv.h / 2, (t - litAt(i)) / 0.7, 60, RED));
    const f = flight(t);
    if (f.dive > 0.6) spark(g, f.x, f.y, 0.5, 1.2, RED);
    drawBird(g, t, f);
    drawMascot(g, t, { typing: [0.8, 2.6], accent: RED });
  });
})();
