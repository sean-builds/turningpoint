/* =========================================================================
   TURNING POINT — projectiles
   Bullets, thrown grenades, tank shells and aircraft ordnance.
   Bullets are swept segments, not points, so nothing tunnels through cover.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* ===================================================================== */
  /*  BULLETS                                                              */
  /* ===================================================================== */
  function Bullet() { this.alive = false; }

  Bullet.prototype.set = function (o) {
    this.alive = true;
    this.x = o.x; this.y = o.y;
    this.px = o.x; this.py = o.y;
    this.vx = o.vx; this.vy = o.vy;
    this.damage = o.damage;
    this.team = o.team;                 // 'player' | 'enemy'
    this.owner = o.owner || null;
    this.weapon = o.weapon || null;
    this.range = o.range || 900;
    this.travelled = 0;
    this.life = o.life || 2.2;
    this.tracer = !!o.tracer;
    this.falloffStart = o.falloffStart || 400;
    this.falloffMin = o.falloffMin === undefined ? 0.5 : o.falloffMin;
    this.antiTank = !!o.antiTank;
    return this;
  };

  Bullet.prototype.damageAt = function (d) {
    if (d <= this.falloffStart) return this.damage;
    const t = U.clamp((d - this.falloffStart) / Math.max(1, this.range - this.falloffStart), 0, 1);
    return this.damage * U.lerp(1, this.falloffMin, t);
  };

  /* ===================================================================== */
  /*  GRENADES                                                             */
  /* ===================================================================== */
  const GRENADE_TYPES = {
    frag: {
      fuse: 2.4, radius: 132, damage: 165, bounce: 0.42,
      body: '#4a5340', ring: '#8d7a46', label: 'FRAG'
    },
    smoke: {
      fuse: 1.5, radius: 0, damage: 0, bounce: 0.34,
      body: '#5b6470', ring: '#c8ccd2', label: 'SMOKE'
    },
    flash: {
      fuse: 1.7, radius: 210, damage: 0, bounce: 0.30,
      body: '#6a6a62', ring: '#d8d2b8', label: 'FLASH'
    }
  };

  function Grenade(o) {
    this.type = o.type;
    this.def = GRENADE_TYPES[o.type];
    this.x = o.x; this.y = o.y;
    this.vx = o.vx; this.vy = o.vy;
    this.z = 14;                       // height above the ground
    this.vz = o.vz === undefined ? 165 : o.vz;
    this.fuse = this.def.fuse;
    this.team = o.team;
    this.owner = o.owner || null;
    this.rot = U.rand.angle();
    this.spin = U.rand.f(-9, 9);
    this.alive = true;
    this.rested = 0;
  }

  Grenade.prototype.update = function (world, dt) {
    this.fuse -= dt;
    this.rot += this.spin * dt;

    // ballistic arc
    this.vz -= 420 * dt;
    this.z += this.vz * dt;

    if (this.z <= 0) {
      this.z = 0;
      if (this.vz < -40) {
        this.vz = -this.vz * this.def.bounce;
        this.vx *= 0.62; this.vy *= 0.62;
        this.spin *= 0.6;
        TP.audio.play('grenadeBounce', this.x, this.y, world.listener, { volume: 0.5 });
      } else {
        this.vz = 0;
        this.vx *= Math.pow(0.02, dt);
        this.vy *= Math.pow(0.02, dt);
      }
    }

    // horizontal travel with wall bounce
    const nx = this.x + this.vx * dt;
    const ny = this.y + this.vy * dt;
    if (world.terrain.collides(nx, ny, 5, true)) {
      if (!world.terrain.collides(nx, this.y, 5, true)) { this.x = nx; this.vy = -this.vy * 0.45; }
      else if (!world.terrain.collides(this.x, ny, 5, true)) { this.y = ny; this.vx = -this.vx * 0.45; }
      else { this.vx *= -0.4; this.vy *= -0.4; }
    } else {
      this.x = nx; this.y = ny;
    }
    const c = world.terrain.clampToWorld(this.x, this.y, 5);
    this.x = c.x; this.y = c.y;

    if (this.fuse <= 0) { this.detonate(world); this.alive = false; }
  };

  Grenade.prototype.detonate = function (world) {
    const d = this.def;
    if (this.type === 'frag') {
      TP.fx.explosion(this.x, this.y, d.radius * 0.78);
      TP.audio.play('explosion', this.x, this.y, world.listener, { volume: 1, size: 0.85 });
      world.applyExplosion(this.x, this.y, d.radius, d.damage, this.team, { source: 'grenade' });

    } else if (this.type === 'smoke') {
      TP.fx.smokeCloud(this.x, this.y, { radius: 150, life: 17 });
      TP.audio.play('impact', this.x, this.y, world.listener, { volume: 0.7 });
      // initial burst of billowing puffs
      for (let i = 0; i < 22; i++) {
        const a = U.rand.angle(), sp = U.rand.f(20, 110);
        TP.fx.spawn({
          x: this.x, y: this.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          type: 'smoke', life: U.rand.f(1.4, 3.0),
          r0: U.rand.f(8, 18), r1: U.rand.f(46, 76),
          c0: '#e2e0da', c1: '#a8a49c',
          a0: U.rand.f(0.35, 0.6), a1: 0, drag: 0.94
        });
      }

    } else if (this.type === 'flash') {
      TP.fx.explosion(this.x, this.y, 70, { shake: 6, smokeC0: '#cfcabc', smokeC1: '#8f8c84' });
      TP.fx.addFlash(0.9, '#ffffff');
      TP.audio.play('explosion', this.x, this.y, world.listener, { volume: 0.9, size: 0.4 });
      world.applyFlash(this.x, this.y, d.radius, this.team);
    }
  };

  /* ===================================================================== */
  /*  SHELLS  (tank main gun, artillery, aircraft ordnance)                */
  /* ===================================================================== */
  function Shell(o) {
    this.x = o.x; this.y = o.y;
    this.px = o.x; this.py = o.y;
    this.vx = o.vx; this.vy = o.vy;
    this.damage = o.damage;
    this.radius = o.radius || 100;
    this.team = o.team;
    this.owner = o.owner || null;
    this.life = o.life || 3;
    this.alive = true;
    this.trail = 0;
    this.antiTank = o.antiTank !== false;
    this.big = !!o.big;
  }

  Shell.prototype.update = function (world, dt) {
    this.life -= dt;
    if (this.life <= 0) { this.detonate(world); return; }

    this.px = this.x; this.py = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // smoke trail
    this.trail -= dt;
    if (this.trail <= 0) {
      this.trail = 0.02;
      TP.fx.spawn({
        x: this.x, y: this.y, type: 'smoke', life: U.rand.f(0.3, 0.7),
        r0: 3, r1: 12, c0: '#b8b2a6', c1: '#6e6a62', a0: 0.3, a1: 0, drag: 0.9
      });
    }

    if (this.x < 0 || this.y < 0 || this.x > world.terrain.w || this.y > world.terrain.h) {
      this.alive = false;
      return;
    }

    // terrain
    const hitProp = world.terrain.blocksSight(this.px, this.py, this.x, this.y);
    if (hitProp) { this.detonate(world); return; }

    // direct hit on a vehicle or soldier
    const target = world.shellSweepHit(this);
    if (target) { this.detonate(world); return; }
  };

  Shell.prototype.detonate = function (world) {
    if (!this.alive) return;
    this.alive = false;
    TP.fx.explosion(this.x, this.y, this.radius * (this.big ? 1.15 : 0.85));
    TP.audio.play('explosion', this.x, this.y, world.listener,
      { volume: 1, size: this.big ? 1.5 : 1.0 });
    world.applyExplosion(this.x, this.y, this.radius, this.damage, this.team,
      { antiTank: this.antiTank, source: 'shell' });
  };

  /* ===================================================================== */
  /*  PLANTED EXPLOSIVE CHARGE                                             */
  /* ===================================================================== */
  function Charge(o) {
    this.x = o.x; this.y = o.y;
    this.timer = o.timer || 10;
    this.total = this.timer;
    this.radius = o.radius || 230;
    this.damage = o.damage || 400;
    this.team = o.team || 'player';
    this.target = o.target || null;      // objective marker it is attached to
    this.alive = true;
    this.beep = 0;
  }

  Charge.prototype.update = function (world, dt) {
    this.timer -= dt;
    this.beep -= dt;
    if (this.beep <= 0) {
      // beeps accelerate as the timer runs down
      this.beep = U.clamp(this.timer / this.total, 0.12, 1.0);
      TP.audio.play('pinPull', this.x, this.y, world.listener, { volume: 0.45 });
      TP.fx.spawn({
        x: this.x, y: this.y, type: 'spark', life: 0.18,
        r0: 3, r1: 0.4, c0: '#ff4030', c1: '#ff8060', glow: true, drag: 1
      });
    }
    if (this.timer <= 0) {
      this.alive = false;
      TP.fx.explosion(this.x, this.y, this.radius * 0.8, { shake: 22 });
      TP.fx.addFlash(0.5, '#ffd9a0');
      TP.audio.play('explosion', this.x, this.y, world.listener, { volume: 1, size: 1.8 });
      world.applyExplosion(this.x, this.y, this.radius, this.damage, this.team,
        { antiTank: true, source: 'charge' });
      if (this.target) world.onChargeDetonated(this.target);
    }
  };

  /* ===================================================================== */
  /*  RENDERING                                                            */
  /* ===================================================================== */
  function drawBullets(ctx, bullets) {
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (!b.alive) continue;
      const len = b.tracer ? 26 : 13;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      const tx = b.x - (b.vx / sp) * len;
      const ty = b.y - (b.vy / sp) * len;

      if (b.tracer) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(tx, ty, b.x, b.y);
        g.addColorStop(0, 'rgba(255,140,40,0)');
        g.addColorStop(1, 'rgba(255,226,150,0.95)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.fillStyle = 'rgba(255,240,200,0.9)';
        ctx.beginPath(); ctx.arc(b.x, b.y, 1.9, 0, U.TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else {
        const g = ctx.createLinearGradient(tx, ty, b.x, b.y);
        g.addColorStop(0, 'rgba(220,205,160,0)');
        g.addColorStop(1, 'rgba(245,235,200,0.65)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGrenade(ctx, g) {
    const d = g.def;
    // ground shadow tracks the height of the arc
    ctx.fillStyle = 'rgba(0,0,0,' + (0.34 - Math.min(0.24, g.z / 260)) + ')';
    ctx.beginPath();
    ctx.ellipse(g.x + 2, g.y + 3, 5 + g.z * 0.03, 3.4 + g.z * 0.02, 0, 0, U.TAU);
    ctx.fill();

    ctx.save();
    ctx.translate(g.x, g.y - g.z * 0.55);
    ctx.rotate(g.rot);

    if (g.type === 'frag') {
      // segmented body
      ctx.fillStyle = d.body;
      TP.sprites.roundRect(ctx, -4.2, -5.4, 8.4, 10.8, 3.4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,8,0.8)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(20,24,16,0.6)'; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-4, -1.8); ctx.lineTo(4, -1.8);
      ctx.moveTo(-4, 1.8);  ctx.lineTo(4, 1.8);
      ctx.moveTo(-1.4, -5.2); ctx.lineTo(-1.4, 5.2);
      ctx.moveTo(1.4, -5.2);  ctx.lineTo(1.4, 5.2);
      ctx.stroke();
      ctx.fillStyle = d.ring;
      TP.sprites.roundRect(ctx, -2, -7.4, 4, 2.6, 1);
      ctx.fill();
    } else {
      // canister
      ctx.fillStyle = d.body;
      TP.sprites.roundRect(ctx, -3.4, -6, 6.8, 12, 2.4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,8,0.8)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = d.ring;
      TP.sprites.roundRect(ctx, -3.4, -6, 6.8, 2.4, 1);
      ctx.fill();
      TP.sprites.roundRect(ctx, -3.4, 3.6, 6.8, 2.4, 1);
      ctx.fill();
    }

    // fuse spark once it is close to going off
    if (g.fuse < d.fuse * 0.55) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,190,90,' + (0.4 + 0.4 * Math.sin(g.fuse * 40)) + ')';
      ctx.beginPath(); ctx.arc(0, -7, 2.6, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawShell(ctx, s) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const a = Math.atan2(s.vy, s.vx);
    ctx.translate(s.x, s.y);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(-16, 0, 6, 0);
    g.addColorStop(0, 'rgba(255,120,30,0)');
    g.addColorStop(1, 'rgba(255,232,170,0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-16, -2); ctx.lineTo(5, -2.6); ctx.lineTo(7, 0);
    ctx.lineTo(5, 2.6); ctx.lineTo(-16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawCharge(ctx, c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(3, 4, 15, 10, 0, 0, U.TAU); ctx.fill();
    // satchel
    ctx.fillStyle = '#5c5340';
    TP.sprites.roundRect(ctx, -13, -9, 26, 18, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(14,12,8,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = '#3c3628'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(13, -2); ctx.stroke();
    // detonator with blinking lamp
    ctx.fillStyle = '#2a2a2c';
    TP.sprites.roundRect(ctx, -5, -14, 10, 7, 2);
    ctx.fill();
    const on = Math.sin(c.timer * 12) > 0;
    ctx.fillStyle = on ? '#ff3a28' : '#5a1a14';
    ctx.beginPath(); ctx.arc(0, -10.5, 2.2, 0, U.TAU); ctx.fill();
    if (on) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,80,50,0.5)';
      ctx.beginPath(); ctx.arc(0, -10.5, 6, 0, U.TAU); ctx.fill();
    }
    ctx.restore();
  }

  TP.projectiles = {
    Bullet: Bullet,
    Grenade: Grenade,
    Shell: Shell,
    Charge: Charge,
    GRENADE_TYPES: GRENADE_TYPES,
    drawBullets: drawBullets,
    drawGrenade: drawGrenade,
    drawShell: drawShell,
    drawCharge: drawCharge
  };

})(window);
