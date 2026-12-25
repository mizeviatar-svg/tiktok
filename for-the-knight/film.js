// THE FILM: every frame is a pure function of t. Timings come only from score.js.
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, PC = globalThis.PC;
  const { ev, T, BEAT } = S, W = G.W, H = G.H, TAU = Math.PI * 2;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const io = (k) => k * k * (3 - 2 * k), out3 = (k) => 1 - (1 - k) ** 3, in3 = (k) => k ** 3;
  const dec = (t, t0, k) => (t < t0 ? 0 : Math.exp(-(t - t0) * k));
  const h = (...a) => { let n = 1013; for (const v of a) n = Math.imul(n ^ Math.round(v * 977 + 131), 0x5bd1e995) ^ (n >>> 13); n ^= n >>> 15; return (n >>> 0) / 4294967296; };
  const wob = (t, s) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.17 + s * 2.3) * 0.3 + Math.sin(t * 0.71 + s * 5.1) * 0.2;
  const BLUE = '70,165,255', RED = '255,45,50', GOLD = '255,165,45';

  // ---------- light helpers ----------
  const glowTex = new Map();
  function glow(ctx, x, y, r, rgb, a) {
    if (a <= 0.004 || r <= 0) return;
    if (!glowTex.has(rgb)) {
      const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'), g = q.createRadialGradient(128, 128, 0, 128, 128, 128);
      for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(${rgb},${(1 - i / 10) ** 2.4})`);
      q.fillStyle = g; q.fillRect(0, 0, 256, 256); glowTex.set(rgb, c);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= cl(a); ctx.drawImage(glowTex.get(rgb), x - r, y - r, 2 * r, 2 * r); ctx.restore();
  }
  const flash = (ctx, a, rgb = '255,255,255') => { if (a > 0.004) { ctx.fillStyle = `rgba(${rgb},${cl(a)})`; ctx.fillRect(0, 0, W, H); } };
  let fogTex;
  function makeFog() {
    fogTex = document.createElement('canvas'); fogTex.width = fogTex.height = 512; const q = fogTex.getContext('2d'); q.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 70; i++) { const x = h(i, 1) * 512, y = h(i, 2) * 512, r = 50 + h(i, 3) * 100;
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const g = q.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 512, 512); } }
  }
  let tintCache = new Map();
  function fog(ctx, t, rgb, a, y0 = 0, y1 = H) {
    if (!tintCache.has(rgb)) { const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); q.drawImage(fogTex, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = `rgb(${rgb})`; q.fillRect(0, 0, 512, 512); tintCache.set(rgb, c); }
    ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (const [sp, sc, k] of [[26, 3, 1], [-41, 2.1, 0.7]]) { const z = 512 * sc, ox = ((t * sp) % z + z) % z, oy = ((t * sp * 0.3) % z + z) % z; ctx.globalAlpha = a * k; for (let x = -z + ox; x < W; x += z) for (let y = -z + oy; y < H; y += z) ctx.drawImage(tintCache.get(rgb), x, y, z, z); }
    ctx.restore();
  }
  function sparks(ctx, t, t0, x, y, o) { // one burst
    const { n = 40, rgb = BLUE, sp = 600, life = 1.1, g = 300, r = 7, seed = 1, cone = TAU, dir = 0 } = o, a = t - t0;
    if (a < 0 || a > life) return;
    for (let i = 0; i < n; i++) {
      const an = dir + (h(seed, i) - 0.5) * cone, v = sp * (0.15 + h(seed, i, 2) ** 2), L = life * (0.4 + 0.6 * h(seed, i, 3)); if (a > L) continue;
      const d = v * (1 - Math.exp(-a * 3)) / 3 * 2, k = 1 - a / L;
      glow(ctx, x + Math.cos(an) * d, y + Math.sin(an) * d + g * a * a / 2, r * (0.6 + 1.6 * h(seed, i, 4)) * (0.5 + k) * 2, rgb, k);
    }
  }
  function motes(ctx, t, rgb, n, a, up = 40) { for (let i = 0; i < n; i++) { const z = 0.4 + h(i, 9), y = H * 1.05 - ((h(i, 7) * H * 1.1 + t * up * z) % (H * 1.1)); glow(ctx, h(i, 5) * W + wob(t, i) * 60, y, 6 + 9 * z, rgb, a * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)))); } }

  // ---------- the blue scarf ----------
  function ribbon(ctx, pts, w0, a = 1) {
    const L = [], R = [];
    for (let i = 0; i < pts.length; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = w0 * (0.75 + 0.5 * i / pts.length) / 2; L.push([pts[i][0] - (q[1] - p[1]) / d * w, pts[i][1] + (q[0] - p[0]) / d * w]); R.push([pts[i][0] + (q[1] - p[1]) / d * w, pts[i][1] - (q[0] - p[0]) / d * w]); }
    const path = () => { ctx.beginPath(); L.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); const e = pts[pts.length - 1], b = pts[pts.length - 2]; ctx.lineTo(e[0] + (b[0] - e[0]) * 0.7, e[1] + (b[1] - e[1]) * 0.7); R.reverse().forEach((p) => ctx.lineTo(...p)); R.reverse(); ctx.closePath(); };
    ctx.save(); ctx.globalAlpha *= a; ctx.lineJoin = 'round';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; path(); ctx.strokeStyle = `rgba(${BLUE},.16)`; for (const k of [1.6, 0.9, 0.4]) { ctx.lineWidth = w0 * k; ctx.stroke(); } ctx.restore();
    const g = ctx.createLinearGradient(...pts[0], ...pts[pts.length - 1]); g.addColorStop(0, '#2f86f0'); g.addColorStop(0.45, '#69c0ff'); g.addColorStop(0.7, '#2573e0'); g.addColorStop(1, '#7fd0ff');
    path(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#0b2a66'; ctx.lineWidth = w0 * 0.09; ctx.stroke();
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.strokeStyle = 'rgba(10,40,110,.45)'; ctx.lineWidth = w0 * 0.07; ctx.stroke();
    ctx.restore();
  }
  // tail blowing from (x,y): dir +-1, length, amplitude
  const tail = (t, x, y, dir, len, amp, seed = 0, droop = 0.25) => { const p = []; for (let i = 0; i <= 18; i++) { const k = i / 18; p.push([x + dir * len * k * (1 - 0.06 * Math.sin(t * 2)), y + len * droop * k * k + Math.sin(k * 6.5 - t * 6 + seed) * amp * k + Math.sin(k * 11 - t * 9 + seed) * amp * 0.25 * k]); } return p; };
  // scarf worn by a piece in its 100-unit box centred on 0,0 (k = how much of it is on)
  function worn(ctx, t, type, k = 1, wind = 1, dir = 1) {
    if (k <= 0) return;
    const [x0, x1, y] = type === 'n' ? [-8, 26, 8] : [-14, 14, -2], w = type === 'n' ? 9 : 8;
    ribbon(ctx, tail(t, dir > 0 ? x1 - 3 : x0 + 3, y, dir, 52 * wind * k, 9 * wind, 0), w);
    ribbon(ctx, tail(t, dir > 0 ? x1 - 3 : x0 + 3, y + 3, dir, 38 * wind * k, 8 * wind, 2, 0.6), w * 0.85);
    const band = []; for (let i = 0; i <= 8; i++) band.push([lerp(x0, x1, i / 8 * k), y + Math.sin(i / 8 * Math.PI) * 5]);
    ribbon(ctx, band, w * 1.15);
  }

  // ---------- a piece ----------
  function piece(ctx, type, side, x, y, size, o = {}) {
    ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale(o.sx ?? 1, o.sy ?? 1);
    if (o.shadow !== 0) { ctx.save(); ctx.globalAlpha *= (o.shadow ?? 0.7); ctx.translate(size * 0.05 + (o.lift || 0) * 0.5, size * 0.07 + (o.lift || 0)); PC.put(ctx, PC.flat(type, '#000', 14), size); ctx.restore(); }
    if (o.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= cl(o.glow); PC.put(ctx, PC.flat(type, `rgb(${o.rgb || BLUE})`, 26), size * 1.04); ctx.restore(); }
    PC.put(ctx, PC.sprite(type, side), size);
    if (o.dark) { ctx.save(); ctx.globalAlpha *= cl(o.dark); PC.put(ctx, PC.flat(type, '#050609'), size); ctx.restore(); }
    if (o.rim) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= cl(o.rim); PC.put(ctx, PC.rim(type, `rgb(${o.rimRgb || BLUE})`, ...(o.rimDir || [14, 12])), size); ctx.restore(); }
    if (o.white) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= cl(o.white); PC.put(ctx, PC.flat(type, `rgb(${o.whiteRgb || '255,255,255'})`), size); ctx.restore(); }
    if (o.scarf) { ctx.save(); ctx.scale(size / 100, size / 100); worn(ctx, o.t, type, o.scarf, o.wind ?? 1, o.dir ?? 1); ctx.restore(); }
    ctx.restore();
  }
  // shatter: the sprite cut into jittered cells that fly apart
  const cells = (() => { const n = 7, P = (i, j) => [(i + (i && i < n ? (h(i, j, 1) - 0.5) * 0.8 : 0)) / n, (j + (j && j < n ? (h(i, j, 2) - 0.5) * 0.8 : 0)) / n], o = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1); o.push([a, b, c], [a, c, d]); } return o; })();
  function shatter(ctx, spr, x, y, size, a, o = {}) {
    const s = size / 100 * (PC.N / 520 * 100), { dx = 0, dy = 0, sp = 1, g = 260, life = 1.6, rot = 0 } = o; if (a > life) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    cells.forEach((c, i) => { const mx = (c[0][0] + c[1][0] + c[2][0]) / 3 - 0.5, my = (c[0][1] + c[1][1] + c[2][1]) / 3 - 0.5, k = (1 - Math.exp(-a * 2.6)) * sp * size * (0.6 + 1.5 * h(i, 3));
      ctx.save(); ctx.globalAlpha *= cl((life - a) / life * 1.6); ctx.translate((mx + 0) * s + (mx * 2.2 + dx * h(i, 5)) * k, my * s + (my * 2.2 + dy * h(i, 6)) * k + g * a * a * 0.5); ctx.rotate((h(i, 4) - 0.5) * 9 * a); const q = 1 - 0.35 * a / life; ctx.scale(q, q);
      ctx.beginPath(); c.forEach((p, j) => { const X = (p[0] - 0.5 - mx) * s, Y = (p[1] - 0.5 - my) * s; j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.clip(); ctx.drawImage(spr, (-0.5 - mx) * s, (-0.5 - my) * s, s, s); ctx.restore(); });
    ctx.restore();
  }

  // ---------- the board (seen from above). 1 square = 100 units ----------
  const sq = (s) => [(s.charCodeAt(0) - 97) * 100 + 50, (8 - +s[1]) * 100 + 50];
  const STATIC = [['b', 'b', 'b8'], ['b', 'b', 'g8'], ['r', 'b', 'h8'], ['p', 'b', 'a7'], ['p', 'b', 'b7'], ['p', 'b', 'g7'], ['p', 'b', 'h6'], ['p', 'w', 'f5'], ['p', 'w', 'a2'], ['p', 'w', 'b2'], ['p', 'w', 'f2'], ['p', 'w', 'g2'], ['k', 'w', 'g1'], ['r', 'w', 'h1']];
  // camera keys: time, square centre x, y, zoom (px per unit), rotation
  const CAM = [
    [0, 470, 420, 1.0, -0.16], [T(0, 3), 520, 330, 1.45, -0.08], [T(1), 560, 230, 2.1, 0.02], [T(1, 2.4), 540, 230, 1.95, 0.05],
    [T(2), 420, 180, 1.75, -0.07], [T(2, 1.5), 420, 230, 1.6, -0.04], [T(2, 2.4), 470, 560, 1.5, 0.05], [T(3), 520, 690, 1.95, 0.09],
    [T(5), 500, 430, 2.2, -0.12], [T(5, 1), 520, 420, 1.9, -0.08], [T(5, 2), 640, 300, 1.9, 0.05], [T(5, 3.2), 600, 260, 1.75, 0.08], [T(6), 640, 340, 2.5, -0.05], [T(6, 2), 640, 350, 3.0, -0.12],
    [T(12), 560, 260, 1.7, 0.08], [T(12, 1), 610, 200, 2.2, 0.04], [T(12, 3.5), 625, 190, 2.45, -0.04], [T(13), 640, 180, 2.7, 0.0], [T(14), 650, 185, 2.95, 0.06],
  ];
  function cam(t) { let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], k = io(seg(t, a[0], b[0])); return [1, 2, 3, 4].map((j) => lerp(a[j], b[j], k)); }
  const HITS = [[ev.push, 16], [ev.queen, 20], [ev.land, 34], [ev.hit, 70], [ev.refuse, 30], [ev.drop, 60], [ev.mate, 50], ...ev.seals.map((s) => [s, 13])];
  function shake(t) { let x = 0, y = 0; for (const [t0, a] of HITS) { const d = a * dec(t, t0, 7); if (d > 0.3) { x += d * Math.sin((t - t0) * 75 + t0); y += d * Math.cos((t - t0) * 63 + t0 * 2); } } return [x, y]; }

  function square(ctx, s, rgb, a, frame = 0) {
    if (a <= 0.005) return; const [x, y] = sq(s);
    ctx.save(); ctx.globalAlpha = cl(a) * 0.75; ctx.fillStyle = `rgb(${rgb})`; ctx.fillRect(x - 50, y - 50, 100, 100); ctx.restore();
    glow(ctx, x, y, 135, rgb, a * 0.7);
    if (frame > 0 && frame < 1) { ctx.save(); ctx.translate(x, y); ctx.rotate(frame * 0.8); ctx.globalAlpha = 1 - frame; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 3; const r = 50 + 65 * out3(frame); ctx.strokeRect(-r, -r, 2 * r, 2 * r); ctx.restore(); }
  }
  function badge(ctx, s, text, rgb, t, t0, t1) {
    if (t < t0 || t > t1) return; const [x, y] = sq(s), k = out3(seg(t, t0, t0 + 0.18)) * (1 - seg(t, t1 - 0.2, t1)) * (1 + 0.5 * dec(t, t0, 9));
    ctx.save(); ctx.translate(x + 46, y - 46); ctx.scale(k, k); glow(ctx, 0, 0, 60, rgb, 0.8); ctx.fillStyle = `rgb(${rgb})`; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 21, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 27px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2); ctx.restore();
  }
  function beam(ctx, x0, y0, x1, y1, w, rgb, a) {
    if (a <= 0.01) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt';
    for (const [k, q] of [[1, 0.28], [0.75, 0.25], [0.12, 0.8]]) { ctx.strokeStyle = `rgba(${rgb},${a * q})`; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } ctx.restore();
  }
  function board(ctx, t) {
    const [cx, cy, z, r] = cam(t), [shx, shy] = shake(t), late = t >= ev.check;
    const redAmt = Math.max(dec(t, ev.threat, 1.2), t > ev.lunge && t < ev.check ? 1 : 0), light = late ? 1 : io(seg(t, -0.45, 0.7));
    const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, H * 0.7); bg.addColorStop(0, late ? '#141d2e' : redAmt > 0.5 ? '#2a1013' : '#1b1c22'); bg.addColorStop(1, '#040406'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 + shx, H / 2 + shy); ctx.rotate(r + wob(t, 3) * 0.012); ctx.scale(z, z); ctx.translate(-cx + wob(t, 1) * 5, -cy + wob(t, 2) * 5);
    // slab and squares
    ctx.fillStyle = '#000'; ctx.fillRect(-14, -10, 834, 838);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const d = (i + j) % 2, v = h(i, j, 8) * 9, rise = cl(light * 2.4 - (i + (7 - j)) * 0.1); ctx.globalAlpha = rise; ctx.fillStyle = d ? `rgb(${17 + v},${18 + v},${24 + v})` : `rgb(${70 + v},${70 + v},${82 + v})`; ctx.fillRect(i * 100, j * 100, 100, 100); ctx.fillStyle = d ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.10)'; ctx.fillRect(i * 100, j * 100, 100, 2.5); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(i * 100, j * 100 + 97, 100, 3); }
    ctx.globalAlpha = 1;
    const put = (type, side, x, y, o = {}) => piece(ctx, type, side, x, y, 92, { t, ...o });
    const [f6x, f6y] = sq('f6'), [f7x, f7y] = sq('f7'), [e4x, e4y] = sq('e4'), [g5x, g5y] = sq('g5'), [d8x, d8y] = sq('d8'), [b6x, b6y] = sq('b6'), [h7x, h7y] = sq('h7');

    if (!late) {
      square(ctx, 'f6', BLUE, 0.35 * seg(t, 0.5, 1.2) * (1 - seg(t, ev.push, ev.push + 0.8)));
      square(ctx, 'f7', BLUE, t >= ev.push ? 0.35 + 0.65 * dec(t, ev.push, 4) : 0, (t - ev.push) / 0.7);
      square(ctx, 'd8', RED, t >= ev.queen ? 0.45 + 0.55 * dec(t, ev.queen, 4) : 0, (t - ev.queen) / 0.7);
      if (t < ev.close) { const k = out3(seg(t, ev.threat, ev.threat + 0.25)); if (k > 0) { beam(ctx, d8x, 100, d8x, 100 + 700 * k, 92, RED, 0.9); beam(ctx, d8x, 750, lerp(d8x, 650, out3(seg(t, ev.threat + 0.2, ev.threat + 0.4))), 750, 92, RED, 0.8); square(ctx, 'g1', RED, seg(t, ev.threat + 0.3, ev.threat + 0.4) * (0.6 + 0.4 * Math.sin(t * 18))); } }
      if (t >= ev.land) { square(ctx, 'g5', t < ev.hit ? BLUE : RED, 0.5 + 0.5 * dec(t, ev.land, 4), (t - ev.land) / 0.7); if (t < ev.hit) square(ctx, 'h7', RED, 0.5 + 0.5 * Math.sin((t - ev.land) * 14) ** 2); }
      if (t > ev.land && t < ev.hit) { const k = seg(t, T(5, 3), ev.lunge); beam(ctx, d8x, d8y, lerp(d8x, g5x, k), lerp(d8y, g5y, k), 50, RED, 0.8 * k); }
    } else {
      square(ctx, 'f8', BLUE, 0.75 + 0.25 * Math.sin(t * 5));
      square(ctx, 'h7', RED, 0.55 + 0.45 * dec((t - ev.check) % BEAT, 0, 4));
      ['h8', 'g8', 'g7', 'h6', 'g6'].forEach((s, i) => { const t0 = ev.seals[i]; if (t >= t0) { const own = s !== 'g6'; square(ctx, s, own ? '150,40,60' : BLUE, 0.35 + 0.65 * dec(t, t0, 5), (t - t0) / 0.6); } });
    }
    for (const [ty, si, s] of STATIC) { const [x, y] = sq(s), i = ['h8', 'g8', 'g7', 'h6'].indexOf(s), hot = late && i >= 0 ? dec(t, ev.seals[i], 4) : 0; put(ty, si, x, y, { dark: si === 'b' ? 0 : t < ev.close ? 0.25 : 0.45, white: hot * 0.6 + (s === 'g1' && t > ev.threat + 0.3 && t < ev.close ? 0.35 : 0), whiteRgb: hot ? '255,120,120' : RED }); if (late && i >= 0 && t >= ev.seals[i]) cross(ctx, x, y, t - ev.seals[i]); }
    if (late && t >= ev.seals[4]) cross(ctx, ...sq('g6'), t - ev.seals[4]);

    // black king
    if (t < ev.mate) put('k', 'b', h7x + (late ? Math.sin(t * 60) * 1.5 : 0), h7y, { glow: late || (t > ev.land && t < ev.hit) ? 0.8 : 0, rgb: RED });
    else { const a = t - ev.mate, f = in3(seg(a, 0, 0.5)); if (a < 0.45) { ctx.save(); ctx.translate(h7x, h7y + 40); ctx.rotate(f * 1.3); put('k', 'b', 0, -40, { white: 0.8 * Math.exp(-a * 9), glow: 1, rgb: RED }); ctx.restore(); cracks(ctx, h7x, h7y, a); } else { shatter(ctx, PC.sprite('k', 'b'), h7x + 35, h7y + 25, 92, a - 0.45, { rot: 1.3, sp: 0.9, g: 20, life: 3 }); } sparks(ctx, t, ev.mate + 0.45, h7x + 35, h7y + 25, { n: 50, rgb: RED, sp: 260, g: 30, r: 3, seed: 5, life: 1.6 }); }
    // black queen
    if (t < ev.lunge) { const k = seg(t, ev.queen - 0.32, ev.queen), e = in3(k); if (k > 0 && k < 1) for (let g = 1; g < 5; g++) { const q = in3(cl(k - g * 0.07)); ctx.save(); ctx.globalAlpha = 0.25; put('q', 'b', lerp(b6x, d8x, q), lerp(b6y, d8y, q), { shadow: 0, white: 0.6, whiteRgb: RED }); ctx.restore(); } put('q', 'b', lerp(b6x, d8x, e), lerp(b6y, d8y, e), { glow: k > 0 ? 0.9 : 0, rgb: RED, rot: Math.sin(k * Math.PI) * 0.25 + (t > ev.land ? Math.sin(t * 50) * 0.03 : 0) }); }
    else if (!late) { const k = in3(seg(t, ev.lunge, ev.hit)); for (let g = 0; g < 6; g++) { const q = k < 1 ? cl(k - g * 0.12) : 1; ctx.save(); ctx.globalAlpha = g ? 0.3 : 1; if (g === 0 || k < 1) put('q', 'b', lerp(d8x, g5x, q), lerp(d8y, g5y, q), { glow: 1, rgb: RED, shadow: g ? 0 : 0.7, white: g ? 0.7 : 0.5 * dec(t, ev.hit, 4), whiteRgb: RED, rot: 0.3 * (1 - k) }); ctx.restore(); } }
    else put('q', 'b', g5x, g5y, { dark: 0.3 });
    // the pawn / the new knight
    if (!late) { const k = io(seg(t, ev.push - 0.35, ev.push)); put('p', 'w', f7x, lerp(f6y, f7y, k), { sx: 1 + 0.12 * dec(t, ev.push, 9), sy: 1 - 0.15 * dec(t, ev.push, 9), glow: 0.35 + 0.25 * Math.sin(t * 4), lift: Math.sin(k * Math.PI) * 14 }); }
    else put('n', 'w', ...sq('f8'), { glow: 0.9, scarf: 1, wind: 0.75, dir: 1 });
    // the knight
    if (t < ev.hit) { const k = seg(t, ev.leap, ev.land), e = io(k), up = Math.sin(k * Math.PI), s = 1 + 0.75 * up, crouch = Math.sin(seg(t, ev.leap - 0.3, ev.leap + 0.05) * Math.PI) * 0.14; put('n', 'w', lerp(e4x, g5x, e), lerp(e4y, g5y, e) - up * 55, { sx: s * (1 + crouch + 0.1 * dec(t, ev.land, 9)), sy: s * (1 - crouch - 0.13 * dec(t, ev.land, 9)), rot: up * 0.35, lift: up * 50, glow: t > ev.leapCut ? 1 : 0.25, scarf: 1, wind: 0.7 + 0.5 * up, dir: 1 }); }
    else if (!late) { shatter(ctx, PC.sprite('n', 'w'), g5x, g5y, 92, (t - ev.hit) * 0.8, { dx: 1.2, dy: 1.6, sp: 1.2, g: 10, life: 2 }); sparks(ctx, t, ev.hit, g5x, g5y, { n: 70, rgb: BLUE, sp: 420, g: 0, r: 3.5, life: 1.6, seed: 8 }); const a = t - ev.hit; ribbon(ctx, tail(t, g5x + 20 + a * 30, g5y - 20 + a * 25, 1, 60, 10, 1, 0.4), 9); }
    sparks(ctx, t, ev.push, f7x, f7y + 30, { n: 26, sp: 220, g: 0, r: 2.6, seed: 2 }); sparks(ctx, t, ev.queen, d8x, d8y, { n: 34, rgb: RED, sp: 260, g: 0, r: 2.8, seed: 3 }); sparks(ctx, t, ev.land, g5x, g5y, { n: 60, sp: 380, g: 0, r: 3.2, seed: 4 });
    for (const [t0, x, y, c] of [[ev.push, f7x, f7y, BLUE], [ev.queen, d8x, d8y, RED], [ev.land, g5x, g5y, BLUE], [ev.hit, g5x, g5y, RED], [ev.mate, h7x, h7y, BLUE]]) { const a = (t - t0) / 0.7; if (a > 0 && a < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${c},${1 - a})`; ctx.lineWidth = 9 * (1 - a) + 1; ctx.beginPath(); ctx.arc(x, y, 40 + 260 * out3(a), 0, TAU); ctx.stroke(); ctx.restore(); } }
    badge(ctx, 'd8', '!', RED, t, ev.queen + 0.1, ev.close); if (t < ev.check) badge(ctx, 'g5', '!!', '40,130,255', t, ev.land + 0.06, ev.hit); if (late) badge(ctx, 'f8', '#', '40,130,255', t, ev.mate, ev.end);
    ctx.restore();
    fog(ctx, t, redAmt > 0.4 && !late ? '160,60,60' : '120,140,180', 0.35); motes(ctx, t, redAmt > 0.5 && !late ? RED : BLUE, 18, 0.45);
    if (t < ev.check) { flash(ctx, 0.95 * dec(t, ev.hit, 7), '255,235,230'); flash(ctx, 0.35 * dec(t, ev.land, 9), BLUE); flash(ctx, 0.2 * dec(t, ev.queen, 9), RED); flash(ctx, 0.45 * dec(t, ev.push, 8), BLUE); } else { flash(ctx, 0.4 * dec(t, ev.check, 8)); flash(ctx, 0.8 * dec(t, ev.mate, 7)); }
  }
  function cross(ctx, x, y, a) { const k = out3(cl(a / 0.15)), s = 15 * (1.8 - 0.8 * k); ctx.save(); ctx.globalAlpha = 0.95 * k; ctx.translate(x + 32, y - 32); ctx.lineCap = 'round'; for (const [c, w] of [['#14060a', 13], ['#ff5a62', 7]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke(); } ctx.restore(); }
  function cracks(ctx, x, y, a) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(190,225,255,.95)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { let an = i / 9 * TAU + h(i, 1), px = x, py = y; ctx.beginPath(); ctx.moveTo(px, py); for (let j = 0; j < 5 * cl(a / 0.12); j++) { an += (h(i, j) - 0.5) * 1.3; px += Math.cos(an) * 14; py += Math.sin(an) * 14; ctx.lineTo(px, py); } ctx.stroke(); } ctx.restore(); }

  // ---------- low camera: a floor running to the horizon ----------
  function floor(ctx, o) { // hz: horizon y, hgt: camera height, x: camera x, z: camera z, light rgb, lx/lz lit point
    const { hz, hgt = 1.5, cx = 0, cz = 0, rgb = '120,150,210', lx = 0, lz = 5, lr = 6, amb = 0.05, f = 1300 } = o, Y = (z) => hz + hgt * f / z, X = (x, z) => W / 2 + (x - cx) * f / z;
    ctx.fillStyle = '#030305'; ctx.fillRect(0, hz, W, H - hz);
    const [r, g, b] = rgb.split(',').map(Number), z0 = Math.floor(cz);
    for (let k = 26; k >= 0; k--) { const za = Math.max(1.0, z0 + k - cz), zb = z0 + k + 1 - cz; if (zb <= 1.0) continue; const n = Math.ceil(W / 2 / f * zb) + 1, i0 = Math.floor(cx) - n;
      for (let i = i0; i <= Math.floor(cx) + n; i++) { const d = Math.hypot(i + 0.5 - lx, z0 + k + 0.5 - lz), L = amb + 0.95 * Math.max(0, 1 - d / lr) ** 1.8, w = (i + z0 + k) & 1 ? 0.62 : 0.13; ctx.fillStyle = `rgb(${r * L * w + 4 | 0},${g * L * w + 4 | 0},${b * L * w + 6 | 0})`; ctx.beginPath(); ctx.moveTo(X(i, za), Y(za) + 0.7); ctx.lineTo(X(i + 1, za) + 0.7, Y(za) + 0.7); ctx.lineTo(X(i + 1, zb) + 0.7, Y(zb)); ctx.lineTo(X(i, zb), Y(zb)); ctx.fill(); } }
    return { X, Y, S: (z) => f / z };
  }
  function stand(ctx, F, cz, type, side, x, z, size, o = {}) { // a standing piece with its reflection and contact shadow
    const d = z - cz, s = size * F.S(d), px = F.X(x, d), py = F.Y(d), oy = -(o.jump || 0) * F.S(d);
    ctx.save(); ctx.translate(px, py); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.filter = 'blur(12px)'; ctx.beginPath(); ctx.ellipse(s * 0.03, 0, s * 0.36, s * 0.06, 0, 0, TAU); ctx.fill(); ctx.filter = 'none'; ctx.restore();
    ctx.save(); ctx.translate(px, py); ctx.scale(1, -0.55); ctx.globalAlpha *= 0.13; ctx.translate(0, oy); PC.put((ctx.translate(0, -s * 0.45), ctx), PC.sprite(type, side), s); ctx.restore();
    const flip = o.flip ? -1 : 1;
    ctx.save(); ctx.translate(px, py + oy); if (o.tilt) ctx.rotate(o.tilt); ctx.scale(flip, 1); piece(ctx, type, side, 0, -s * 0.45, s, { shadow: 0, ...o }); ctx.restore();
    return [px, py + oy - s * 0.45, s];
  }
  function sky(ctx, top, mid, hz) { const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, top); g.addColorStop(1, mid); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 2); }
  function moon(ctx, x, y, r, a) {
    glow(ctx, x, y, r * 2.8, '130,170,230', 0.34 * a); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r); g.addColorStop(0, '#a9b6d2'); g.addColorStop(0.75, '#74839f'); g.addColorStop(1, '#48567a'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (let i = 0; i < 26; i++) { const q = r * (0.05 + 0.2 * h(i, 44) ** 2), mx = x + (h(i, 42) - 0.5) * 2 * r, my = y + (h(i, 43) - 0.5) * 2 * r, m = ctx.createRadialGradient(mx, my, 0, mx, my, q); m.addColorStop(0, 'rgba(35,46,80,.55)'); m.addColorStop(0.8, 'rgba(35,46,80,.38)'); m.addColorStop(1, 'rgba(35,46,80,0)'); ctx.fillStyle = m; ctx.fillRect(mx - q, my - q, 2 * q, 2 * q); } ctx.restore();
  }
  const lowShake = (ctx, t) => { const [x, y] = shake(t); ctx.translate(W / 2 + x + wob(t, 6) * 6, H / 2 + y + wob(t, 7) * 6); ctx.scale(1.04, 1.04); ctx.translate(-W / 2, -H / 2); };

  // knight and pawn, the night before
  function sClose(ctx, t) {
    const u = seg(t, ev.close, ev.leapCut); ctx.save(); lowShake(ctx, t);
    const hz = 1130, cz = 0.4 * u; sky(ctx, '#05070e', '#1a2338', hz); moon(ctx, 760 - 40 * u, 560, 250, 1); fog(ctx, t, '110,140,200', 0.5, 0, hz);
    const F = floor(ctx, { hz, cz, hgt: 1.15, lx: 0, lz: 4.3, lr: 6, amb: 0.05 });
    // the enemy, far away
    for (const [ty, x, z] of [['k', 1.9, 11], ['r', 3.3, 11.6], ['q', -1.6, 11], ['b', 0.4, 11.8], ['b', -3.4, 11.6]]) stand(ctx, F, cz, ty, 'b', x, z, 1.5, { dark: 0.7, rim: 0.5, rimRgb: RED });
    glow(ctx, W / 2, hz, 900, RED, 0.16 + 0.05 * Math.sin(t * 3));
    const beat = dec((t - ev.close) % (BEAT * 2), 0, 5) * 0.012, near = io(seg(t, ev.look, ev.look + 0.7)), go = in3(seg(t, T(4, 3), ev.leapCut));
    stand(ctx, F, cz, 'p', 'w', 0.62 - 0.12 * near, 3.9, 0.85, { t, rim: 0.9, dark: 0.25, tilt: -0.09 * near, sy: 1 + beat });
    stand(ctx, F, cz, 'n', 'w', -0.42 + 0.12 * near, 4.1, 1.7, { t, flip: true, rim: 1, dark: 0.22, scarf: 1, wind: 1 + 0.4 * go, dir: 1, tilt: 0.07 * near - 0.22 * go, jump: go * 0.25, glow: 0.25 + 0.7 * go, sy: 1 + beat });
    fog(ctx, t * 1.4 + 9, '110,150,220', 0.22); motes(ctx, t, BLUE, 26, 0.5); ctx.restore();
    flash(ctx, 1 - seg(t, ev.close, ev.close + 0.25), '0,0,0'); flash(ctx, 0.8 * go ** 3, BLUE);
  }
  // darkness: the scarf comes down
  function sGrief(ctx, t) {
    const u = seg(t, ev.grief, ev.march), wearK = io(seg(t, ev.wear - 0.5, ev.wear + 0.35)), awake = seg(t, ev.wear, ev.march); ctx.save(); lowShake(ctx, t);
    const hz = 1060, cz = 0.9 * io(u), px = 0.45; sky(ctx, '#020203', awake ? '#0c1730' : '#0b0c11', hz);
    const F = floor(ctx, { hz, cz, hgt: 1.25, lx: 0.1, lz: 4.2, lr: 3.4 + awake * 2, amb: 0.012, rgb: '130,155,205' });
    // a cold shaft of light
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, 'rgba(120,160,230,.20)'); g.addColorStop(1, 'rgba(120,160,230,.015)'); ctx.fillStyle = g; ctx.filter = 'blur(22px)'; ctx.beginPath(); ctx.moveTo(430, -40); ctx.lineTo(650, -40); ctx.lineTo(1010, 1540); ctx.lineTo(90, 1540); ctx.fill(); ctx.filter = 'none'; ctx.restore();
    // shards of the knight, still raining
    for (let i = 0; i < 34; i++) { const z = 3 + h(i, 21) * 4 - cz, x = F.X((h(i, 22) - 0.5) * 3.6, z), fy = F.Y(z), a = t - ev.grief + 0.5 - h(i, 23) * 0.9, y = Math.min(fy, -200 + 800 * a * a + 300 * a); if (a < 0) continue; const s = (0.03 + 0.05 * h(i, 24)) * F.S(z), r = y < fy ? a * 7 * (h(i, 25) - 0.5) * 2 : h(i, 26) * 3; ctx.save(); ctx.translate(x, y); ctx.scale(1, y < fy ? 1 : 0.45); ctx.rotate(r); ctx.fillStyle = `rgb(${95 + 90 * h(i, 27) | 0},${105 + 90 * h(i, 27) | 0},${130 + 90 * h(i, 27) | 0})`; ctx.beginPath(); ctx.moveTo(-s, s * 0.4); ctx.lineTo(0, -s); ctx.lineTo(s * 0.9, s * 0.5); ctx.fill(); ctx.restore(); }
    const [bx, by, bs] = stand(ctx, F, cz, 'p', 'w', px, 4.2, 1.05, { t, rim: 0.7 + awake * 0.3, dark: 0.55 - 0.3 * awake, tilt: -0.13 * seg(t, ev.grief, ev.scarfDown) * (1 - wearK), glow: awake * 0.9, scarf: seg(t, ev.wear - 0.02, ev.wear + 0.3), wind: 0.5 + awake * 0.8, dir: 1, sy: 1 - 0.03 * Math.sin(t * 2) });
    // the scarf: flutters down, rests, then rises to the pawn
    if (t < ev.wear + 0.12) { const k = seg(t, ev.grief, ev.scarfDown), e = 1 - (1 - k) ** 1.7, d = 4.0 - cz, fx = F.X(-0.5, d), fy = F.Y(d) - 14; let x = fx + Math.sin(k * 11) * 190 * (1 - k), y = lerp(-150, fy, e); const flat = seg(t, ev.scarfDown - 0.25, ev.scarfDown + 0.1); x = lerp(x, bx - bs * 0.14, wearK); y = lerp(y, by - bs * 0.02, wearK) - Math.sin(wearK * Math.PI) * 130;
      const L = 0.62 * F.S(d), amp = lerp(60, 10, flat) + 50 * Math.sin(wearK * Math.PI), pts = []; for (let i = 0; i <= 18; i++) { const q = i / 18 - 0.5; pts.push([x + q * L, y + Math.sin(q * 8 - t * 5 * (1 - flat * (1 - Math.min(1, wearK * 5)))) * amp * (0.4 + Math.abs(q)) + q * (1 - flat) * 120]); } glow(ctx, x, y, 330, BLUE, 0.35 + 0.2 * Math.sin(t * 3)); ribbon(ctx, pts, 0.1 * F.S(d), 1 - seg(t, ev.wear, ev.wear + 0.12)); }
    if (awake > 0) { glow(ctx, bx, by, 560 * (0.6 + awake), BLUE, 0.5 * dec(t, ev.wear, 1.2) + 0.25 * awake); sparks(ctx, t, ev.wear, bx, by, { n: 46, sp: 520, g: -260, r: 7, life: 2.2, seed: 12 }); }
    fog(ctx, t * 0.6, '100,125,175', 0.2); motes(ctx, t * 0.5, BLUE, 14, 0.25 + 0.5 * awake, 40 + 60 * awake); ctx.restore();
    flash(ctx, 1 - seg(t, ev.grief, ev.grief + 0.5), '0,0,0');
  }
  // everyone expects a queen
  function sMarch(ctx, t) {
    const u = seg(t, ev.march, ev.breath), ref = t - ev.refuse, held = t >= ev.breath; ctx.save(); lowShake(ctx, t);
    const hz = 1200, cz = 0.5 * u; sky(ctx, '#05060d', '#1b2440', hz); fog(ctx, t * 2, '100,130,200', 0.5, 0, hz);
    const F = floor(ctx, { hz, cz, hgt: 0.95, lx: 0, lz: 4, lr: 5.5, amb: 0.04 });
    const gy = 800, gs = 800 + 80 * u, gA = out3(seg(t, ev.march + 0.25, T(9, 2)));
    if (ref < 0) { ctx.save(); ctx.translate(W / 2, gy); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = gA * (0.13 + 0.05 * Math.sin(t * 9)); PC.put(ctx, PC.flat('q', `rgb(${GOLD})`, 26), gs); ctx.globalAlpha = gA * 0.75; PC.put(ctx, PC.rim('q', `rgb(${GOLD})`, 12, 10), gs); PC.put(ctx, PC.rim('q', `rgb(${GOLD})`, -12, -8), gs); ctx.restore(); glow(ctx, W / 2, gy, 780, GOLD, 0.14 * gA); }
    else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8; shatter(ctx, PC.flat('q', `rgb(${GOLD})`, 0), W / 2, gy, gs, ref, { sp: 0.7, g: 500, life: 1.7 }); ctx.restore(); sparks(ctx, t, ev.refuse, W / 2, gy, { n: 90, rgb: GOLD, sp: 1300, g: 500, r: 9, life: 1.8, seed: 31 }); }
    const ch = seg(t, ev.refuse, ev.breath), [bx, by] = stand(ctx, F, cz, 'p', 'w', 0, 4, 1.0, { t, rim: 1, dark: 0.35 * (1 - ch), glow: 0.35 + 0.65 * ch, scarf: 1, wind: 1 + ch * 0.6, dir: 1, sx: held ? 1.05 : 1, sy: held ? 0.94 : 1, white: ch ** 3 * 0.5, whiteRgb: BLUE });
    for (let i = 0; i < 40 && ch > 0 && !held; i++) { const p = (t * 1.5 + h(i, 3)) % 1, an = h(i, 4) * TAU, r = 620 * (1 - p) + 30; glow(ctx, bx + Math.cos(an) * r, by + Math.sin(an) * r, 16, BLUE, p * ch); }
    fog(ctx, t * 1.5, '110,150,220', 0.2); ctx.restore();
    flash(ctx, 1 - seg(t, ev.march, ev.march + 0.2), '0,0,0'); flash(ctx, 0.5 * dec(t, ev.refuse, 7), '255,235,190'); if (held) flash(ctx, 0.55, '0,0,0');
  }
  // the drop: he becomes the knight
  function sDrop(ctx, t) {
    const a = t - ev.drop, u = seg(t, ev.drop, ev.check); ctx.save(); lowShake(ctx, t);
    const hz = 1240, cz = 0.5 * out3(seg(a, 0, 2.4)); sky(ctx, '#061025', '#17407e', hz); fog(ctx, t * 3, '80,150,255', 0.7, 0, hz);
    const px = W / 2;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(px, 900); for (let i = 0; i < 16; i++) { const an = i / 16 * TAU + t * 0.12, w = 0.05 + 0.06 * h(i, 61); ctx.fillStyle = `rgba(${BLUE},${0.05 + 0.05 * Math.sin(t * 4 + i)})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an - w) * 1700, Math.sin(an - w) * 1700); ctx.lineTo(Math.cos(an + w) * 1700, Math.sin(an + w) * 1700); ctx.fill(); } ctx.restore();
    const F = floor(ctx, { hz, cz, hgt: 0.9, lx: 0, lz: 4.2, lr: 8, amb: 0.08, rgb: '110,175,255' });
    const pw = 420 * dec(t, ev.drop, 1.6) + 90; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const [k, al] of [[1.6, 0.12], [1, 0.22], [0.45, 0.4], [0.12, 0.8]]) { const g = ctx.createLinearGradient(px - pw * k, 0, px + pw * k, 0), c = k < 0.2 ? '255,255,255' : BLUE; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.5, `rgba(${c},${al * (1 - 0.75 * u)})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(px - pw * k, 0, pw * 2 * k, F.Y(4.2 - cz)); } ctx.restore();
    glow(ctx, px, 950, 1000, BLUE, 0.6 * dec(t, ev.drop, 0.8) + 0.2);
    const rise = 1 + 0.35 * dec(t, ev.drop, 5); stand(ctx, F, cz, 'n', 'w', 0, 4.2, 2.35 * rise, { t, flip: true, rim: 1, glow: 0.9, scarf: 1, wind: 1.15 + 0.3 * dec(t, ev.drop, 2), dir: 1, white: dec(t, ev.drop, 2.2), jump: 0.25 * dec(t, ev.drop, 2.5) });
    if (a < 1.4) { const r = out3(a / 1.4) * 1300; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(170,215,255,${1 - a / 1.4})`; ctx.lineWidth = 16 * (1 - a / 1.4) + 2; ctx.beginPath(); ctx.ellipse(px, F.Y(4.2 - cz), r, r * 0.24, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    sparks(ctx, t, ev.drop, px, 1250, { n: 110, sp: 1700, g: -200, r: 9, life: 2.4, seed: 41 }); motes(ctx, t, BLUE, 40, 0.8, 260); ctx.restore(); flash(ctx, 1.05 * dec(t, ev.drop, 4.5), '235,245,255');
  }
  // the last picture
  function sEnd(ctx, t) {
    const u = seg(t, ev.end, S.DURATION); ctx.save(); lowShake(ctx, t);
    const hz = 1200, cz = -0.5 * io(u); sky(ctx, '#04060d', '#25314e', hz); moon(ctx, W / 2, 800, 400, 0.6); fog(ctx, t, '110,140,200', 0.55, 0, hz);
    // his memory, a constellation-pale knight standing behind the new one
    const m = io(seg(t, T(14, 2), T(15, 1))) * (1 - 0.5 * seg(t, T(15, 2), S.DURATION));
    const F = floor(ctx, { hz, cz, hgt: 0.95, lx: 0, lz: 4.4, lr: 6, amb: 0.05 });
    ctx.save(); ctx.globalAlpha = m * 0.62; const gx = F.X(0.75, 5.2 - cz), gz = 2.7 * F.S(5.2 - cz), gy = F.Y(5.2 - cz) - gz * 0.45; ctx.translate(gx, gy); ctx.scale(-1, 1); ctx.globalCompositeOperation = 'lighter'; PC.put(ctx, PC.flat('n', `rgb(${BLUE})`, 26), gz); PC.put(ctx, PC.rim('n', 'rgb(200,230,255)', 12, 10), gz); PC.put(ctx, PC.rim('n', 'rgb(200,230,255)', -12, -8), gz); ctx.restore();
    stand(ctx, F, cz, 'n', 'w', -0.35, 4.4, 1.75, { t, flip: true, rim: 1, dark: 0.35, scarf: 1, wind: 0.9, dir: 1, glow: 0.25 });
    const d = 3.5 - cz, ks = 0.95 * F.S(d); ctx.save(); ctx.translate(F.X(0.62, d), F.Y(d)); ctx.rotate(1.42); piece(ctx, 'k', 'b', 0, -ks * 0.1, ks, { rim: 0.8, dark: 0.35, shadow: 0.5 }); ctx.restore();
    fog(ctx, t * 0.7, '110,150,220', 0.22); motes(ctx, t, BLUE, 30, 0.5); ctx.restore(); flash(ctx, 1 - seg(t, ev.end, ev.end + 0.6), '0,0,0');
  }

  // ---------- captions ----------
  function captions(ctx, t) {
    for (const c of S.captions) { if (t < c.t || t > c.end) continue; const k = out3(seg(t, c.t, c.t + 0.35)), a = k * (1 - seg(t, c.end - 0.3, c.end)), size = c.hero ? 82 : 72;
      ctx.save(); ctx.globalAlpha = a; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${size}px Heebo`; const y = 330, s = 1.12 - 0.12 * k + 0.02 * seg(t, c.t, c.end); ctx.translate(W / 2, y); ctx.scale(s, s);
      ctx.shadowColor = c.hero ? `rgba(${BLUE},.95)` : 'rgba(0,0,0,.9)'; ctx.shadowBlur = c.hero ? 42 : 22; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(3,6,16,.85)'; ctx.lineWidth = 10; ctx.strokeText(c.text, 0, 0); ctx.fillStyle = '#fff'; ctx.fillText(c.text, 0, 0); ctx.restore(); }
  }
  const scene = (t) => (t < ev.close ? board : t < ev.leapCut ? sClose : t < ev.grief ? board : t < ev.march ? sGrief : t < ev.drop ? sMarch : t < ev.check ? sDrop : t < ev.end ? board : sEnd);
  let bl;
  function bloom(ctx, a) { // only the bright parts glow
    const c = ctx.canvas, w = c.width >> 3, hh = c.height >> 3; if (!bl || bl.width !== w) { bl = document.createElement('canvas'); bl.width = w; bl.height = hh; }
    const q = bl.getContext('2d'); q.globalCompositeOperation = 'copy'; q.filter = `brightness(.8) contrast(1.9) blur(${Math.max(1, w / 45)}px)`; q.drawImage(c, 0, 0, w, hh); q.filter = 'none';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bl, 0, 0, W, H); ctx.restore();
  }
  // fast moments are drawn as several sub-frames: real motion blur
  const FAST = [[ev.push - 0.35, ev.push], [ev.queen - 0.32, ev.queen], [ev.leap, ev.land], [ev.lunge, ev.hit], [ev.mate, ev.mate + 0.45]];
  Studio.film({
    async init() { await Studio.loadFont('Heebo', 'assets/heebo-900.woff2', '900'); makeFog(); },
    draw(ctx, t) {
      const f = scene(t), n = FAST.some(([a, b]) => t > a && t < b) ? 3 : 1;
      for (let i = 0; i < n; i++) { ctx.save(); ctx.globalAlpha = 1; if (i) { const o = G.scratch('mb', ctx.canvas.width, ctx.canvas.height), q = o.getContext('2d'); q.setTransform(ctx.getTransform()); q.globalAlpha = 1; f(q, t - i * 0.009); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1 / (i + 1); ctx.drawImage(o, 0, 0); } else f(ctx, t); ctx.restore(); }
      bloom(ctx, 0.42); captions(ctx, t);
    },
    post: { paper: 0, vignette: 0.42, grain: 0.05, bloom: 0 }, fadeOut: 1.0,
  });
})();
