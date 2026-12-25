// Original chess piece artwork, drawn as vector paths in a 100x100 box and cached as shaded sprites.
(function () {
  const B = 'M22 95 L22 88 Q22 82 28 82 L72 82 Q78 82 78 88 L78 95 Z ';
  const PATH = {
    p: B + 'M31 82 C36 70 41 62 42 52 L34 52 Q31 48 34 45 L40 44 A15.5 15.5 0 1 1 60 44 L66 45 Q69 48 66 52 L58 52 C59 62 64 70 69 82 Z',
    r: B + 'M31 82 L35 42 L27 36 L27 15 L38 15 L38 22 L45 22 L45 15 L55 15 L55 22 L62 22 L62 15 L73 15 L73 36 L65 42 L69 82 Z',
    b: B + 'M33 82 C37 72 41 66 42 60 L35 60 Q32 56 35 53 L41 52 C30 42 33 28 46 17 A6 6 0 1 1 54 17 C58 21 61 25 63 29 L53 40 L57 43 L66 34 C68 42 65 48 59 52 L65 53 Q68 56 65 60 L58 60 C59 66 63 72 67 82 Z',
    q: B + 'M30 82 L17 36 A6 6 0 1 1 25 34 L35 52 L35 25 A6 6 0 1 1 43 24 L50 49 L57 24 A6 6 0 1 1 65 25 L65 52 L75 34 A6 6 0 1 1 83 36 L70 82 Z',
    k: B + 'M32 82 C22 68 13 56 20 43 C26 33 38 34 46 40 L46 29 L36 29 L36 20 L46 20 L46 9 L54 9 L54 20 L64 20 L64 29 L54 29 L54 40 C62 34 74 33 80 43 C87 56 78 68 68 82 Z',
    n: B + 'M30 82 C30 66 46 60 48 47 C41 48 37 53 29 57 C24 59 18 57 16 51 C14 46 18 42 21 37 C24 31 26 27 33 22 L33 8 L45 17 C68 17 81 40 76 82 Z',
  };
  const N = 640, PAD = 60, K = (N - 2 * PAD) / 100; // sprite pixels, margin, scale
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
  const cache = new Map();
  const TONE = { w: ['#ffffff', '#c9cbd6', '#6f7284', '#17181f'], b: ['#7b7d88', '#474952', '#1f2026', '#050507'] };

  function shaded(type, side) {
    const c = cv(N), x = c.getContext('2d'), p = new Path2D(PATH[type]), T = TONE[side];
    x.translate(PAD, PAD); x.scale(K, K); x.lineJoin = 'round';
    // thickness: the shape stacked down-right
    for (let i = 5; i > 0; i--) { x.save(); x.translate(i * 0.7, i * 0.45); x.fillStyle = T[2]; x.strokeStyle = T[3]; x.lineWidth = 4; x.stroke(p); x.fill(p); x.restore(); }
    x.strokeStyle = T[3]; x.lineWidth = 4.5; x.stroke(p);
    const g = x.createLinearGradient(15, 5, 85, 95); g.addColorStop(0, T[0]); g.addColorStop(0.5, T[1]); g.addColorStop(1, T[2]);
    x.fillStyle = g; x.fill(p);
    x.save(); x.clip(p);
    x.filter = 'blur(9px)'; x.strokeStyle = side === 'w' ? 'rgba(40,42,60,.75)' : 'rgba(0,0,0,.8)'; x.lineWidth = 7; x.save(); x.translate(-3, -3); x.stroke(p); x.restore();
    x.filter = 'blur(3px)'; x.strokeStyle = side === 'w' ? 'rgba(255,255,255,.95)' : 'rgba(190,195,215,.55)'; x.lineWidth = 3; x.save(); x.translate(1.6, 1.6); x.stroke(p); x.restore();
    x.filter = 'none';
    x.fillStyle = side === 'w' ? 'rgba(30,32,48,.35)' : 'rgba(0,0,0,.5)'; x.fillRect(20, 81, 60, 2.2);
    if (type === 'n') { // eye, nostril, jaw and mane
      x.fillStyle = T[3]; x.beginPath(); x.ellipse(37, 32, 3.6, 2.6, -0.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(22, 49, 1.8, 1.2, -0.6, 0, 7); x.fill();
      x.strokeStyle = 'rgba(20,20,32,.45)'; x.lineWidth = 1.8;
      for (const q of ['M52 22 C66 28 71 48 69 78', 'M50 30 C60 36 63 50 61 64', 'M48 47 C52 43 53 39 52 35']) x.stroke(new Path2D(q));
    }
    if (type === 'k') { x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2.5; x.stroke(new Path2D('M36 74 C26 62 24 54 28 48 C34 41 44 46 48 56 L48 74 Z M64 74 C74 62 76 54 72 48 C66 41 56 46 52 56 L52 74 Z')); }
    x.restore();
    return c;
  }
  function flat(type, color, blur) { // silhouette in one colour, optionally blurred: glows, ghosts, shadows
    const c = cv(N), x = c.getContext('2d');
    x.filter = blur ? `blur(${blur}px)` : 'none';
    x.translate(PAD, PAD); x.scale(K, K); x.fillStyle = color; x.strokeStyle = color; x.lineWidth = 4; x.lineJoin = 'round';
    const p = new Path2D(PATH[type]); x.stroke(p); x.fill(p);
    return c;
  }
  const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  const PC = {
    N, PATH,
    sprite: (type, side) => memo(type + side, () => shaded(type, side)),
    flat: (type, color, blur = 0) => memo(type + color + blur, () => flat(type, color, blur)),
    // rim light: silhouette minus itself shifted
    rim: (type, color, dx, dy) => memo(['rim', type, color, dx, dy].join(), () => {
      const c = cv(N), x = c.getContext('2d'); x.drawImage(flat(type, color, 0), 0, 0);
      x.globalCompositeOperation = 'destination-out'; x.filter = 'blur(5px)'; x.drawImage(flat(type, '#000', 0), dx, dy); return c;
    }),
    // draw a sprite canvas so that the 100-unit box is `size` wide, box centre at 0,0
    put(ctx, c, size) { const s = size / 100 / K * N; ctx.drawImage(c, -s / 2, -s / 2, s, s); },
  };
  globalThis.PC = PC;
})();
