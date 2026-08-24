/* =========================================================================
   TURNING POINT — aircraft and air support
   The player never flies. Aircraft cross the battlefield on scripted runs:
   atmosphere flyovers, strafing passes, and called-in bombing strikes.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* ===================================================================== */
  /*  AIRCRAFT                                                             */
  /* ===================================================================== */
  function Plane(world, opts) {
    const def = TP.AIRCRAFT[opts.plane];
    this.world = world;
    this.def = def;
    this.planeId = opts.plane;
    this.team = opts.team || 'player';
    this.role = opts.role || def.role;   // 'flyover' | 'strafe' | 'bomb'

    this.x = opts.x; this.y = opts.y;
    this.angle = opts.angle || 0;
    this.speed = def.speed * (opts.speedMul || 1);
    this.altitude = opts.altitude === undefined ? 1 : opts.altitude;

    this.targetX = opts.targetX;
    this.targetY = opts.targetY;
    this.dropRadius = opts.dropRadius || 120;
    this.ordnanceLeft = opts.ordnance === undefined ? (def.bombs || 6) : opts.ordnance;
    this.damage = opts.damage || def.bombDamage || def.strafeDamage || 150;

    this.alive = true;
    this.life = opts.life || 14;
    this.hasAttacked = false;
    this.fireTimer = 0;
    this.shadowOffset = 26;
    this.engineSoundPlayed = false;
    this.propPhase = 0;
  }

  Plane.prototype.update = function (dt) {
    this.life -= dt;
    this.propPhase += dt * 40;
    if (this.life <= 0) { this.alive = false; return; }

    // Turn gently toward the run-in heading for an attack
    if (this.role !== 'flyover' && this.targetX !== undefined && !this.hasAttacked) {
      const want = U.angleTo(this.x, this.y, this.targetX, this.targetY);
      this.angle = U.rotateToward(this.angle, want, 0.9 * dt);
    }

    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;

    // engine noise as it comes overhead
    if (!this.engineSoundPlayed) {
      const d = U.dist(this.x, this.y, this.world.listener.x, this.world.listener.y);
      if (d < 1400) {
        this.engineSoundPlayed = true;
        TP.audio.play('aircraft', this.x, this.y, this.world.listener,
          { volume: 0.9, maxDistance: 2600, kind: this.def.role === 'bomber' ? 'bomber' : 'fighter' });
      }
    }

    if (this.role === 'strafe') this.updateStrafe(dt);
    else if (this.role === 'bomb') this.updateBomb(dt);

    // gone off the map
    const m = 700;
    if (this.x < -m || this.y < -m || this.x > this.world.terrain.w + m || this.y > this.world.terrain.h + m) {
      this.alive = false;
    }
  };

  Plane.prototype.updateStrafe = function (dt) {
    if (this.ordnanceLeft <= 0) return;
    const d = U.dist(this.x, this.y, this.targetX, this.targetY);
    if (d > 520) return;

    this.fireTimer -= dt;
    if (this.fireTimer > 0) return;
    this.fireTimer = 0.055;
    this.ordnanceLeft--;
    this.hasAttacked = this.ordnanceLeft <= 0;

    // cannon fire raking forward along the flight path
    const spread = U.rand.f(-0.035, 0.035);
    const ang = this.angle + spread;
    const mx = this.x + Math.cos(this.angle) * 24;
    const my = this.y + Math.sin(this.angle) * 24;
    this.world.spawnBullet({
      x: mx, y: my,
      vx: Math.cos(ang) * 1900, vy: Math.sin(ang) * 1900,
      damage: this.damage,
      team: this.team, owner: this,
      range: 900, falloffStart: 900, falloffMin: 1,
      tracer: true, antiTank: true
    });
    TP.fx.muzzleFlash(mx, my, ang, 1.2);
    TP.audio.play('mg', this.x, this.y, this.world.listener, { volume: 0.55, maxDistance: 2000 });
  };

  Plane.prototype.updateBomb = function (dt) {
    if (this.ordnanceLeft <= 0) return;
    const d = U.dist(this.x, this.y, this.targetX, this.targetY);
    // release a stick of bombs slightly before the target
    if (d > 200) return;

    this.fireTimer -= dt;
    if (this.fireTimer > 0) return;
    this.fireTimer = 0.11;
    this.ordnanceLeft--;
    this.hasAttacked = true;

    const spreadA = U.rand.angle();
    const spreadD = U.rand.f(0, this.dropRadius);
    this.world.bombs.push(new Bomb(this.world, {
      x: this.x, y: this.y,
      tx: this.targetX + Math.cos(spreadA) * spreadD,
      ty: this.targetY + Math.sin(spreadA) * spreadD,
      vx: Math.cos(this.angle) * this.speed * 0.55,
      vy: Math.sin(this.angle) * this.speed * 0.55,
      damage: this.damage,
      team: this.team
    }));
  };

  Plane.prototype.render = function (ctx) {
    const s = TP.sprites.aircraft(this.planeId);
    const alt = this.altitude;

    // ground shadow, offset by altitude
    ctx.save();
    ctx.globalAlpha = 0.24 * U.clamp(1.2 - alt * 0.5, 0.2, 1);
    ctx.translate(this.x + this.shadowOffset * alt, this.y + this.shadowOffset * alt);
    ctx.rotate(this.angle);
    ctx.scale(0.94, 0.94);
    ctx.filter = 'blur(2px)';
    ctx.drawImage(s, -s.cw / 2, -s.ch / 2, s.cw, s.ch);
    ctx.filter = 'none';
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);
    const sc = U.lerp(0.85, 1.1, U.clamp(1 - alt * 0.4, 0, 1));
    ctx.scale(sc, sc);
    ctx.drawImage(s, -s.cw / 2, -s.ch / 2, s.cw, s.ch);
    ctx.restore();
  };

  /* ===================================================================== */
  /*  BOMBS                                                                */
  /* ===================================================================== */
  function Bomb(world, opts) {
    this.world = world;
    this.x = opts.x; this.y = opts.y;
    this.tx = opts.tx; this.ty = opts.ty;
    this.vx = opts.vx; this.vy = opts.vy;
    this.damage = opts.damage;
    this.team = opts.team;
    this.z = 220;
    this.vz = -30;
    this.fall = U.dist(this.x, this.y, this.tx, this.ty) / Math.max(1, Math.hypot(this.vx, this.vy));
    this.t = 0;
    this.total = U.clamp(this.fall, 0.7, 2.4);
    this.sx = this.x; this.sy = this.y;
    this.alive = true;
    this.rot = 0;
    this.whistled = false;
  }

  Bomb.prototype.update = function (dt) {
    this.t += dt;
    const k = U.clamp(this.t / this.total, 0, 1);
    // travel from release point to impact point, losing altitude
    this.x = U.lerp(this.sx, this.tx, k);
    this.y = U.lerp(this.sy, this.ty, k);
    this.z = 220 * (1 - k * k);
    this.rot = U.angleTo(this.sx, this.sy, this.tx, this.ty);

    if (!this.whistled && k > 0.35) {
      this.whistled = true;
      TP.audio.play('siren', this.x, this.y, this.world.listener, { volume: 0.30, maxDistance: 1500 });
    }

    if (k >= 1) {
      this.alive = false;
      TP.fx.explosion(this.x, this.y, 210, { shake: 24 });
      TP.fx.addFlash(0.4, '#ffd9a0');
      TP.audio.play('explosion', this.x, this.y, this.world.listener, { volume: 1, size: 1.9 });
      this.world.applyExplosion(this.x, this.y, 200, this.damage, this.team,
        { antiTank: true, source: 'bomb' });
    }
  };

  Bomb.prototype.render = function (ctx) {
    // target shadow shrinking as the bomb falls
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y, 6 + this.z * 0.05, 4 + this.z * 0.035, 0, 0, U.TAU);
    ctx.fill();

    ctx.translate(this.x, this.y - this.z * 0.5);
    ctx.rotate(this.rot);
    ctx.fillStyle = '#4a4d44';
    TP.sprites.roundRect(ctx, -10, -3.4, 20, 6.8, 3.2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#33362f';
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(-15, -4.5); ctx.lineTo(-15, 4.5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };

  /* ===================================================================== */
  /*  AIR SUPPORT CONTROLLER                                               */
  /* ===================================================================== */
  function AirSupport(world, opts) {
    this.world = world;
    this.charges = opts.charges || 0;
    this.maxCharges = this.charges;
    this.planeId = opts.plane;
    this.kind = opts.kind || 'bomb';       // 'bomb' | 'strafe'
    this.delay = opts.delay || 3.4;        // seconds from call to impact
    this.cooldown = 0;
    this.state = 'ready';                  // ready | aiming | inbound | cooldown
    this.markX = 0; this.markY = 0;
    this.timer = 0;
    this.available = this.charges > 0;
  }

  AirSupport.prototype.canCall = function () {
    return this.charges > 0 && this.state === 'ready';
  };

  AirSupport.prototype.beginAiming = function () {
    if (!this.canCall()) return false;
    this.state = 'aiming';
    return true;
  };

  AirSupport.prototype.cancel = function () {
    if (this.state === 'aiming') this.state = 'ready';
  };

  AirSupport.prototype.confirm = function (x, y) {
    if (this.state !== 'aiming') return false;
    this.charges--;
    this.markX = x; this.markY = y;
    this.state = 'inbound';
    this.timer = this.delay;

    const w = this.world;
    w.notify('AIR SUPPORT INBOUND', 'support');
    TP.audio.play('siren', x, y, w.listener, { volume: 0.8 });

    // spawn the flight just off the map, running in toward the mark
    const from = U.rand.angle();
    const dist = Math.max(w.terrain.w, w.terrain.h) * 0.75;
    const count = this.kind === 'bomb' ? 2 : 2;
    for (let i = 0; i < count; i++) {
      const off = (i - (count - 1) / 2) * 90;
      const sx = x + Math.cos(from) * dist + Math.cos(from + Math.PI / 2) * off;
      const sy = y + Math.sin(from) * dist + Math.sin(from + Math.PI / 2) * off;
      const plane = new Plane(w, {
        plane: this.planeId,
        team: 'player',
        role: this.kind,
        x: sx, y: sy,
        angle: U.angleTo(sx, sy, x, y),
        targetX: x + U.rand.f(-30, 30),
        targetY: y + U.rand.f(-30, 30),
        dropRadius: 110,
        ordnance: this.kind === 'bomb' ? 4 : 60,
        damage: this.kind === 'bomb' ? 230 : 40,
        speedMul: 1,
        life: 16,
        altitude: 1
      });
      // stagger the flight so they arrive in sequence
      plane.x -= Math.cos(plane.angle) * i * 220;
      plane.y -= Math.sin(plane.angle) * i * 220;
      w.planes.push(plane);
    }
    return true;
  };

  AirSupport.prototype.update = function (dt) {
    if (this.state === 'inbound') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'cooldown';
        this.cooldown = 8;
      }
    } else if (this.state === 'cooldown') {
      this.cooldown -= dt;
      if (this.cooldown <= 0) this.state = 'ready';
    }
  };

  /** Marker drawn on the ground while the strike is being aimed or is inbound. */
  AirSupport.prototype.render = function (ctx, aimX, aimY) {
    const t = this.world.time;
    if (this.state === 'aiming') {
      this.drawMarker(ctx, aimX, aimY, '#e0c14a', 1, t);
    } else if (this.state === 'inbound') {
      const pulse = 0.55 + 0.45 * Math.sin(t * 14);
      this.drawMarker(ctx, this.markX, this.markY, '#e05a3a', pulse, t);
      // danger radius
      ctx.save();
      ctx.globalAlpha = 0.20 * pulse;
      ctx.fillStyle = '#e05a3a';
      ctx.beginPath(); ctx.arc(this.markX, this.markY, 200, 0, U.TAU); ctx.fill();
      ctx.restore();
    }
  };

  AirSupport.prototype.drawMarker = function (ctx, x, y, colour, alpha, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(0, 0, 44, 0, U.TAU); ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 62 + Math.sin(t * 5) * 5, 0, U.TAU); ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.8 + i * (U.TAU / 4);
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38);
    }
    ctx.stroke();
    ctx.restore();
  };

  TP.Plane = Plane;
  TP.Bomb = Bomb;
  TP.AirSupport = AirSupport;
})(window);
