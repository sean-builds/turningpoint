/* =========================================================================
   TURNING POINT — core utilities
   Math, seeded RNG, geometry, colour helpers, timing.
   Everything hangs off the global TP namespace (no build step, no modules,
   so the game also runs straight from file://).
   ========================================================================= */
(function (global) {
  'use strict';

  const TP = (global.TP = global.TP || {});

  const TAU = Math.PI * 2;

  /* ---------- scalar math ---------- */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inverseLerp(a, b, v) { return a === b ? 0 : (v - a) / (b - a); }
  function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function sign(v) { return v < 0 ? -1 : (v > 0 ? 1 : 0); }

  /** Frame-rate independent exponential approach. `rate` = how much of the
   *  remaining gap is closed per second (0..1-ish). */
  function damp(a, b, rate, dt) { return lerp(a, b, 1 - Math.pow(1 - rate, dt * 60)); }

  /* ---------- angles ---------- */
  function normAngle(a) {
    a = (a + Math.PI) % TAU;
    if (a < 0) a += TAU;
    return a - Math.PI;
  }
  function angleDiff(a, b) { return normAngle(b - a); }
  /** Rotate `from` toward `to` by at most `maxStep` radians. */
  function rotateToward(from, to, maxStep) {
    const d = angleDiff(from, to);
    if (Math.abs(d) <= maxStep) return normAngle(to);
    return normAngle(from + sign(d) * maxStep);
  }

  /* ---------- vectors / geometry ---------- */
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; }
  function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

  /** Shortest distance from point P to segment AB. */
  function pointSegDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    if (len2 === 0) return dist(px, py, ax, ay);
    let t = ((px - ax) * dx + (py - ay) * dy) / len2;
    t = clamp(t, 0, 1);
    return dist(px, py, ax + dx * t, ay + dy * t);
  }

  function circleRect(cx, cy, r, rx, ry, rw, rh) {
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  /** Does segment AB intersect the axis-aligned rect? (slab method) */
  function segRect(ax, ay, bx, by, rx, ry, rw, rh) {
    const dx = bx - ax, dy = by - ay;
    let tmin = 0, tmax = 1;
    for (let axis = 0; axis < 2; axis++) {
      const d  = axis === 0 ? dx : dy;
      const o  = axis === 0 ? ax : ay;
      const lo = axis === 0 ? rx : ry;
      const hi = lo + (axis === 0 ? rw : rh);
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) return false;
      } else {
        let t1 = (lo - o) / d, t2 = (hi - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return false;
      }
    }
    return true;
  }

  /* ---------- randomness ---------- */
  /** mulberry32 — small, fast, seedable PRNG so maps are reproducible. */
  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    const fn = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    fn.range   = (lo, hi) => lo + fn() * (hi - lo);
    fn.int     = (lo, hi) => Math.floor(lo + fn() * (hi - lo + 1));
    fn.pick    = (arr) => arr[Math.floor(fn() * arr.length)];
    fn.chance  = (p) => fn() < p;
    fn.sign    = () => (fn() < 0.5 ? -1 : 1);
    /** Gaussian-ish spread in [-1,1], clustered near 0. */
    fn.spread  = () => (fn() + fn() + fn() - 1.5) / 1.5;
    return fn;
  }

  const rand = {
    f:      (lo = 0, hi = 1) => lo + Math.random() * (hi - lo),
    int:    (lo, hi) => Math.floor(lo + Math.random() * (hi - lo + 1)),
    pick:   (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    sign:   () => (Math.random() < 0.5 ? -1 : 1),
    angle:  () => Math.random() * TAU,
    spread: () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
  };

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---------- colour ---------- */
  /** '#rrggbb' -> {r,g,b} */
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgbToHex(r, g, b) {
    return '#' + ((1 << 24) | (clamp(r | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(b | 0, 0, 255)).toString(16).slice(1);
  }
  /** Lighten (t>0) or darken (t<0) a hex colour. */
  function shade(hex, t) {
    const c = hexToRgb(hex);
    const target = t > 0 ? 255 : 0;
    const k = Math.abs(t);
    return rgbToHex(lerp(c.r, target, k), lerp(c.g, target, k), lerp(c.b, target, k));
  }
  function mixHex(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b);
    return rgbToHex(lerp(x.r, y.r, t), lerp(x.g, y.g, t), lerp(x.b, y.b, t));
  }
  function rgba(hex, alpha) {
    const c = hexToRgb(hex);
    return `rgba(${c.r},${c.g},${c.b},${alpha})`;
  }

  /* ---------- misc ---------- */
  /** Remove dead entries in-place without allocating a new array. */
  function compact(arr, isAlive) {
    let w = 0;
    for (let i = 0; i < arr.length; i++) {
      if (isAlive(arr[i])) arr[w++] = arr[i];
    }
    arr.length = w;
    return arr;
  }

  function formatNumber(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatTime(sec) {
    sec = Math.max(0, Math.ceil(sec));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /** Offscreen canvas helper used by the sprite baker. */
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  /** Keep persistent battlefield layers below conservative mobile canvas/GPU
   *  limits. They are rendered back at world size, so gameplay coordinates do
   *  not change. */
  function battlefieldCanvasScale(w, h) {
    const coarse = (navigator.maxTouchPoints || 0) > 0 ||
      (global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    const budget = coarse ? 1600000 : 6000000;
    return Math.min(1, Math.sqrt(budget / Math.max(1, w * h)));
  }

  TP.util = {
    TAU, clamp, lerp, inverseLerp, smoothstep, sign, damp,
    normAngle, angleDiff, rotateToward,
    dist, dist2, angleTo, pointSegDist, circleRect, rectsOverlap, segRect,
    makeRng, rand, hashString,
    hexToRgb, rgbToHex, shade, mixHex, rgba,
    compact, formatNumber, formatTime, makeCanvas, battlefieldCanvasScale
  };
})(window);
