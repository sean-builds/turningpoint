/* =========================================================================
   TURNING POINT — terrain
   Six environment themes. Each mission seeds a generator that paints a
   layered ground canvas once, then scatters props that carry collision,
   line-of-sight and cover information for the AI.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* ===================================================================== */
  /*  THEME DEFINITIONS                                                    */
  /* ===================================================================== */
  const THEMES = {
    normandy: {
      name: 'NORMANDY / WESTERN EUROPE',
      ground: { base: '#5c6b3c', alt: '#6d7a48', dirt: '#6b5c3c', dark: '#44502e' },
      roadColour: '#7a6b4c',
      surface: 'dirt',
      ambientTint: 'rgba(180,190,150,0.05)',
      props: [
        { type: 'hedgerow', weight: 16 },
        { type: 'tree', weight: 14 },
        { type: 'bush', weight: 18 },
        { type: 'sandbags', weight: 8 },
        { type: 'crate', weight: 6 },
        { type: 'haystack', weight: 5 },
        { type: 'fence', weight: 6 },
        { type: 'rock', weight: 4 },
        { type: 'building', weight: 4 },
        { type: 'hedgehog', weight: 3 }
      ],
      density: 1.0
    },

    stalingrad: {
      name: 'STALINGRAD / EASTERN EUROPE',
      ground: { base: '#5d5b55', alt: '#6b6862', dirt: '#4e4a44', dark: '#403d38' },
      roadColour: '#63605a',
      surface: 'stone',
      snow: 0.55,
      ambientTint: 'rgba(180,200,220,0.07)',
      props: [
        { type: 'ruinwall', weight: 20 },
        { type: 'rubble', weight: 22 },
        { type: 'building', weight: 12 },
        { type: 'barrel', weight: 6 },
        { type: 'crate', weight: 7 },
        { type: 'tankTrap', weight: 5 },
        { type: 'sandbags', weight: 8 },
        { type: 'wreck', weight: 4 }
      ],
      density: 1.15
    },

    forest: {
      name: 'EASTERN FRONT FOREST',
      ground: { base: '#424c33', alt: '#4e5a3b', dirt: '#584a34', dark: '#333c28' },
      roadColour: '#6a5a40',
      surface: 'dirt',
      snow: 0.4,
      ambientTint: 'rgba(150,175,150,0.07)',
      props: [
        { type: 'pine', weight: 34 },
        { type: 'bush', weight: 16 },
        { type: 'log', weight: 10 },
        { type: 'rock', weight: 8 },
        { type: 'sandbags', weight: 7 },
        { type: 'crate', weight: 4 },
        { type: 'fence', weight: 4 }
      ],
      density: 1.25
    },

    africa: {
      name: 'NORTH AFRICA',
      ground: { base: '#bda36a', alt: '#cbb47e', dirt: '#a68c58', dark: '#95784b' },
      roadColour: '#a9905d',
      surface: 'sand',
      ambientTint: 'rgba(255,225,160,0.09)',
      props: [
        { type: 'rock', weight: 26 },
        { type: 'drybush', weight: 18 },
        { type: 'sandbags', weight: 12 },
        { type: 'crate', weight: 8 },
        { type: 'ruinwall', weight: 10 },
        { type: 'barrel', weight: 6 },
        { type: 'hedgehog', weight: 5 },
        { type: 'wreck', weight: 4 }
      ],
      density: 0.85
    },

    pacific: {
      name: 'PACIFIC',
      ground: { base: '#3f5730', alt: '#4c6739', dirt: '#6f6244', dark: '#2f4325' },
      roadColour: '#8a7c58',
      surface: 'dirt',
      ambientTint: 'rgba(160,210,150,0.08)',
      props: [
        { type: 'palm', weight: 26 },
        { type: 'jungle', weight: 26 },
        { type: 'rock', weight: 8 },
        { type: 'bunker', weight: 5 },
        { type: 'crate', weight: 6 },
        { type: 'log', weight: 8 },
        { type: 'sandbags', weight: 8 }
      ],
      density: 1.3
    },

    city: {
      name: 'CENTRAL EUROPEAN CITY',
      ground: { base: '#6a655d', alt: '#767065', dirt: '#5a554e', dark: '#4d4942' },
      roadColour: '#5f5b54',
      surface: 'stone',
      ambientTint: 'rgba(200,200,210,0.05)',
      props: [
        { type: 'building', weight: 24 },
        { type: 'ruinwall', weight: 18 },
        { type: 'rubble', weight: 16 },
        { type: 'barricade', weight: 10 },
        { type: 'wreck', weight: 6 },
        { type: 'crate', weight: 6 },
        { type: 'sandbags', weight: 8 },
        { type: 'barrel', weight: 5 }
      ],
      density: 1.1
    }
  };

  TP.THEMES = THEMES;

  /* ===================================================================== */
  /*  PROP ARTWORK                                                         */
  /*  Baked once per (type, variant) and blitted thereafter.               */
  /* ===================================================================== */
  const propCache = new Map();
  const SS = 2;

  function bakeProp(key, w, h, draw) {
    let c = propCache.get(key);
    if (c) return c;
    c = U.makeCanvas(w * SS, h * SS);
    const ctx = c.getContext('2d');
    ctx.scale(SS, SS);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.translate(w / 2, h / 2);
    draw(ctx, U.makeRng(U.hashString(key)));
    c.cw = w; c.ch = h;
    propCache.set(key, c);
    return c;
  }

  function rr(ctx, x, y, w, h, r) { TP.sprites.roundRect(ctx, x, y, w, h, r); }
  function ell(ctx, x, y, rx, ry, rot) { TP.sprites.ellipse(ctx, x, y, rx, ry, rot); }

  /* ---- foliage --------------------------------------------------------- */
  function drawCanopy(ctx, rng, radius, cols, lobes) {
    // trunk shadow beneath
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ell(ctx, radius * 0.14, radius * 0.20, radius * 0.94, radius * 0.86);
    ctx.fill();

    // clustered lobes give an organic outline instead of a circle
    const n = lobes || 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * U.TAU + rng.range(-0.3, 0.3);
      const d = radius * rng.range(0.24, 0.46);
      const r = radius * rng.range(0.48, 0.68);
      const g = ctx.createRadialGradient(
        Math.cos(a) * d - r * 0.3, Math.sin(a) * d - r * 0.34, r * 0.1,
        Math.cos(a) * d, Math.sin(a) * d, r);
      g.addColorStop(0, cols[0]);
      g.addColorStop(0.55, cols[1]);
      g.addColorStop(1, cols[2]);
      ctx.fillStyle = g;
      ell(ctx, Math.cos(a) * d, Math.sin(a) * d, r, r * rng.range(0.85, 1.05));
      ctx.fill();
    }
    // centre mass
    const g2 = ctx.createRadialGradient(-radius * 0.28, -radius * 0.32, radius * 0.1, 0, 0, radius * 0.8);
    g2.addColorStop(0, cols[0]);
    g2.addColorStop(0.6, cols[1]);
    g2.addColorStop(1, cols[2]);
    ctx.fillStyle = g2;
    ell(ctx, 0, 0, radius * 0.74, radius * 0.70);
    ctx.fill();

    // leaf speckle
    for (let i = 0; i < 26; i++) {
      const a = rng.range(0, U.TAU), d = rng.range(0, radius * 0.88);
      ctx.fillStyle = U.rgba(rng.chance(0.5) ? cols[0] : cols[2], rng.range(0.2, 0.5));
      ell(ctx, Math.cos(a) * d, Math.sin(a) * d, rng.range(1.5, 4), rng.range(1.5, 3.4));
      ctx.fill();
    }
  }

  const PROP_ART = {
    tree(ctx, rng, size) {
      drawCanopy(ctx, rng, size / 2, ['#6f8a45', '#4f6a30', '#33471f'], 7);
    },
    pine(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ell(ctx, r * 0.16, r * 0.22, r * 0.92, r * 0.86);
      ctx.fill();
      // conical crown reads as concentric rings of needles from above
      const cols = ['#3f5c2e', '#31491f', '#243716'];
      for (let ring = 0; ring < 3; ring++) {
        const rr2 = r * (1 - ring * 0.26);
        ctx.fillStyle = cols[ring];
        ctx.beginPath();
        const spikes = 11;
        for (let i = 0; i < spikes * 2; i++) {
          const a = (i / (spikes * 2)) * U.TAU;
          const rad = i % 2 === 0 ? rr2 : rr2 * 0.62;
          ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.95);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#5a4326';
      ell(ctx, 0, 0, r * 0.11, r * 0.11);
      ctx.fill();
    },
    palm(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ell(ctx, r * 0.2, r * 0.26, r * 0.8, r * 0.7);
      ctx.fill();
      const fronds = 9;
      for (let i = 0; i < fronds; i++) {
        const a = (i / fronds) * U.TAU + rng.range(-0.12, 0.12);
        const len = r * rng.range(0.78, 1.0);
        ctx.save();
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, len, 0);
        g.addColorStop(0, '#4e6b2c');
        g.addColorStop(1, '#2f451a');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, -len * 0.20, len, -len * 0.04);
        ctx.quadraticCurveTo(len * 0.5, len * 0.03, 0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(len * 0.5, len * 0.20, len, len * 0.04);
        ctx.quadraticCurveTo(len * 0.5, -len * 0.03, 0, 0);
        ctx.closePath();
        ctx.fillStyle = U.rgba('#3c5722', 0.9);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#6b5334';
      ell(ctx, 0, 0, r * 0.13, r * 0.13);
      ctx.fill();
      ctx.fillStyle = '#4a3823';
      ell(ctx, -r * 0.03, -r * 0.03, r * 0.08, r * 0.08);
      ctx.fill();
    },
    jungle(ctx, rng, size) {
      drawCanopy(ctx, rng, size / 2, ['#5e8038', '#3c5a24', '#233a15'], 9);
    },
    bush(ctx, rng, size) {
      drawCanopy(ctx, rng, size / 2, ['#6b8440', '#4c6529', '#33461c'], 6);
    },
    drybush(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ell(ctx, r * 0.14, r * 0.18, r * 0.8, r * 0.66); ctx.fill();
      ctx.strokeStyle = '#8f7c4a';
      for (let i = 0; i < 22; i++) {
        const a = rng.range(0, U.TAU);
        const len = r * rng.range(0.4, 0.95);
        ctx.lineWidth = rng.range(0.8, 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(Math.cos(a) * len * 0.5 + rng.range(-4, 4),
                             Math.sin(a) * len * 0.5 + rng.range(-4, 4),
                             Math.cos(a) * len, Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(150,132,80,0.5)';
      ell(ctx, 0, 0, r * 0.4, r * 0.36); ctx.fill();
    },

    /* ---- structures ---------------------------------------------------- */
    sandbags(ctx, rng, size, len) {
      const L = len || size;
      const H = 20;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      rr(ctx, -L / 2 + 3, -H / 2 + 4, L, H, 7); ctx.fill();
      // two staggered courses of bags
      for (let row = 0; row < 2; row++) {
        const yy = -H / 2 + 5 + row * 8;
        for (let x = -L / 2 + 6; x < L / 2 - 2; x += 13) {
          const off = row % 2 ? 6 : 0;
          const bx = x + off;
          if (bx > L / 2 - 6) continue;
          const g = ctx.createLinearGradient(0, yy - 6, 0, yy + 6);
          g.addColorStop(0, '#a89a6e');
          g.addColorStop(0.5, '#8d8058');
          g.addColorStop(1, '#635a3c');
          ctx.fillStyle = g;
          ell(ctx, bx, yy, 7.4, 5.6, rng.range(-0.12, 0.12));
          ctx.fill();
          ctx.strokeStyle = 'rgba(30,26,18,0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.strokeStyle = 'rgba(60,52,34,0.4)';
          ctx.beginPath();
          ctx.moveTo(bx - 5, yy); ctx.lineTo(bx + 5, yy);
          ctx.stroke();
        }
      }
    },
    crate(ctx, rng, size) {
      const s = size;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      rr(ctx, -s / 2 + 3, -s / 2 + 4, s, s, 3); ctx.fill();
      const g = ctx.createLinearGradient(0, -s / 2, 0, s / 2);
      g.addColorStop(0, '#9a7440');
      g.addColorStop(0.5, '#7d5c30');
      g.addColorStop(1, '#553d1f');
      rr(ctx, -s / 2, -s / 2, s, s, 3);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(30,22,12,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
      // plank lines and corner brackets
      ctx.strokeStyle = 'rgba(50,36,18,0.6)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-s / 2 + 2, -s / 6); ctx.lineTo(s / 2 - 2, -s / 6);
      ctx.moveTo(-s / 2 + 2, s / 6);  ctx.lineTo(s / 2 - 2, s / 6);
      ctx.stroke();
      ctx.fillStyle = 'rgba(70,66,58,0.85)';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c) => {
        rr(ctx, c[0] * (s / 2 - 5) - 2.5, c[1] * (s / 2 - 5) - 2.5, 5, 5, 1);
        ctx.fill();
      });
    },
    barrel(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ell(ctx, r * 0.2, r * 0.24, r, r); ctx.fill();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.34, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#7d6a4a');
      g.addColorStop(0.6, '#5c4d34');
      g.addColorStop(1, '#3a3021');
      ctx.fillStyle = g;
      ell(ctx, 0, 0, r, r); ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,10,0.7)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.strokeStyle = 'rgba(140,124,90,0.5)'; ctx.lineWidth = 1.6;
      ell(ctx, 0, 0, r * 0.66, r * 0.66); ctx.stroke();
      ctx.fillStyle = 'rgba(30,26,18,0.55)';
      ell(ctx, 0, 0, r * 0.2, r * 0.2); ctx.fill();
    },
    rock(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ell(ctx, r * 0.18, r * 0.2, r * 0.95, r * 0.8); ctx.fill();
      // faceted boulder
      const pts = [];
      const n = rng.int(6, 8);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * U.TAU;
        const d = r * rng.range(0.68, 1.0);
        pts.push([Math.cos(a) * d, Math.sin(a) * d * 0.9]);
      }
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.closePath();
      const g = ctx.createLinearGradient(-r, -r, r * 0.4, r);
      g.addColorStop(0, '#9d9a91');
      g.addColorStop(0.5, '#7b7870');
      g.addColorStop(1, '#4f4d47');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(28,26,22,0.7)'; ctx.lineWidth = 1.3; ctx.stroke();
      // facet lines
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[0][0] * 0.5, pts[0][1] * 0.5);
      ctx.lineTo(pts[2 % n][0] * 0.75, pts[2 % n][1] * 0.75);
      ctx.moveTo(pts[1 % n][0] * 0.6, pts[1 % n][1] * 0.6);
      ctx.lineTo(pts[4 % n][0] * 0.7, pts[4 % n][1] * 0.7);
      ctx.stroke();
    },
    rubble(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ell(ctx, r * 0.14, r * 0.18, r * 0.95, r * 0.8); ctx.fill();
      for (let i = 0; i < 16; i++) {
        const a = rng.range(0, U.TAU), d = rng.range(0, r * 0.85);
        const w = rng.range(4, 12), h = rng.range(3, 8);
        ctx.save();
        ctx.translate(Math.cos(a) * d, Math.sin(a) * d * 0.85);
        ctx.rotate(rng.range(0, U.TAU));
        const tone = rng.range(0.5, 1);
        ctx.fillStyle = U.mixHex('#3f3c37', '#a5a09a', tone);
        rr(ctx, -w / 2, -h / 2, w, h, 1.5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,16,0.5)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.restore();
      }
      // exposed reinforcing bar
      ctx.strokeStyle = '#6b5a3a'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        const a = rng.range(0, U.TAU);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
        ctx.quadraticCurveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.5,
                             Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.3);
        ctx.stroke();
      }
    },
    ruinwall(ctx, rng, size, len) {
      const L = len || size, H = 22;
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      rr(ctx, -L / 2 + 4, -H / 2 + 5, L, H, 2); ctx.fill();
      // broken-topped masonry
      ctx.beginPath();
      ctx.moveTo(-L / 2, -H / 2);
      let x = -L / 2;
      while (x < L / 2) {
        const step = rng.range(8, 20);
        const notch = rng.range(-4, 4);
        ctx.lineTo(Math.min(x + step, L / 2), -H / 2 + notch);
        x += step;
      }
      ctx.lineTo(L / 2, H / 2);
      ctx.lineTo(-L / 2, H / 2);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
      g.addColorStop(0, '#a39c90');
      g.addColorStop(0.5, '#847d72');
      g.addColorStop(1, '#544f47');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(24,22,18,0.7)'; ctx.lineWidth = 1.3; ctx.stroke();
      // brick courses
      ctx.strokeStyle = 'rgba(40,36,30,0.35)'; ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let y = -H / 2 + 6; y < H / 2; y += 6) {
        ctx.moveTo(-L / 2 + 1, y); ctx.lineTo(L / 2 - 1, y);
      }
      for (let bx = -L / 2 + 9; bx < L / 2; bx += 13) {
        ctx.moveTo(bx, -H / 2 + 3); ctx.lineTo(bx, H / 2);
      }
      ctx.stroke();
    },
    /* A pitched tiled roof seen from above: two slopes meeting at a ridge,
       with eaves shadow, chimney and shell damage. */
    building(ctx, rng, size, w, h) {
      const W = w || size, H = h || size;
      const tile = rng.chance(0.55) ? '#8a4a34' : '#6a5d4c';   // terracotta or slate
      const tileDark = U.shade(tile, -0.42);
      const tileLight = U.shade(tile, 0.24);

      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      rr(ctx, -W / 2 + 7, -H / 2 + 8, W, H, 3); ctx.fill();

      // wall band visible under the eaves
      rr(ctx, -W / 2 - 3, -H / 2 - 3, W + 6, H + 6, 3);
      ctx.fillStyle = '#6e6659'; ctx.fill();
      ctx.strokeStyle = 'rgba(16,14,12,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();

      // roof: ridge runs along the longer axis
      const ridgeH = W >= H;
      ctx.save();
      rr(ctx, -W / 2, -H / 2, W, H, 2);
      ctx.clip();

      if (ridgeH) {
        let g1 = ctx.createLinearGradient(0, -H / 2, 0, 0);
        g1.addColorStop(0, tileDark); g1.addColorStop(1, tileLight);
        ctx.fillStyle = g1; ctx.fillRect(-W / 2, -H / 2, W, H / 2);
        let g2 = ctx.createLinearGradient(0, 0, 0, H / 2);
        g2.addColorStop(0, tile); g2.addColorStop(1, tileDark);
        ctx.fillStyle = g2; ctx.fillRect(-W / 2, 0, W, H / 2);
      } else {
        let g1 = ctx.createLinearGradient(-W / 2, 0, 0, 0);
        g1.addColorStop(0, tileDark); g1.addColorStop(1, tileLight);
        ctx.fillStyle = g1; ctx.fillRect(-W / 2, -H / 2, W / 2, H);
        let g2 = ctx.createLinearGradient(0, 0, W / 2, 0);
        g2.addColorStop(0, tile); g2.addColorStop(1, tileDark);
        ctx.fillStyle = g2; ctx.fillRect(0, -H / 2, W / 2, H);
      }

      // tile courses running parallel to the ridge
      ctx.strokeStyle = 'rgba(30,22,18,0.30)'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (ridgeH) {
        for (let y = -H / 2 + 5; y < H / 2; y += 6) { ctx.moveTo(-W / 2, y); ctx.lineTo(W / 2, y); }
      } else {
        for (let bx = -W / 2 + 5; bx < W / 2; bx += 6) { ctx.moveTo(bx, -H / 2); ctx.lineTo(bx, H / 2); }
      }
      ctx.stroke();

      // shell damage: a hole with dark interior and broken tile edge
      if (rng.chance(0.62)) {
        const hx = rng.range(-W * 0.26, W * 0.26), hy = rng.range(-H * 0.26, H * 0.26);
        const hr = rng.range(9, Math.min(20, Math.min(W, H) * 0.22));
        ctx.beginPath();
        for (let a = 0; a < U.TAU; a += 0.6) {
          const rad = hr * rng.range(0.75, 1.25);
          ctx.lineTo(hx + Math.cos(a) * rad, hy + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fillStyle = '#171512'; ctx.fill();
        ctx.strokeStyle = U.rgba(tileLight, 0.7); ctx.lineWidth = 2; ctx.stroke();
        // exposed rafters
        ctx.strokeStyle = 'rgba(120,96,60,0.8)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(hx - hr, hy - hr * 0.3); ctx.lineTo(hx + hr, hy + hr * 0.2);
        ctx.moveTo(hx - hr * 0.6, hy + hr * 0.6); ctx.lineTo(hx + hr * 0.8, hy - hr * 0.5);
        ctx.stroke();
      }
      ctx.restore();

      // ridge cap
      ctx.strokeStyle = U.rgba(tileLight, 0.55); ctx.lineWidth = 4;
      ctx.beginPath();
      if (ridgeH) { ctx.moveTo(-W / 2 + 4, 0); ctx.lineTo(W / 2 - 4, 0); }
      else { ctx.moveTo(0, -H / 2 + 4); ctx.lineTo(0, H / 2 - 4); }
      ctx.stroke();

      // eaves shadow inside the roof edge
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 5;
      rr(ctx, -W / 2 + 2.5, -H / 2 + 2.5, W - 5, H - 5, 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(14,12,10,0.85)'; ctx.lineWidth = 1.8;
      rr(ctx, -W / 2, -H / 2, W, H, 2); ctx.stroke();

      // chimney with its own cast shadow
      const cx2 = ridgeH ? rng.range(-W * 0.3, W * 0.3) : 0;
      const cy2 = ridgeH ? 0 : rng.range(-H * 0.3, H * 0.3);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      rr(ctx, cx2 - 5 + 4, cy2 - 6 + 5, 11, 13, 2); ctx.fill();
      ctx.fillStyle = '#7a6a5a';
      rr(ctx, cx2 - 5, cy2 - 6, 11, 13, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(16,14,12,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#211d19';
      rr(ctx, cx2 - 2.5, cy2 - 3.5, 6, 7, 1.2); ctx.fill();
    },
    bunker(ctx, rng, size, w, h) {
      const W = w || size * 1.5, H = h || size;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      rr(ctx, -W / 2 + 6, -H / 2 + 7, W, H, 6); ctx.fill();
      const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
      g.addColorStop(0, '#8e8b81');
      g.addColorStop(0.45, '#6e6b63');
      g.addColorStop(1, '#454339');
      rr(ctx, -W / 2, -H / 2, W, H, 6);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(16,16,14,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      // embrasure
      ctx.fillStyle = '#15161a';
      rr(ctx, W / 2 - 10, -H * 0.22, 8, H * 0.44, 2); ctx.fill();
      // concrete pours and sandbag skirt
      ctx.strokeStyle = 'rgba(30,28,24,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-W / 2 + 10, -H / 2 + 3); ctx.lineTo(-W / 2 + 10, H / 2 - 3);
      ctx.moveTo(0, -H / 2 + 3); ctx.lineTo(0, H / 2 - 3);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      rr(ctx, -W / 2 + 3, -H / 2 + 3, W - 6, 7, 3); ctx.fill();
    },
    tankTrap(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ell(ctx, r * 0.2, r * 0.24, r * 0.9, r * 0.7); ctx.fill();
      // czech hedgehog: three crossed beams
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI + 0.3;
        ctx.save();
        ctx.rotate(a);
        const g = ctx.createLinearGradient(0, -4, 0, 4);
        g.addColorStop(0, '#8d8a82');
        g.addColorStop(0.5, '#63605a');
        g.addColorStop(1, '#3c3a35');
        ctx.fillStyle = g;
        rr(ctx, -r, -3.4, r * 2, 6.8, 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(18,16,14,0.7)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#4a4842';
      ell(ctx, 0, 0, 5, 5); ctx.fill();
    },
    hedgehog(ctx, rng, size) { PROP_ART.tankTrap(ctx, rng, size); },
    barricade(ctx, rng, size, len) {
      const L = len || size, H = 18;
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      rr(ctx, -L / 2 + 3, -H / 2 + 4, L, H, 3); ctx.fill();
      // piled furniture, timber and paving stones
      for (let i = 0; i < 9; i++) {
        const x = rng.range(-L / 2 + 6, L / 2 - 6);
        const y = rng.range(-H / 2 + 3, H / 2 - 3);
        const w = rng.range(10, 22), h = rng.range(5, 9);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng.range(-0.5, 0.5));
        ctx.fillStyle = rng.chance(0.5) ? '#6d5231' : '#6a665e';
        rr(ctx, -w / 2, -h / 2, w, h, 1.5);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,18,14,0.6)'; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.restore();
      }
    },
    fence(ctx, rng, size, len) {
      const L = len || size;
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-L / 2 + 3, 3); ctx.lineTo(L / 2 + 3, 3); ctx.stroke();
      ctx.strokeStyle = '#6d5636'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-L / 2, -1); ctx.lineTo(L / 2, -1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-L / 2, 3); ctx.lineTo(L / 2, 3); ctx.stroke();
      for (let x = -L / 2; x <= L / 2; x += 22) {
        ctx.fillStyle = '#5b482d';
        rr(ctx, x - 2, -7, 4, 14, 1); ctx.fill();
      }
    },
    haystack(ctx, rng, size) {
      const r = size / 2;
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      ell(ctx, r * 0.18, r * 0.22, r * 0.95, r * 0.85); ctx.fill();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.34, r * 0.1, 0, 0, r);
      g.addColorStop(0, '#d8bd6c');
      g.addColorStop(0.6, '#b09449');
      g.addColorStop(1, '#7a6430');
      ctx.fillStyle = g;
      ell(ctx, 0, 0, r, r * 0.92); ctx.fill();
      ctx.strokeStyle = 'rgba(90,72,32,0.5)'; ctx.lineWidth = 0.9;
      for (let i = 0; i < 20; i++) {
        const a = rng.range(0, U.TAU), d = rng.range(r * 0.2, r * 0.95);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * d * 0.6, Math.sin(a) * d * 0.6);
        ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
        ctx.stroke();
      }
    },
    log(ctx, rng, size, len) {
      const L = len || size;
      ctx.fillStyle = 'rgba(0,0,0,0.30)';
      rr(ctx, -L / 2 + 3, -6, L, 13, 6); ctx.fill();
      const g = ctx.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, '#8a6a42');
      g.addColorStop(0.5, '#6a4f2e');
      g.addColorStop(1, '#42301c');
      rr(ctx, -L / 2, -7, L, 14, 7);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(24,18,10,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#a8875a';
      ell(ctx, -L / 2 + 2, 0, 3, 6.4); ctx.fill();
      ell(ctx, L / 2 - 2, 0, 3, 6.4); ctx.fill();
      ctx.strokeStyle = 'rgba(60,42,22,0.6)'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-L / 2 + 6, -3); ctx.lineTo(L / 2 - 6, -2);
      ctx.moveTo(-L / 2 + 6, 3);  ctx.lineTo(L / 2 - 6, 2);
      ctx.stroke();
    },
    /* Norman bocage: an earth bank under a tangled, unbroken mass of scrub.
       Drawn as one irregular silhouette rather than a row of circles, or it
       reads as a caterpillar from above. */
    hedgerow(ctx, rng, size, len) {
      const L = len || size;
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      rr(ctx, -L / 2 + 4, -13, L, 30, 13); ctx.fill();

      // earth bank showing along the lower edge
      rr(ctx, -L / 2, -15, L, 31, 13);
      const eg = ctx.createLinearGradient(0, -15, 0, 16);
      eg.addColorStop(0, '#4a3f28');
      eg.addColorStop(1, '#2e2718');
      ctx.fillStyle = eg; ctx.fill();

      // one continuous ragged canopy outline
      ctx.beginPath();
      const step = 9;
      ctx.moveTo(-L / 2 + 2, 0);
      for (let x = -L / 2 + 2; x <= L / 2 - 2; x += step) {
        ctx.lineTo(x, -9 + rng.range(-4.5, 3));
      }
      for (let x = L / 2 - 2; x >= -L / 2 + 2; x -= step) {
        ctx.lineTo(x, 9 + rng.range(-3, 4.5));
      }
      ctx.closePath();
      const cg = ctx.createLinearGradient(0, -13, 0, 13);
      cg.addColorStop(0, '#4e6b2e');
      cg.addColorStop(0.4, '#3b5522');
      cg.addColorStop(1, '#243615');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,24,10,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();

      // leaf clumps and gaps worked into the mass
      ctx.save();
      ctx.clip();
      for (let i = 0; i < L / 3; i++) {
        const x = rng.range(-L / 2, L / 2), y = rng.range(-11, 11);
        const r = rng.range(3, 8);
        ctx.fillStyle = U.rgba(rng.chance(0.45) ? '#5f7d38' : '#1d2d11', rng.range(0.25, 0.6));
        ell(ctx, x, y, r, r * rng.range(0.7, 1));
        ctx.fill();
      }
      // dead branches poking through
      ctx.strokeStyle = 'rgba(90,72,44,0.5)'; ctx.lineWidth = 1.1;
      for (let i = 0; i < L / 26; i++) {
        const x = rng.range(-L / 2, L / 2);
        ctx.beginPath();
        ctx.moveTo(x, rng.range(-2, 2));
        ctx.lineTo(x + rng.range(-9, 9), rng.range(-13, 13));
        ctx.stroke();
      }
      ctx.restore();
    },
    wreck(ctx, rng, size, w, h) {
      const W = w || size * 1.6, H = h || size * 0.9;
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      rr(ctx, -W / 2 + 5, -H / 2 + 6, W, H, 5); ctx.fill();
      const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
      g.addColorStop(0, '#4d4a44');
      g.addColorStop(0.5, '#3a3833');
      g.addColorStop(1, '#232220');
      rr(ctx, -W / 2, -H / 2, W, H, 5);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = 'rgba(12,12,10,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      // burnt-out interior
      ctx.fillStyle = 'rgba(16,14,12,0.85)';
      rr(ctx, -W * 0.22, -H * 0.26, W * 0.5, H * 0.52, 4); ctx.fill();
      // scorching and rust
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = U.rgba(rng.chance(0.5) ? '#7a4a22' : '#1a1816', rng.range(0.2, 0.5));
        ell(ctx, rng.range(-W / 2, W / 2), rng.range(-H / 2, H / 2), rng.range(3, 9), rng.range(2, 6));
        ctx.fill();
      }
      // shed track
      ctx.fillStyle = '#2b2926';
      rr(ctx, -W / 2 - 4, H / 2 - 4, W * 0.5, 7, 3); ctx.fill();
    }
  };

  /* Prop templates: art size, collision shape and tactical flags. */
  const PROP_DEFS = {
    tree:      { size: 62, col: { r: 12 }, solid: true, opaque: true, cover: true, tall: true },
    pine:      { size: 56, col: { r: 11 }, solid: true, opaque: true, cover: true, tall: true },
    palm:      { size: 66, col: { r: 10 }, solid: true, opaque: false, cover: true, tall: true },
    jungle:    { size: 58, col: { r: 14 }, solid: false, opaque: false, conceal: 0.55, tall: true },
    bush:      { size: 42, col: { r: 12 }, solid: false, opaque: false, conceal: 0.45, tall: false },
    drybush:   { size: 40, col: { r: 11 }, solid: false, opaque: false, conceal: 0.3, tall: false },
    sandbags:  { size: 78, col: { w: 74, h: 18 }, solid: true, opaque: true, cover: true, low: true, lenVar: [56, 104] },
    crate:     { size: 30, col: { w: 28, h: 28 }, solid: true, opaque: true, cover: true, low: true },
    barrel:    { size: 28, col: { r: 13 }, solid: true, opaque: true, cover: true, low: true },
    rock:      { size: 46, col: { r: 18 }, solid: true, opaque: true, cover: true, low: true },
    rubble:    { size: 66, col: { r: 26 }, solid: true, opaque: false, cover: true, low: true },
    ruinwall:  { size: 110, col: { w: 106, h: 20 }, solid: true, opaque: true, cover: true, lenVar: [70, 170] },
    building:  { size: 130, col: { w: 126, h: 126 }, solid: true, opaque: true, tall: true, sizeVar: [90, 190] },
    bunker:    { size: 96, col: { w: 140, h: 92 }, solid: true, opaque: true, tall: true },
    tankTrap:  { size: 40, col: { r: 17 }, solid: true, opaque: false, cover: true, low: true },
    hedgehog:  { size: 40, col: { r: 17 }, solid: true, opaque: false, cover: true, low: true },
    barricade: { size: 90, col: { w: 86, h: 16 }, solid: true, opaque: true, cover: true, low: true, lenVar: [60, 120] },
    fence:     { size: 90, col: { w: 86, h: 6 }, solid: false, opaque: false, lenVar: [60, 130] },
    haystack:  { size: 52, col: { r: 22 }, solid: true, opaque: true, cover: true, low: true },
    log:       { size: 80, col: { w: 76, h: 14 }, solid: true, opaque: false, cover: true, low: true, lenVar: [56, 110] },
    hedgerow:  { size: 150, col: { w: 146, h: 28 }, solid: true, opaque: true, cover: true, lenVar: [110, 230] },
    wreck:     { size: 70, col: { w: 106, h: 58 }, solid: true, opaque: true, cover: true, low: true }
  };

  TP.PROP_DEFS = PROP_DEFS;

  function propSprite(type, variant, lenOverride, wOverride, hOverride) {
    const def = PROP_DEFS[type];
    const art = PROP_ART[type];
    if (!def || !art) return null;
    const size = def.size;
    const L = lenOverride || size;
    const W = wOverride || Math.max(size, L) + 24;
    const H = hOverride || size + 24;
    const key = type + '|' + variant + '|' + Math.round(L) + '|' + Math.round(W) + '|' + Math.round(H);
    return bakeProp(key, W, H, (ctx, rng) => {
      art(ctx, rng, size, lenOverride || (wOverride ? wOverride - 24 : undefined), hOverride ? hOverride - 24 : undefined);
    });
  }

  /* ===================================================================== */
  /*  SPATIAL GRID                                                         */
  /* ===================================================================== */
  function Grid(w, h, cell) {
    this.cell = cell;
    this.cols = Math.ceil(w / cell);
    this.rows = Math.ceil(h / cell);
    this.buckets = new Array(this.cols * this.rows);
    for (let i = 0; i < this.buckets.length; i++) this.buckets[i] = [];
  }
  Grid.prototype.insert = function (item, x, y, r) {
    const c0 = U.clamp(Math.floor((x - r) / this.cell), 0, this.cols - 1);
    const c1 = U.clamp(Math.floor((x + r) / this.cell), 0, this.cols - 1);
    const r0 = U.clamp(Math.floor((y - r) / this.cell), 0, this.rows - 1);
    const r1 = U.clamp(Math.floor((y + r) / this.cell), 0, this.rows - 1);
    for (let ry = r0; ry <= r1; ry++) {
      for (let cx = c0; cx <= c1; cx++) this.buckets[ry * this.cols + cx].push(item);
    }
  };
  Grid.prototype.query = function (x, y, r, out) {
    out.length = 0;
    const c0 = U.clamp(Math.floor((x - r) / this.cell), 0, this.cols - 1);
    const c1 = U.clamp(Math.floor((x + r) / this.cell), 0, this.cols - 1);
    const r0 = U.clamp(Math.floor((y - r) / this.cell), 0, this.rows - 1);
    const r1 = U.clamp(Math.floor((y + r) / this.cell), 0, this.rows - 1);
    for (let ry = r0; ry <= r1; ry++) {
      for (let cx = c0; cx <= c1; cx++) {
        const b = this.buckets[ry * this.cols + cx];
        for (let i = 0; i < b.length; i++) {
          if (out.indexOf(b[i]) === -1) out.push(b[i]);
        }
      }
    }
    return out;
  };

  /* ===================================================================== */
  /*  GROUND PAINTING                                                      */
  /* ===================================================================== */
  function paintGround(canvas, theme, rng, opts) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const g = theme.ground;

    ctx.fillStyle = g.base;
    ctx.fillRect(0, 0, W, H);

    // broad tonal variation
    for (let i = 0; i < 150; i++) {
      const x = rng.range(0, W), y = rng.range(0, H);
      const r = rng.range(120, 420);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rng.chance(0.5) ? g.alt : g.dark;
      grad.addColorStop(0, U.rgba(col, rng.range(0.12, 0.30)));
      grad.addColorStop(1, U.rgba(col, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.fill();
    }

    // worn earth patches
    for (let i = 0; i < 90; i++) {
      const x = rng.range(0, W), y = rng.range(0, H);
      const r = rng.range(40, 160);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, U.rgba(g.dirt, rng.range(0.25, 0.5)));
      grad.addColorStop(1, U.rgba(g.dirt, 0));
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.fill();
    }

    // tracks and roads
    const roads = rng.int(2, 4);
    for (let i = 0; i < roads; i++) {
      const horizontal = rng.chance(0.5);
      const width = rng.range(34, 58);
      ctx.save();
      ctx.strokeStyle = U.rgba(theme.roadColour, 0.55);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (horizontal) {
        let y = rng.range(H * 0.12, H * 0.88);
        ctx.moveTo(-40, y);
        for (let x = 0; x <= W + 40; x += 220) {
          y += rng.range(-70, 70);
          ctx.lineTo(x, U.clamp(y, 40, H - 40));
        }
      } else {
        let x = rng.range(W * 0.12, W * 0.88);
        ctx.moveTo(x, -40);
        for (let y = 0; y <= H + 40; y += 220) {
          x += rng.range(-70, 70);
          ctx.lineTo(U.clamp(x, 40, W - 40), y);
        }
      }
      ctx.stroke();
      // rutted centre
      ctx.strokeStyle = U.rgba(g.dirt, 0.4);
      ctx.lineWidth = width * 0.28;
      ctx.stroke();
      ctx.restore();
    }

    // fine speckle — grass tufts, gravel, cracked earth
    const speckle = Math.floor((W * H) / 5200);
    for (let i = 0; i < speckle; i++) {
      const x = rng.range(0, W), y = rng.range(0, H);
      const t = rng.range(0, 1);
      ctx.fillStyle = U.rgba(t < 0.5 ? g.alt : g.dark, rng.range(0.15, 0.45));
      const s = rng.range(1.5, 4.5);
      ctx.fillRect(x, y, s, s * rng.range(0.5, 1.4));
    }

    // shell craters — irregular and low-contrast so they read as ground
    // damage rather than as a stamped pattern of rings
    const craters = Math.floor((W * H) / 90000);
    for (let i = 0; i < craters; i++) {
      const x = rng.range(0, W), y = rng.range(0, H);
      const r = rng.range(14, 40);
      const squash = rng.range(0.7, 1.0);
      const rot = rng.range(0, U.TAU);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(1, squash);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, 'rgba(28,22,14,0.30)');
      grad.addColorStop(0.5, U.rgba(g.dirt, 0.26));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      // ragged rim instead of a perfect circle
      ctx.beginPath();
      for (let a = 0; a < U.TAU; a += 0.5) {
        const rad = r * rng.range(0.82, 1.12);
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // snow cover — a dusting that lets the ground read through, not a
    // white blanket that erases the terrain underneath
    const snowAmt = opts.snow !== undefined ? opts.snow : (theme.snow || 0);
    if (snowAmt > 0) {
      ctx.save();
      ctx.globalAlpha = U.clamp(snowAmt, 0, 1) * 0.62;
      const blobs = Math.floor((W * H) / 26000);
      for (let i = 0; i < blobs; i++) {
        const x = rng.range(0, W), y = rng.range(0, H);
        const r = rng.range(40, 170);
        const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, 'rgba(232,238,244,0.46)');
        grad.addColorStop(0.55, 'rgba(220,229,238,0.20)');
        grad.addColorStop(1, 'rgba(220,229,238,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.fill();
      }
      // wind-drifted streaks catching the light
      ctx.globalAlpha = U.clamp(snowAmt, 0, 1) * 0.35;
      for (let i = 0; i < blobs * 0.5; i++) {
        const x = rng.range(0, W), y = rng.range(0, H);
        ctx.fillStyle = 'rgba(244,249,255,0.5)';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rng.range(-0.4, 0.4));
        ctx.fillRect(0, 0, rng.range(30, 120), rng.range(3, 9));
        ctx.restore();
      }
      ctx.restore();
    }

    // beach strip for landing missions
    if (opts.beach) {
      const bw = W * 0.20;
      const grad = ctx.createLinearGradient(0, 0, bw, 0);
      grad.addColorStop(0, '#b9a67a');
      grad.addColorStop(0.72, '#c4b183');
      grad.addColorStop(1, 'rgba(196,177,131,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, bw, H);
      // surf line
      const sg = ctx.createLinearGradient(0, 0, 90, 0);
      sg.addColorStop(0, 'rgba(120,150,160,0.85)');
      sg.addColorStop(0.5, 'rgba(190,215,220,0.45)');
      sg.addColorStop(1, 'rgba(190,215,220,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, 90, H);
      for (let i = 0; i < 200; i++) {
        ctx.fillStyle = U.rgba('#e8dcc0', rng.range(0.1, 0.3));
        const s = rng.range(1.5, 4);
        ctx.fillRect(rng.range(0, bw), rng.range(0, H), s, s);
      }
    }
  }

  /* ===================================================================== */
  /*  WORLD GENERATION                                                     */
  /* ===================================================================== */
  function Terrain(mission) {
    const themeId = mission.theme;
    const theme = THEMES[themeId] || THEMES.normandy;
    const seed = U.hashString(mission.id + '|' + (mission.seed || 1));
    const rng = U.makeRng(seed);

    this.theme = theme;
    this.themeId = themeId;
    this.mission = mission;
    this.w = mission.worldW || 2800;
    this.h = mission.worldH || 2100;
    this.surface = theme.surface;
    this.snow = mission.snow !== undefined ? mission.snow : (theme.snow || 0);

    this.props = [];
    this.grid = new Grid(this.w, this.h, 128);
    this._q = [];

    // Ground layer
    this.groundScale = U.battlefieldCanvasScale(this.w, this.h);
    this.ground = U.makeCanvas(this.w * this.groundScale, this.h * this.groundScale);
    paintGround(this.ground, theme, rng, {
      snow: this.snow,
      beach: !!mission.beach
    });

    this.generateProps(rng, mission);
  }

  Terrain.prototype.generateProps = function (rng, mission) {
    const theme = this.theme;
    const table = theme.props;
    let total = 0;
    table.forEach((p) => { total += p.weight; });

    const area = this.w * this.h;
    // Attempts, not guaranteed placements — overlap rejection thins this out,
    // so it is deliberately generous.
    const count = Math.floor((area / 7600) * theme.density * (mission.propDensity || 1));

    // Areas that must stay walkable: spawn, objectives, extraction.
    const clearZones = (mission.clearZones || []).slice();
    clearZones.push({ x: mission.spawn.x, y: mission.spawn.y, r: 190 });
    (mission.objectives || []).forEach((o) => {
      if (o.x !== undefined) clearZones.push({ x: o.x, y: o.y, r: o.clearRadius || 130 });
    });

    const isClear = (x, y, pad) => {
      for (let i = 0; i < clearZones.length; i++) {
        const z = clearZones[i];
        if (U.dist2(x, y, z.x, z.y) < (z.r + pad) * (z.r + pad)) return false;
      }
      return true;
    };

    for (let i = 0; i < count; i++) {
      // weighted pick
      let roll = rng.range(0, total), type = table[0].type;
      for (let j = 0; j < table.length; j++) {
        roll -= table[j].weight;
        if (roll <= 0) { type = table[j].type; break; }
      }
      const def = PROP_DEFS[type];
      if (!def) continue;

      const margin = 40;
      const x = rng.range(margin, this.w - margin);
      const y = rng.range(margin, this.h - margin);
      if (!isClear(x, y, def.size * 0.5)) continue;
      if (mission.beach && x < this.w * 0.13) continue;   // keep the surf clear

      const prop = this.makeProp(type, x, y, rng);
      if (!prop) continue;
      // reject overlaps with existing solid props
      if (prop.solid && this.overlapsSolid(prop)) continue;
      this.addProp(prop);
    }

    // Authored props from the mission definition always win.
    (mission.props || []).forEach((p) => {
      const prop = this.makeProp(p.type, p.x, p.y, rng, p);
      if (prop) this.addProp(prop);
    });
  };

  Terrain.prototype.makeProp = function (type, x, y, rng, override) {
    const def = PROP_DEFS[type];
    if (!def) return null;
    override = override || {};

    const variant = override.variant !== undefined ? override.variant : rng.int(0, 3);
    let len = null, bw = null, bh = null;
    if (def.lenVar) len = override.len || Math.round(rng.range(def.lenVar[0], def.lenVar[1]));
    if (def.sizeVar) {
      bw = override.w || Math.round(rng.range(def.sizeVar[0], def.sizeVar[1]));
      bh = override.h || Math.round(rng.range(def.sizeVar[0], def.sizeVar[1]));
    }

    const ang = override.ang !== undefined ? override.ang
      : (def.lenVar || def.col.w ? rng.pick([0, Math.PI / 2, rng.range(0, U.TAU)]) : rng.range(0, U.TAU));

    const sprite = propSprite(type, variant, len,
      bw ? bw + 24 : null, bh ? bh + 24 : null);
    if (!sprite) return null;

    // collision box follows the actual drawn size
    const col = {};
    if (def.col.r !== undefined) {
      col.r = def.col.r * (override.scale || 1);
    } else {
      col.w = (len ? len - 4 : (bw ? bw : def.col.w)) * (override.scale || 1);
      col.h = (bh ? bh : def.col.h) * (override.scale || 1);
    }

    return {
      type: type, x: x, y: y, ang: ang,
      sprite: sprite,
      scale: override.scale || 1,
      col: col,
      solid: override.solid !== undefined ? override.solid : !!def.solid,
      opaque: override.opaque !== undefined ? override.opaque : !!def.opaque,
      cover: !!def.cover,
      conceal: def.conceal || 0,
      tall: !!def.tall,
      low: !!def.low,
      radius: col.r !== undefined ? col.r : Math.max(col.w, col.h) / 2,
      id: override.id || null,
      hp: override.hp || 0,
      destructible: !!override.destructible
    };
  };

  Terrain.prototype.addProp = function (prop) {
    this.props.push(prop);
    this.grid.insert(prop, prop.x, prop.y, prop.radius + 8);
  };

  Terrain.prototype.overlapsSolid = function (prop) {
    const near = this.grid.query(prop.x, prop.y, prop.radius + 60, this._q);
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (!o.solid) continue;
      const minD = prop.radius + o.radius;
      if (U.dist2(prop.x, prop.y, o.x, o.y) < minD * minD * 0.62) return true;
    }
    return false;
  };

  Terrain.prototype.nearby = function (x, y, r, out) {
    return this.grid.query(x, y, r, out || this._q);
  };

  /* ---- collision ------------------------------------------------------- */
  /** Rotated-box or circle test against a moving circle. */
  function propHit(prop, x, y, r) {
    if (prop.col.r !== undefined) {
      const rr2 = prop.col.r + r;
      return U.dist2(x, y, prop.x, prop.y) < rr2 * rr2;
    }
    // transform the point into the prop's local frame
    const c = Math.cos(-prop.ang), s = Math.sin(-prop.ang);
    const dx = x - prop.x, dy = y - prop.y;
    const lx = dx * c - dy * s, ly = dx * s + dy * c;
    return U.circleRect(lx, ly, r, -prop.col.w / 2, -prop.col.h / 2, prop.col.w, prop.col.h);
  }

  Terrain.prototype.collides = function (x, y, r, ignoreLow) {
    const near = this.nearby(x, y, r + 60, this._q);
    for (let i = 0; i < near.length; i++) {
      const p = near[i];
      if (!p.solid) continue;
      if (ignoreLow && p.low) continue;
      if (propHit(p, x, y, r)) return p;
    }
    return null;
  };

  /** Slide a circle from its current position by (dx,dy), resolving against props. */
  Terrain.prototype.moveCircle = function (x, y, r, dx, dy, ignoreLow) {
    let nx = x + dx, ny = y + dy;
    // try the full move, then each axis independently (gives wall sliding)
    if (!this.collides(nx, ny, r, ignoreLow)) {
      return this.clampToWorld(nx, ny, r);
    }
    if (!this.collides(x + dx, y, r, ignoreLow)) {
      return this.clampToWorld(x + dx, y, r);
    }
    if (!this.collides(x, y + dy, r, ignoreLow)) {
      return this.clampToWorld(x, y + dy, r);
    }
    return this.clampToWorld(x, y, r);
  };

  Terrain.prototype.clampToWorld = function (x, y, r) {
    return {
      x: U.clamp(x, r + 4, this.w - r - 4),
      y: U.clamp(y, r + 4, this.h - r - 4)
    };
  };

  /** Does anything opaque block the segment A->B? */
  Terrain.prototype.blocksSight = function (ax, ay, bx, by) {
    const midX = (ax + bx) / 2, midY = (ay + by) / 2;
    const half = U.dist(ax, ay, bx, by) / 2;
    const near = this.nearby(midX, midY, half + 90, this._q);
    for (let i = 0; i < near.length; i++) {
      const p = near[i];
      if (!p.opaque) continue;
      if (p.col.r !== undefined) {
        if (U.pointSegDist(p.x, p.y, ax, ay, bx, by) < p.col.r) return p;
      } else {
        const c = Math.cos(-p.ang), s = Math.sin(-p.ang);
        const a1x = (ax - p.x) * c - (ay - p.y) * s;
        const a1y = (ax - p.x) * s + (ay - p.y) * c;
        const b1x = (bx - p.x) * c - (by - p.y) * s;
        const b1y = (bx - p.x) * s + (by - p.y) * c;
        if (U.segRect(a1x, a1y, b1x, b1y, -p.col.w / 2, -p.col.h / 2, p.col.w, p.col.h)) return p;
      }
    }
    return null;
  };

  /** Concealment multiplier at a point (jungle and scrub make you harder to see). */
  Terrain.prototype.concealAt = function (x, y) {
    const near = this.nearby(x, y, 40, this._q);
    let best = 0;
    for (let i = 0; i < near.length; i++) {
      const p = near[i];
      if (!p.conceal) continue;
      if (U.dist2(x, y, p.x, p.y) < p.radius * p.radius) best = Math.max(best, p.conceal);
    }
    return best;
  };

  /** A walkable point near (x,y), used for spawning. */
  Terrain.prototype.findOpen = function (x, y, r, tries) {
    if (!this.collides(x, y, r)) return { x: x, y: y };
    const n = tries || 40;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * U.TAU * 3;
      const d = 20 + i * 6;
      const nx = U.clamp(x + Math.cos(a) * d, r + 8, this.w - r - 8);
      const ny = U.clamp(y + Math.sin(a) * d, r + 8, this.h - r - 8);
      if (!this.collides(nx, ny, r)) return { x: nx, y: ny };
    }
    return { x: x, y: y };
  };

  /** Nearest cover position that breaks line of sight to `threat`. */
  Terrain.prototype.findCover = function (x, y, threatX, threatY, maxDist) {
    const near = this.nearby(x, y, maxDist || 320, this._q);
    let best = null, bestScore = Infinity;
    for (let i = 0; i < near.length; i++) {
      const p = near[i];
      if (!p.cover) continue;
      // stand on the far side of the prop from the threat
      const a = U.angleTo(threatX, threatY, p.x, p.y);
      const off = p.radius + 20;
      const cx = p.x + Math.cos(a) * off;
      const cy = p.y + Math.sin(a) * off;
      if (this.collides(cx, cy, 12)) continue;
      const d = U.dist(x, y, cx, cy);
      if (d > (maxDist || 320)) continue;
      const score = d - (p.opaque ? 60 : 0);
      if (score < bestScore) { bestScore = score; best = { x: cx, y: cy, prop: p }; }
    }
    return best;
  };

  /* ---- rendering ------------------------------------------------------- */
  Terrain.prototype.renderGround = function (ctx, view) {
    const s = this.groundScale || 1;
    ctx.drawImage(this.ground,
      view.x * s, view.y * s, view.w * s, view.h * s,
      view.x, view.y, view.w, view.h);
  };

  /** Props are drawn in two passes so tall objects overlay entities. */
  Terrain.prototype.collectVisible = function (view, lowOut, tallOut) {
    lowOut.length = 0; tallOut.length = 0;
    const pad = 140;
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.dead) continue;
      if (p.x + p.radius < view.x - pad || p.x - p.radius > view.x + view.w + pad ||
          p.y + p.radius < view.y - pad || p.y - p.radius > view.y + view.h + pad) continue;
      (p.tall ? tallOut : lowOut).push(p);
    }
  };

  Terrain.prototype.drawProp = function (ctx, p) {
    const s = p.sprite;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);
    if (p.scale !== 1) ctx.scale(p.scale, p.scale);
    ctx.drawImage(s, -s.cw / 2, -s.ch / 2, s.cw, s.ch);
    ctx.restore();
  };

  TP.Terrain = Terrain;
  TP.terrain = {
    THEMES: THEMES,
    propSprite: propSprite,
    build(mission) { return new Terrain(mission); }
  };

})(window);
