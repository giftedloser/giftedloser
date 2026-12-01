// Canopy's animated card stage: an OU tree grows into a canopy of user dots,
// a password reset ripples through one leaf, and a shield glints on that one
// elevated action. t = 0 is the still: the full canopy with the shield shown.
(() => {
  const { MONO, SANS, INK, WHITE, clamp, smooth, ramp, lerp, mix, rgba, hash, rr, dot, spark, ripple, drawMascot, run } = AK;
  const GREEN = [92, 196, 106], DARK = [28, 64, 36], BARK = [70, 110, 78], DIM = [113, 113, 122];
  const LOOP = 8;

  const ROOT = { x: 300, y: 404 }, J = { x: 300, y: 300 };
  const OUS = [
    { x: 188, y: 232, name: "OU=Sales", tips: [{ x: 128, y: 168 }, { x: 214, y: 148 }] },
    { x: 300, y: 206, name: "OU=IT", tips: [{ x: 262, y: 118 }, { x: 346, y: 112 }] },
    { x: 418, y: 228, name: "OU=Ops", tips: [{ x: 394, y: 150 }, { x: 482, y: 166 }] },
  ];
  const TIPS = OUS.flatMap((ou, i) => ou.tips.map((tip, j) => ({ ...tip, ou, order: i * 2 + j })));
  // User dots, scattered through each cluster.
  const USERS = [];
  TIPS.forEach((tip, c) => {
    for (let k = 0; k < 9; k++) {
      const a = hash(c * 17 + k) * Math.PI * 2, r = 8 + hash(c * 31 + k * 7) * 38;
      USERS.push({ x: tip.x + Math.cos(a) * r, y: tip.y + Math.sin(a) * r * 0.7, c, seed: hash(c * 5 + k * 11) });
    }
  });
  const LEAF = USERS.reduce((best, u) => (Math.hypot(u.x - 358, u.y - 104) < Math.hypot(best.x - 358, best.y - 104) ? u : best));

  // Growth: 1 is the full tree. It folds back quickly, then grows from the root.
  function grow(t) {
    if (t < 0.8) return 1;
    if (t < 1.5) return 1 - smooth((t - 0.8) / 0.7);
    if (t < 1.8) return 0;
    return smooth((t - 1.8) / 2.2);
  }
  const part = (G, a, b) => clamp((G - a) / (b - a));
  const RESET = 4.45;
  const badge = (t) => (t < 1 ? 1 - ramp(t, 0.55, 0.85) : ramp(t, RESET + 0.5, RESET + 0.75));

  function branch(g, from, to, ctrl, k, width) {
    if (k <= 0) return;
    g.beginPath(); g.moveTo(from.x, from.y);
    const steps = 20;
    for (let i = 1; i <= steps * k; i++) {
      const s = i / steps, u = 1 - s;
      g.lineTo(u * u * from.x + 2 * u * s * ctrl.x + s * s * to.x, u * u * from.y + 2 * u * s * ctrl.y + s * s * to.y);
    }
    g.strokeStyle = rgba(BARK, 0.9); g.lineWidth = width; g.lineCap = "round"; g.stroke();
  }

  function shield(g, x, y, a, glint) {
    if (a <= 0) return;
    g.save(); g.translate(x, y); g.globalAlpha = a;
    const path = () => { g.beginPath(); g.moveTo(0, -9); g.lineTo(8, -6); g.quadraticCurveTo(8, 4, 0, 10); g.quadraticCurveTo(-8, 4, -8, -6); g.closePath(); };
    g.shadowColor = rgba(GREEN, 0.7); g.shadowBlur = 12;
    path(); g.fillStyle = "rgb(14,26,17)"; g.fill(); g.shadowBlur = 0;
    g.strokeStyle = rgba(GREEN); g.lineWidth = 1.4; g.stroke();
    g.beginPath(); g.moveTo(-3.5, 0.5); g.lineTo(-0.8, 3.2); g.lineTo(4, -2.5); g.strokeStyle = rgba(WHITE); g.lineWidth = 1.5; g.stroke();
    if (glint > 0 && glint < 1) {
      path(); g.clip();
      const gx = lerp(-16, 16, glint);
      const gr = g.createLinearGradient(gx - 6, -10, gx + 6, 10);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(-10, -10, 20, 20);
    }
    g.restore();
  }

  run(LOOP, (g, t) => {
    const G = grow(t);

    // Trunk, OU branches, then the branches out to each cluster.
    branch(g, ROOT, J, { x: 302, y: 350 }, part(G, 0, 0.2), 6);
    OUS.forEach((ou, i) => {
      const k = part(G, 0.15 + i * 0.04, 0.42 + i * 0.04);
      branch(g, J, ou, { x: lerp(J.x, ou.x, 0.4), y: J.y - 10 }, k, 3.6);
      ou.tips.forEach((tip, j) => branch(g, ou, tip, { x: lerp(ou.x, tip.x, 0.2), y: lerp(ou.y, tip.y, 0.6) }, part(G, 0.4 + i * 0.03 + j * 0.02, 0.62 + i * 0.03), 2));
    });

    // The canopy: halftone foliage around each cluster, blooming in turn.
    const blooms = TIPS.map((tip) => part(G, 0.55 + tip.order * 0.04, 0.85 + tip.order * 0.025));
    const S = 6;
    for (let y = 60; y < 240; y += S)
      for (let x = 70; x < 540; x += S) {
        let v = 0;
        TIPS.forEach((tip, c) => {
          const b = blooms[c];
          if (b <= 0) return;
          const d = Math.hypot(x - tip.x, (y - tip.y) / 0.75) / (62 * b);
          v = Math.max(v, Math.exp(-d * d * 1.6) * b);
        });
        if (v < 0.06) continue;
        dot(g, x, y, 0.5 + 2.2 * v, rgba(mix(DARK, GREEN, v * 0.9), 0.4 + 0.5 * v));
      }

    // OU labels.
    OUS.forEach((ou, i) => {
      const a = part(G, 0.35 + i * 0.04, 0.5 + i * 0.04);
      if (a <= 0) return;
      dot(g, ou.x, ou.y, 3.2, rgba(GREEN, a));
      g.font = `9.5px ${MONO}`; g.fillStyle = rgba(INK, 0.85 * a);
      g.fillText(ou.name, ou.x + (i === 0 ? -66 : 8), ou.y + (i === 1 ? 14 : 10));
    });
    g.font = `9.5px ${MONO}`; g.fillStyle = rgba(DIM); g.fillText("DC=corp", 312, 380);

    // Users: brighter dots that pop in once their cluster blooms, twinkling a little.
    USERS.forEach((u) => {
      const a = part(blooms[u.c], 0.5 + u.seed * 0.3, 0.8 + u.seed * 0.2);
      if (a <= 0) return;
      const tw = 0.85 + 0.15 * Math.sin((t / LOOP) * Math.PI * 2 * 3 + u.seed * 6.28);
      dot(g, u.x, u.y, 2.4 * a * tw, rgba(mix(GREEN, WHITE, 0.45), 0.95));
    });

    // The reset: one leaf flashes and the ripple runs through its cluster.
    ripple(g, LEAF.x, LEAF.y, (t - RESET) / 0.85, 70, GREEN, 6);
    const flash = ramp(t, RESET - 0.05, RESET + 0.05) * (1 - ramp(t, RESET + 0.2, RESET + 0.9));
    if (flash > 0) spark(g, LEAF.x, LEAF.y, flash, 1.1, GREEN);
    const b = badge(t);
    if (b > 0) {
      g.beginPath(); g.arc(LEAF.x, LEAF.y, 6, 0, Math.PI * 2); g.strokeStyle = rgba(WHITE, 0.85 * b); g.lineWidth = 1.2; g.stroke();
      const px = LEAF.x + 22, py = LEAF.y - 34;
      g.strokeStyle = rgba(GREEN, 0.5 * b); g.lineWidth = 1; g.beginPath(); g.moveTo(LEAF.x + 5, LEAF.y - 5); g.lineTo(px + 4, py + 11); g.stroke();
      g.globalAlpha = b;
      rr(g, px, py, 132, 22, 11); g.fillStyle = "rgba(12,22,15,0.95)"; g.fill(); g.strokeStyle = rgba(GREEN, 0.55); g.stroke();
      g.font = `10px ${MONO}`; g.fillStyle = rgba(INK); g.fillText("password reset", px + 28, py + 11.5);
      g.globalAlpha = 1;
      shield(g, px + 14, py + 11, b, (t - (RESET + 0.75)) / 0.55);
    }

    drawMascot(g, t, { typing: [3.6, RESET], key: RESET, accent: GREEN });
  });
})();
