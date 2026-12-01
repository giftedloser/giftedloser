// Reach's animated card stage: scattered, flickering Remote Desktop windows snap
// into Reach's dock one at a time, then the cursor hops between them.
// t = 0 is the still: every session docked, the cursor resting on one.
(() => {
  const { MONO, SANS, INK, WHITE, clamp, smooth, ramp, lerp, mix, rgba, hash, rr, dot, spark, ripple, drawMascot, run } = AK;
  const STAR = [169, 184, 255], DIM = [113, 113, 122];
  const LOOP = 8;
  const DOCK = { x: 392, y: 30, w: 180, h: 336 };
  const ROWS = [
    { name: "Domain controller", host: "dc-01" },
    { name: "File server", host: "fs-02" },
    { name: "Build box", host: "build-03" },
    { name: "Payroll", host: "RemoteApp", app: true },
    { name: "Jump host", host: "jump-01" },
  ];
  ROWS.forEach((r, i) => Object.assign(r, { x: DOCK.x + 10, y: DOCK.y + 84 + i * 46, w: DOCK.w - 20, h: 40 }));
  const WINS = [
    { x: 36, y: 34, w: 140, h: 88 }, { x: 206, y: 22, w: 134, h: 84 }, { x: 128, y: 146, w: 150, h: 96 },
    { x: 24, y: 210, w: 122, h: 80 }, { x: 236, y: 214, w: 132, h: 86 },
  ];
  const UNDOCK = [0.6, 1.3];
  const SNAP = (i) => 2.2 + i * 0.42, FLY = 0.38;
  // The cursor: where it rests and when it hops (from, to, start).
  const HOPS = [[null, 3, 4.6], [3, 0, 5.4], [0, 4, 6.2], [4, 1, 7.0]];
  const HOP = 0.45;
  const target = (i) => ({ x: ROWS[i].x + ROWS[i].w - 30, y: ROWS[i].y + 24 });
  const ENTRY = { x: 330, y: 330 };

  function docked(i, t) {
    if (t < UNDOCK[0]) return 1;
    if (t < UNDOCK[1]) return 1 - smooth((t - UNDOCK[0]) / (UNDOCK[1] - UNDOCK[0]));
    return smooth((t - SNAP(i)) / FLY);
  }

  function cursorAt(t) {
    if (t < 0.9) return { ...target(1), a: 1 - ramp(t, 0.6, 0.9), row: 1, landed: -10 };
    if (t < 4.4) return null;
    let pos = { ...ENTRY }, row = null, landed = -10;
    for (const [, to, start] of HOPS) {
      if (t < start) break;
      const from = { ...pos }, end = target(to), k = smooth((t - start) / HOP);
      pos = { x: lerp(from.x, end.x, k), y: lerp(from.y, end.y, k) - Math.sin(Math.PI * k) * 34 };
      if (k >= 1) { row = to; landed = start + HOP; }
    }
    return { ...pos, a: ramp(t, 4.4, 4.6), row, landed };
  }

  function star(g, x, y, r, c) {
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2, rad = i % 2 ? r * 0.32 : r;
      g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    g.closePath(); g.fillStyle = c; g.fill();
  }

  function drawDock(g, t, cur) {
    g.save(); g.shadowColor = rgba(STAR, 0.2); g.shadowBlur = 36;
    rr(g, DOCK.x, DOCK.y, DOCK.w, DOCK.h, 14); g.fillStyle = "rgba(13,13,18,0.95)"; g.fill(); g.restore();
    rr(g, DOCK.x + 0.5, DOCK.y + 0.5, DOCK.w - 1, DOCK.h - 1, 14); g.strokeStyle = "rgba(255,255,255,0.12)"; g.lineWidth = 1; g.stroke();
    star(g, DOCK.x + 20, DOCK.y + 20, 7, rgba(STAR));
    g.font = `600 13px ${SANS}`; g.fillStyle = rgba(INK); g.fillText("Reach", DOCK.x + 34, DOCK.y + 20.5);
    rr(g, DOCK.x + 10, DOCK.y + 36, DOCK.w - 20, 24, 8); g.fillStyle = "rgba(255,255,255,0.05)"; g.fill();
    g.font = `11px ${SANS}`; g.fillStyle = rgba(DIM); g.fillText("Search desktops", DOCK.x + 20, DOCK.y + 48.5);
    g.font = `9px ${MONO}`; g.fillStyle = rgba(STAR, 0.8); g.fillText("PINNED", DOCK.x + 14, DOCK.y + 73);

    ROWS.forEach((r, i) => {
      const d = docked(i, t);
      if (d < 1) {   // the empty slot
        rr(g, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 9);
        g.setLineDash([2, 4]); g.strokeStyle = rgba(STAR, 0.18 * (1 - d)); g.stroke(); g.setLineDash([]);
        return;
      }
      const sel = cur && cur.row === i ? ramp(t, cur.landed - 0.05, cur.landed + 0.1) * (cur.a > 0 ? 1 : 0) : 0;
      const land = ramp(t, SNAP(i) + FLY, SNAP(i) + FLY + 0.05) * (1 - ramp(t, SNAP(i) + FLY + 0.05, SNAP(i) + FLY + 0.6));
      rr(g, r.x, r.y, r.w, r.h, 9);
      g.fillStyle = sel > 0 ? rgba(STAR, 0.13 * sel) : "rgba(255,255,255,0.035)"; g.fill();
      g.strokeStyle = rgba(STAR, Math.max(0.5 * sel, 0.6 * land)); g.stroke();
      // Icon: a monitor for desktops, a window for RemoteApps.
      const ix = r.x + 10, iy = r.y + 11;
      rr(g, ix, iy, 20, r.app ? 18 : 14, 3); g.strokeStyle = rgba(STAR, 0.9); g.lineWidth = 1.2; g.stroke(); g.lineWidth = 1;
      if (r.app) g.fillStyle = rgba(STAR, 0.9), g.fillRect(ix, iy, 20, 4);
      else g.fillStyle = rgba(STAR, 0.9), g.fillRect(ix + 7, iy + 15, 6, 2.5);
      g.font = `500 12px ${SANS}`; g.fillStyle = rgba(INK); g.fillText(r.name, r.x + 40, r.y + 15);
      g.font = `9.5px ${MONO}`; g.fillStyle = rgba(DIM); g.fillText(r.host, r.x + 40, r.y + 28);
      if (sel > 0) { g.font = `12px ${MONO}`; g.fillStyle = rgba(STAR, sel); g.textAlign = "right"; g.fillText("↵", r.x + r.w - 10, r.y + 20.5); g.textAlign = "left"; }
    });
  }

  // A Remote Desktop window, drawn as a flickering dotted outline.
  function outline(g, rect, a, label, flying) {
    const { x, y, w, h } = rect;
    g.save();
    if (!flying) { rr(g, x, y, w, h, 7); g.fillStyle = `rgba(14,14,20,${0.55 * a})`; g.fill(); }
    g.setLineDash(flying ? [] : [2, 3]);
    rr(g, x + 0.5, y + 0.5, w - 1, h - 1, 7); g.strokeStyle = rgba(STAR, a); g.lineWidth = flying ? 1.4 : 1; g.stroke();
    g.setLineDash([]);
    if (h > 30) {
      g.fillStyle = rgba(STAR, 0.18 * a); g.fillRect(x + 1, y + 1, w - 2, 14);
      g.font = `9px ${MONO}`; g.fillStyle = rgba(INK, 0.8 * a); g.fillText(label, x + 8, y + 8.5);
      // A few halftone "screen" dots inside, so it reads as a remote desktop.
      for (let yy = y + 24; yy < y + h - 6; yy += 7)
        for (let xx = x + 10; xx < x + w - 8; xx += 7)
          dot(g, xx, yy, 0.8 * (0.4 + 0.6 * hash(xx * 3 + yy)), rgba(STAR, 0.35 * a));
    }
    g.restore();
  }

  // Reach's backdrop: a dithered comet, its tail fanning up and to the left.
  const HEAD = { x: 300, y: 196 }, DIR = { x: -0.9, y: -0.44 };
  const comet = [];
  { const n = Math.hypot(DIR.x, DIR.y), ux = DIR.x / n, uy = DIR.y / n, S = 6;
    for (let y = 0; y < 400; y += S) for (let x = 0; x < 390; x += S) {
      const dx = x - HEAD.x, dy = y - HEAD.y, along = dx * ux + dy * uy, across = Math.abs(-dx * uy + dy * ux);
      if (along < -6 || along > 320) continue;
      const width = 4 + along * 0.16, v = Math.exp(-((across / width) ** 2)) * (1 - along / 320) ** 1.3;
      if (v > 0.06) comet.push({ x, y, v, seed: hash(x * 13 + y) });
    } }

  run(LOOP, (g, t) => {
    const cur = cursorAt(t);
    for (const c of comet) {
      const tw = 0.85 + 0.15 * Math.sin((t / LOOP) * Math.PI * 2 * 2 + c.seed * 6.28);
      dot(g, c.x, c.y, (0.5 + 2.1 * c.v) * tw, rgba(STAR, 0.22 + 0.55 * c.v));
    }
    spark(g, HEAD.x, HEAD.y, 0.75, 1.1, STAR);
    drawDock(g, t, cur);

    // A shooting star once the last session docks.
    const sk = (t - 4.15) / 0.6;
    if (sk > 0 && sk < 1) {
      const sx = lerp(40, 360, smooth(sk)), sy = lerp(40, 120, smooth(sk));
      for (let k = 0; k < 18; k++) dot(g, sx - k * 8, sy - k * 2.25, 1.8 * (1 - k / 18), rgba(STAR, (1 - k / 18) * (1 - sk)));
      spark(g, sx, sy, 1 - sk, 0.7, STAR);
    }

    ROWS.forEach((r, i) => {
      const d = docked(i, t);
      if (d >= 1) return;
      const w = WINS[i];
      if (d <= 0) {
        const flick = hash(Math.floor(t * 12) * 7 + i * 31);
        const a = flick < 0.12 ? 0.15 : 0.45 + 0.45 * flick;
        outline(g, w, a, r.host, false);
        return;
      }
      const k = smooth(d);
      const rect = { x: lerp(w.x, r.x, k), y: lerp(w.y, r.y, k), w: lerp(w.w, r.w, k), h: lerp(w.h, r.h, k) };
      outline(g, rect, 0.9, r.host, true);
      dot(g, rect.x + rect.w, rect.y + rect.h / 2, 2.2, rgba(WHITE, 0.9));
    });
    ROWS.forEach((r, i) => ripple(g, r.x + 20, r.y + r.h / 2, (t - SNAP(i) - FLY) / 0.6, 46, STAR));

    if (cur && cur.a > 0) {
      if (cur.landed > 0) ripple(g, cur.x, cur.y, (t - cur.landed) / 0.5, 26, STAR, 5);
      g.save(); g.translate(cur.x, cur.y); g.globalAlpha = cur.a;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 15); g.lineTo(4, 11.5); g.lineTo(7, 18); g.lineTo(9.5, 17); g.lineTo(6.5, 10.5); g.lineTo(11.5, 10.5); g.closePath();
      g.fillStyle = "#fafafa"; g.fill(); g.strokeStyle = "#09090b"; g.lineWidth = 1; g.stroke();
      g.restore();
    }

    drawMascot(g, t, { typing: [4.5, 7.4], accent: STAR });
  });
})();
