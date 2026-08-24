/* =========================================================================
   TURNING POINT — effects
   Particles, smoke volumes, ground decals, screen shake and flash.
   Particles live in a fixed pool so a heavy firefight never allocates.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  const MAX_PARTICLES = 1400;
  const MAX_DECALS = 260;

  function Particle() {
    this.alive = false;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.life = 0; this.maxLife = 1;
    this.r0 = 1; this.r1 = 1;
    this.drag = 0.9;
    this.type = 'spark';
    this.c0 = '#fff'; this.c1 = '#fff';
    this.a0 = 1; this.a1 = 0;
    this.rot = 0; this.spin = 0;
    this.glow = false;
  }

  const FX = {
    particles: [],
    head: 0,
    smokes: [],
    decals: [],
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    flash: 0,
    flashColour: '#ffffff',
    decalCanvas: null,
    decalCtx: null,
    decalScale: 1,
    decalDirty: false,

    init(worldW, worldH) {
      if (this.particles.length === 0) {
        for (let i = 0; i < MAX_PARTICLES; i++) this.particles.push(new Particle());
      }
      for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].alive = false;
      this.head = 0;
      this.smokes.length = 0;
      this.decals.length = 0;
      this.shake = 0; this.flash = 0;
      // Decals are painted once onto their own layer rather than redrawn
      // every frame, so hundreds of craters cost nothing.
      this.decalScale = U.battlefieldCanvasScale(worldW, worldH);
      this.decalCanvas = U.makeCanvas(worldW * this.decalScale, worldH * this.decalScale);
      this.decalCtx = this.decalCanvas.getContext('2d');
      this.decalCtx.setTransform(this.decalScale, 0, 0, this.decalScale, 0, 0);
      this.decalCtx.clearRect(0, 0, worldW, worldH);
    },

    /* --------------------------------------------------------- particles */
    spawn(o) {
      // Round-robin over the pool: oldest particle is recycled under load.
      let p = null;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const cand = this.particles[(this.head + i) % MAX_PARTICLES];
        if (!cand.alive) { p = cand; this.head = (this.head + i + 1) % MAX_PARTICLES; break; }
      }
      if (!p) { p = this.particles[this.head]; this.head = (this.head + 1) % MAX_PARTICLES; }

      p.alive = true;
      p.x = o.x; p.y = o.y;
      p.vx = o.vx || 0; p.vy = o.vy || 0;
      p.maxLife = o.life || 0.5; p.life = p.maxLife;
      p.r0 = o.r0 !== undefined ? o.r0 : 2;
      p.r1 = o.r1 !== undefined ? o.r1 : p.r0;
      p.drag = o.drag !== undefined ? o.drag : 0.9;
      p.type = o.type || 'spark';
      p.c0 = o.c0 || '#ffd27f';
      p.c1 = o.c1 || o.c0 || '#ffd27f';
      p.a0 = o.a0 !== undefined ? o.a0 : 1;
      p.a1 = o.a1 !== undefined ? o.a1 : 0;
      p.rot = o.rot || 0;
      p.spin = o.spin || 0;
      p.glow = !!o.glow;
      return p;
    },

    /* ------------------------------------------------------------ presets */
    muzzleFlash(x, y, ang, size) {
      const s = size || 1;
      this.spawn({
        x: x, y: y, type: 'flash', life: 0.055,
        r0: 13 * s, r1: 20 * s, c0: '#fff3c4', c1: '#ff9a30',
        a0: 0.95, a1: 0, rot: ang, glow: true, drag: 1
      });
      for (let i = 0; i < 4; i++) {
        const a = ang + U.rand.spread() * 0.5;
        const sp = U.rand.f(160, 420) * s;
        this.spawn({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'spark', life: U.rand.f(0.08, 0.2),
          r0: U.rand.f(1.2, 2.2), r1: 0.2,
          c0: '#fff0b0', c1: '#ff7a1a', drag: 0.86, glow: true
        });
      }
      // muzzle smoke
      this.spawn({
        x: x + Math.cos(ang) * 6, y: y + Math.sin(ang) * 6,
        vx: Math.cos(ang) * 55, vy: Math.sin(ang) * 55,
        type: 'smoke', life: U.rand.f(0.4, 0.75),
        r0: 3.5 * s, r1: 13 * s, c0: '#cfc9b8', c1: '#8d8877',
        a0: 0.30, a1: 0, drag: 0.92
      });
    },

    shellCasing(x, y, ang) {
      const a = ang + Math.PI / 2 + U.rand.spread() * 0.4;
      const sp = U.rand.f(90, 190);
      this.spawn({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        type: 'casing', life: U.rand.f(0.9, 1.5),
        r0: 2.1, r1: 2.1, c0: '#c9a227', c1: '#8a6f16',
        a0: 1, a1: 0.6, drag: 0.82,
        rot: U.rand.angle(), spin: U.rand.f(-16, 16)
      });
    },

    /** Bullet striking terrain. `kind` tunes colour to the surface. */
    impact(x, y, ang, kind) {
      const palettes = {
        dirt:   ['#8a7a58', '#5d5238'],
        stone:  ['#c9c4b4', '#7d7a70'],
        wood:   ['#b08a52', '#6a4f2c'],
        metal:  ['#ffe9a8', '#ff8a2a'],
        sand:   ['#e0cfa0', '#a89468'],
        snow:   ['#ffffff', '#cdd6dd'],
        water:  ['#cfe6f2', '#7ba3b8'],
        flesh:  ['#7a4038', '#43221d']
      };
      const pal = palettes[kind] || palettes.dirt;
      const back = ang + Math.PI;
      const n = kind === 'metal' ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = back + U.rand.spread() * 1.1;
        const sp = U.rand.f(70, 260);
        this.spawn({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: kind === 'metal' ? 'spark' : 'debris',
          life: U.rand.f(0.16, 0.42),
          r0: U.rand.f(1, 2.4), r1: 0.3,
          c0: pal[0], c1: pal[1], drag: 0.85,
          glow: kind === 'metal',
          rot: U.rand.angle(), spin: U.rand.f(-10, 10)
        });
      }
      this.spawn({
        x: x, y: y, type: 'smoke', life: U.rand.f(0.25, 0.5),
        r0: 2.5, r1: 9, c0: pal[0], c1: pal[1], a0: 0.28, a1: 0, drag: 0.9
      });
      if (kind !== 'flesh' && kind !== 'water' && U.rand.chance(0.5)) {
        this.decal(x, y, U.rand.f(1.6, 3), 'rgba(24,20,14,0.35)');
      }
    },

    /** Non-graphic hit marker on a soldier: a small dark puff, no gore. */
    hitPuff(x, y, ang) {
      for (let i = 0; i < 4; i++) {
        const a = ang + Math.PI + U.rand.spread() * 0.9;
        const sp = U.rand.f(40, 130);
        this.spawn({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'debris', life: U.rand.f(0.14, 0.3),
          r0: U.rand.f(1.2, 2.2), r1: 0.2,
          c0: '#6b4a3a', c1: '#33201a', drag: 0.85
        });
      }
    },

    explosion(x, y, radius, opts) {
      opts = opts || {};
      const power = radius / 100;
      this.addShake(opts.shake !== undefined ? opts.shake : 9 * power);

      // core flash
      this.spawn({
        x: x, y: y, type: 'flashRound', life: 0.10,
        r0: radius * 0.55, r1: radius * 0.95,
        c0: '#fff6d0', c1: '#ff9028', a0: 0.95, a1: 0, glow: true, drag: 1
      });
      // fireball
      for (let i = 0; i < 12; i++) {
        const a = U.rand.angle();
        const sp = U.rand.f(40, 200) * power;
        this.spawn({
          x: x + Math.cos(a) * radius * 0.15, y: y + Math.sin(a) * radius * 0.15,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'fire', life: U.rand.f(0.22, 0.5),
          r0: radius * U.rand.f(0.16, 0.30), r1: radius * 0.05,
          c0: '#ffd88a', c1: '#c23c12', a0: 0.9, a1: 0, drag: 0.86, glow: true
        });
      }
      // smoke and dust column
      for (let i = 0; i < 16; i++) {
        const a = U.rand.angle();
        const sp = U.rand.f(20, 130) * power;
        this.spawn({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'smoke', life: U.rand.f(0.9, 2.1),
          r0: radius * U.rand.f(0.16, 0.30), r1: radius * U.rand.f(0.5, 0.85),
          c0: opts.smokeC0 || '#6e675c', c1: opts.smokeC1 || '#3a3630',
          a0: U.rand.f(0.35, 0.6), a1: 0, drag: 0.93
        });
      }
      // thrown debris
      for (let i = 0; i < 10; i++) {
        const a = U.rand.angle();
        const sp = U.rand.f(150, 420) * power;
        this.spawn({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'debris', life: U.rand.f(0.4, 0.9),
          r0: U.rand.f(1.4, 3.2), r1: 0.4,
          c0: '#6a5c44', c1: '#2e2820', drag: 0.88,
          rot: U.rand.angle(), spin: U.rand.f(-14, 14)
        });
      }
      // scorch mark
      this.decal(x, y, radius * 0.45, 'rgba(18,14,10,0.42)');
      this.decal(x + U.rand.f(-6, 6), y + U.rand.f(-6, 6), radius * 0.26, 'rgba(10,8,6,0.32)');
      this.addFlash(0.22 * power, '#ffd9a0');
    },

    /** A persistent smoke volume that also blocks line of sight. */
    smokeCloud(x, y, opts) {
      opts = opts || {};
      const cloud = {
        x: x, y: y,
        r: 12,
        rMax: opts.radius || 130,
        life: opts.life || 15,
        maxLife: opts.life || 15,
        blocks: opts.blocks !== false,
        tint: opts.tint || '#d8d5cc',
        puffs: [],
        emit: 0
      };
      // Layered offset puffs give the cloud volume instead of a flat disc.
      for (let i = 0; i < 14; i++) {
        const a = U.rand.angle(), d = U.rand.f(0, 1);
        cloud.puffs.push({
          ox: Math.cos(a) * d, oy: Math.sin(a) * d,
          s: U.rand.f(0.42, 0.85),
          rot: U.rand.angle(), spin: U.rand.f(-0.25, 0.25),
          drift: U.rand.f(0.4, 1.2), phase: U.rand.f(0, 6.28)
        });
      }
      this.smokes.push(cloud);
      return cloud;
    },

    /** True if the segment A->B passes through blocking smoke. */
    smokeBlocks(ax, ay, bx, by) {
      for (let i = 0; i < this.smokes.length; i++) {
        const s = this.smokes[i];
        if (!s.blocks) continue;
        const dens = Math.min(1, s.life / (s.maxLife * 0.35));
        if (dens < 0.45) continue;
        // Only count it once the cloud has actually grown.
        const r = s.r * 0.78;
        if (r < 20) continue;
        if (U.pointSegDist(s.x, s.y, ax, ay, bx, by) < r) return true;
      }
      return false;
    },

    /* ------------------------------------------------------------ decals */
    decal(x, y, r, colour) {
      this.decals.push({ x: x, y: y, r: r, colour: colour });
      if (this.decals.length > MAX_DECALS) this.decals.shift();
      const c = this.decalCtx;
      if (!c) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, colour);
      g.addColorStop(0.6, colour.replace(/[\d.]+\)$/, '0.16)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, U.TAU);
      c.fill();
    },

    /* ------------------------------------------------------- camera feel */
    addShake(amount) { this.shake = Math.min(30, this.shake + amount); },
    addFlash(amount, colour) {
      this.flash = Math.min(1, this.flash + amount);
      if (colour) this.flashColour = colour;
    },

    /* ------------------------------------------------------------ update */
    update(dt) {
      const ps = this.particles;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = ps[i];
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) { p.alive = false; continue; }
        const d = Math.pow(p.drag, dt * 60);
        p.vx *= d; p.vy *= d;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
      }

      for (let i = this.smokes.length - 1; i >= 0; i--) {
        const s = this.smokes[i];
        s.life -= dt;
        if (s.life <= 0) { this.smokes.splice(i, 1); continue; }
        const age = 1 - s.life / s.maxLife;
        s.r = U.lerp(12, s.rMax, U.smoothstep(Math.min(1, age * 4)));
        s.puffs.forEach((pf) => { pf.rot += pf.spin * dt; pf.phase += dt * 0.5; });
      }

      this.shake = Math.max(0, this.shake - dt * 34);
      const mag = this.shake;
      this.shakeX = (Math.random() * 2 - 1) * mag;
      this.shakeY = (Math.random() * 2 - 1) * mag;
      this.flash = Math.max(0, this.flash - dt * 2.6);
    },

    /* ------------------------------------------------------------ render */
    /** Particles behind entities: ground dust and debris. */
    renderGround(ctx, view) {
      this.drawParticles(ctx, view, false);
    },

    /** Particles in front: fire, flashes, sparks, smoke. */
    renderOver(ctx, view) {
      this.drawParticles(ctx, view, true);
      this.renderSmoke(ctx, view);
    },

    drawParticles(ctx, view, front) {
      const ps = this.particles;
      ctx.save();
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = ps[i];
        if (!p.alive) continue;
        const isFront = p.type === 'fire' || p.type === 'flash' ||
                        p.type === 'flashRound' || p.type === 'spark' || p.type === 'smoke';
        if (isFront !== front) continue;
        if (p.x < view.x - 60 || p.x > view.x + view.w + 60 ||
            p.y < view.y - 60 || p.y > view.y + view.h + 60) continue;

        const t = 1 - p.life / p.maxLife;
        const r = U.lerp(p.r0, p.r1, t);
        const a = U.lerp(p.a0, p.a1, t);
        if (a <= 0.01 || r <= 0.1) continue;
        const col = U.mixHex(p.c0, p.c1, t);

        ctx.globalAlpha = a;
        if (p.glow) ctx.globalCompositeOperation = 'lighter';

        if (p.type === 'flash') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const g = ctx.createLinearGradient(0, 0, r, 0);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(255,120,20,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.30);
          ctx.lineTo(r, -r * 0.13);
          ctx.lineTo(r * 1.12, 0);
          ctx.lineTo(r, r * 0.13);
          ctx.lineTo(0, r * 0.30);
          ctx.closePath();
          ctx.fill();
          // cross-flare
          ctx.globalAlpha = a * 0.55;
          ctx.beginPath();
          ctx.ellipse(r * 0.24, 0, r * 0.30, r * 0.34, 0, 0, U.TAU);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'flashRound') {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, col);
          g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, U.TAU); ctx.fill();
        } else if (p.type === 'smoke') {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, U.rgba(col, 0.85));
          g.addColorStop(0.55, U.rgba(col, 0.4));
          g.addColorStop(1, U.rgba(col, 0));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, U.TAU); ctx.fill();
        } else if (p.type === 'fire') {
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, '#fff2c0');
          g.addColorStop(0.4, col);
          g.addColorStop(1, 'rgba(160,30,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, U.TAU); ctx.fill();
        } else if (p.type === 'casing') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = col;
          ctx.fillRect(-r, -r * 0.34, r * 2, r * 0.68);
          ctx.restore();
        } else if (p.type === 'debris') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = col;
          ctx.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
          ctx.restore();
        } else { // spark
          ctx.strokeStyle = col;
          ctx.lineWidth = Math.max(0.8, r * 0.7);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.012, p.y - p.vy * 0.012);
          ctx.stroke();
        }

        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    },

    renderSmoke(ctx, view) {
      ctx.save();
      for (let i = 0; i < this.smokes.length; i++) {
        const s = this.smokes[i];
        if (s.x + s.r < view.x - 40 || s.x - s.r > view.x + view.w + 40 ||
            s.y + s.r < view.y - 40 || s.y - s.r > view.y + view.h + 40) continue;
        const fade = Math.min(1, s.life / (s.maxLife * 0.35));
        for (let j = 0; j < s.puffs.length; j++) {
          const pf = s.puffs[j];
          const wob = Math.sin(pf.phase) * 4;
          const px = s.x + pf.ox * s.r * 0.62 + wob;
          const py = s.y + pf.oy * s.r * 0.62 + Math.cos(pf.phase) * 3;
          const pr = s.r * pf.s;
          const g = ctx.createRadialGradient(px, py, 0, px, py, pr);
          g.addColorStop(0, U.rgba(s.tint, 0.55 * fade));
          g.addColorStop(0.5, U.rgba(s.tint, 0.34 * fade));
          g.addColorStop(1, U.rgba(s.tint, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, U.TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    activeCount() {
      let n = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) if (this.particles[i].alive) n++;
      return n;
    }
  };

  TP.fx = FX;
})(window);
