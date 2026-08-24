/* =========================================================================
   TURNING POINT — armour
   Arcade tanks: they drive a route, traverse a turret, fire a main gun and a
   hull machine gun, and can be destroyed. No suspension or ballistics.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  function Tank(world, opts) {
    const def = TP.TANKS[opts.tank];
    this.world = world;
    this.def = def;
    this.tankId = opts.tank;
    this.team = opts.team || 'enemy';
    this.isVehicle = true;
    this.isPlayer = false;

    this.x = opts.x; this.y = opts.y;
    this.angle = opts.angle || 0;
    this.turret = this.angle;
    this.vx = 0; this.vy = 0;
    this.speed = 0;

    this.maxHealth = def.hp * (opts.healthMul || 1);
    this.health = this.maxHealth;
    this.alive = true;
    this.radius = Math.max(def.len, def.wid) * 0.42;

    this.reload = 0;
    this.mgCooldown = 0;
    this.mgBurst = 0;
    this.target = null;
    this.retargetTimer = 0;

    this.route = opts.route || null;      // [{x,y}, ...]
    this.routeIndex = 0;
    this.holdAt = opts.holdAt || null;
    this.guard = opts.guard || null;
    this.escort = !!opts.escort;          // must survive for the mission
    this.objectiveId = opts.objectiveId || null;

    this.trackPhase = 0;
    this.smokeTimer = 0;
    this.deadTime = 0;
    this.hurtFlash = 0;
    this.muzzleTimer = 0;
    this.scoreValue = 600;
    this.label = opts.label || def.name;
  }

  Tank.prototype.update = function (dt) {
    if (!this.alive) {
      this.deadTime += dt;
      // burning wreck
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0 && this.deadTime < 26) {
        this.smokeTimer = 0.10;
        TP.fx.spawn({
          x: this.x + U.rand.f(-14, 14), y: this.y + U.rand.f(-10, 10),
          vx: U.rand.f(-14, 14), vy: U.rand.f(-26, -8),
          type: 'smoke', life: U.rand.f(1.6, 3.2),
          r0: U.rand.f(9, 16), r1: U.rand.f(34, 58),
          c0: '#4a453e', c1: '#26241f', a0: 0.5, a1: 0, drag: 0.95
        });
        if (this.deadTime < 5 && U.rand.chance(0.5)) {
          TP.fx.spawn({
            x: this.x + U.rand.f(-12, 12), y: this.y + U.rand.f(-8, 8),
            type: 'fire', life: U.rand.f(0.3, 0.7),
            r0: U.rand.f(8, 16), r1: 3,
            c0: '#ffd07a', c1: '#c03a10', a0: 0.8, a1: 0, glow: true, drag: 0.9
          });
        }
      }
      return;
    }

    this.reload -= dt;
    this.mgCooldown -= dt;
    this.retargetTimer -= dt;
    this.muzzleTimer -= dt;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);

    if (this.retargetTimer <= 0) {
      this.retargetTimer = 0.4;
      this.target = this.acquire();
    }

    this.drive(dt);
    this.aimTurret(dt);
    this.engage(dt);
  };

  Tank.prototype.acquire = function () {
    const foes = this.team === 'enemy' ? this.world.playerSide : this.world.enemySide;
    let best = null, bestScore = Infinity;
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      if (!f.alive) continue;
      const d = U.dist(this.x, this.y, f.x, f.y);
      if (d > this.def.sightRange) continue;
      if (TP.fx.smokeBlocks(this.x, this.y, f.x, f.y)) continue;
      // armour is the priority target
      const score = d - (f.isVehicle ? 400 : 0) - (f.isPlayer ? 120 : 0);
      if (score < bestScore) { bestScore = score; best = f; }
    }
    return best;
  };

  Tank.prototype.drive = function (dt) {
    let goal = null;
    if (this.route && this.routeIndex < this.route.length) {
      goal = this.route[this.routeIndex];
      if (U.dist(this.x, this.y, goal.x, goal.y) < 46) {
        this.routeIndex++;
        goal = this.routeIndex < this.route.length ? this.route[this.routeIndex] : null;
      }
    } else if (this.guard && this.target) {
      // stay near the position being defended
      const d = U.dist(this.x, this.y, this.guard.x, this.guard.y);
      if (d > 260) goal = this.guard;
    }

    // stop to shoot at armour
    if (this.target && this.target.isVehicle && this.reload < 0.6) goal = null;

    if (!goal) {
      this.speed = U.damp(this.speed, 0, 0.14, dt);
    } else {
      const want = U.angleTo(this.x, this.y, goal.x, goal.y);
      const diff = U.angleDiff(this.angle, want);
      this.angle = U.rotateToward(this.angle, want, this.def.turnSpeed * dt);
      // slow down while turning hard
      const target = this.def.speed * U.clamp(1 - Math.abs(diff) / 1.6, 0.15, 1);
      this.speed = U.damp(this.speed, target, 0.08, dt);
    }

    if (Math.abs(this.speed) > 1) {
      const dx = Math.cos(this.angle) * this.speed * dt;
      const dy = Math.sin(this.angle) * this.speed * dt;
      // tanks shove through low obstacles rather than being stopped by a crate
      const p = this.world.terrain.moveCircle(this.x, this.y, this.radius * 0.7, dx, dy, true);
      const moved = U.dist(this.x, this.y, p.x, p.y);
      this.x = p.x; this.y = p.y;
      if (moved < Math.abs(this.speed) * dt * 0.3) this.speed *= 0.5;

      this.trackPhase += this.speed * dt * 0.1;
      // churned ground behind the tracks
      if (U.rand.chance(dt * 14)) {
        const back = this.angle + Math.PI;
        TP.fx.spawn({
          x: this.x + Math.cos(back) * 34 + U.rand.f(-14, 14),
          y: this.y + Math.sin(back) * 34 + U.rand.f(-14, 14),
          type: 'smoke', life: U.rand.f(0.5, 1.1),
          r0: 5, r1: 20, c0: '#8a7f68', c1: '#5b5344', a0: 0.24, a1: 0, drag: 0.92
        });
      }
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
    } else {
      this.vx = this.vy = 0;
    }
  };

  Tank.prototype.aimTurret = function (dt) {
    let want = this.angle;
    if (this.target) want = U.angleTo(this.x, this.y, this.target.x, this.target.y);
    this.turret = U.rotateToward(this.turret, want, this.def.turretSpeed * dt);
  };

  Tank.prototype.engage = function (dt) {
    const t = this.target;
    if (!t || !t.alive) return;
    const d = U.dist(this.x, this.y, t.x, t.y);
    const aimed = Math.abs(U.angleDiff(this.turret, U.angleTo(this.x, this.y, t.x, t.y))) < 0.09;

    // main gun: armour, or infantry at range
    if (aimed && this.reload <= 0 && (t.isVehicle || d > 190)) {
      this.fireMain(t);
      return;
    }

    // hull machine gun against infantry
    if (!t.isVehicle && d < this.def.mgRange && this.mgCooldown <= 0) {
      if (this.mgBurst <= 0) { this.mgBurst = U.rand.int(4, 9); }
      this.fireMg(t, d);
    }
  };

  Tank.prototype.fireMain = function (t) {
    this.reload = this.def.reload * U.rand.f(0.9, 1.15);
    const ang = this.turret + U.rand.f(-0.03, 0.03);
    const bl = this.def.turretLen / 2 + this.def.barrelLen;
    const mx = this.x + Math.cos(ang) * bl;
    const my = this.y + Math.sin(ang) * bl;

    this.world.shells.push(new TP.projectiles.Shell({
      x: mx, y: my,
      vx: Math.cos(ang) * this.def.shellSpeed,
      vy: Math.sin(ang) * this.def.shellSpeed,
      damage: this.def.shellDamage * (this.team === 'enemy' ? this.world.difficulty.enemyDamage : 1),
      radius: this.def.shellSplash,
      team: this.team,
      owner: this,
      big: true
    }));

    TP.fx.muzzleFlash(mx, my, ang, 3.4);
    TP.fx.addShake(6);
    this.muzzleTimer = 0.09;
    // recoil pushes the hull back slightly
    this.speed -= 20;
    TP.audio.play('tankFire', this.x, this.y, this.world.listener, { volume: 1, maxDistance: 2200 });
    for (let i = 0; i < 8; i++) {
      const a = ang + U.rand.spread() * 0.7;
      TP.fx.spawn({
        x: mx, y: my, vx: Math.cos(a) * U.rand.f(60, 260), vy: Math.sin(a) * U.rand.f(60, 260),
        type: 'smoke', life: U.rand.f(0.5, 1.2), r0: 7, r1: 30,
        c0: '#b5ac98', c1: '#6b6558', a0: 0.4, a1: 0, drag: 0.9
      });
    }
  };

  Tank.prototype.fireMg = function (t, d) {
    this.mgBurst--;
    this.mgCooldown = this.mgBurst > 0 ? 0.09 : U.rand.f(1.0, 2.2);
    const spread = 0.06 * U.rand.spread() + (d / this.def.mgRange) * 0.05 * U.rand.spread();
    const ang = U.angleTo(this.x, this.y, t.x, t.y) + spread;
    const mx = this.x + Math.cos(this.angle) * 30 + Math.cos(this.angle + 1.4) * 12;
    const my = this.y + Math.sin(this.angle) * 30 + Math.sin(this.angle + 1.4) * 12;

    this.world.spawnBullet({
      x: mx, y: my,
      vx: Math.cos(ang) * 1500, vy: Math.sin(ang) * 1500,
      damage: 22 * (this.team === 'enemy' ? this.world.difficulty.enemyDamage : 1),
      team: this.team, owner: this,
      range: this.def.mgRange, falloffStart: this.def.mgRange * 0.6, falloffMin: 0.7,
      tracer: U.rand.chance(0.4)
    });
    TP.fx.muzzleFlash(mx, my, ang, 0.8);
    TP.audio.play('mg', this.x, this.y, this.world.listener, { volume: 0.5, maxDistance: 1500 });
  };

  /* ------------------------------------------------------------ damage */
  Tank.prototype.hurt = function (amount, fromX, fromY, source, attacker, antiTank) {
    if (!this.alive) return false;

    // Small arms cannot hurt armour. Explosives and AT weapons can.
    let dmg = amount;
    if (!antiTank) dmg *= 0.06;
    dmg *= 1 - this.def.armour;
    if (dmg < 1) {
      // visible ricochet so the player learns rifles do not work here
      if (fromX !== undefined) {
        TP.fx.impact(this.x + U.rand.f(-18, 18), this.y + U.rand.f(-14, 14),
          U.angleTo(this.x, this.y, fromX, fromY), 'metal');
        if (U.rand.chance(0.35)) {
          TP.audio.play('ricochet', this.x, this.y, this.world.listener, { volume: 0.5 });
        }
      }
      return false;
    }

    this.health -= dmg;
    this.hurtFlash = 1;
    TP.fx.impact(this.x + U.rand.f(-16, 16), this.y + U.rand.f(-12, 12), 0, 'metal');

    if (this.health <= 0) { this.destroy(attacker); return true; }
    return false;
  };

  Tank.prototype.destroy = function (killer) {
    this.alive = false;
    this.deadTime = 0;
    this.target = null;
    TP.fx.explosion(this.x, this.y, 190, { shake: 20 });
    TP.fx.addFlash(0.4, '#ffcf90');
    TP.audio.play('explosion', this.x, this.y, this.world.listener, { volume: 1, size: 1.7 });
    // turret blown clear
    for (let i = 0; i < 14; i++) {
      const a = U.rand.angle();
      TP.fx.spawn({
        x: this.x, y: this.y,
        vx: Math.cos(a) * U.rand.f(140, 460), vy: Math.sin(a) * U.rand.f(140, 460),
        type: 'debris', life: U.rand.f(0.6, 1.3),
        r0: U.rand.f(2, 5), r1: 0.6, c0: '#5a544a', c1: '#221f1b',
        drag: 0.9, rot: U.rand.angle(), spin: U.rand.f(-12, 12)
      });
    }
    TP.fx.decal(this.x, this.y, 110, 'rgba(14,11,8,0.5)');
    this.world.onTankDestroyed(this, killer);
  };

  /* ------------------------------------------------------------ render */
  Tank.prototype.render = function (ctx) {
    const hull = TP.sprites.tankHull(this.tankId);
    const tur = TP.sprites.tankTurret(this.tankId);

    ctx.save();
    ctx.translate(this.x, this.y);

    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.save();
    ctx.rotate(this.angle);
    TP.sprites.roundRect(ctx, -this.def.len / 2 + 6, -this.def.wid / 2 + 8,
      this.def.len, this.def.wid + 16, 10);
    ctx.fill();
    ctx.restore();

    if (!this.alive) ctx.globalAlpha = 0.94;

    ctx.save();
    ctx.rotate(this.angle);
    ctx.drawImage(hull, -hull.cw / 2, -hull.ch / 2, hull.cw, hull.ch);
    ctx.restore();

    ctx.save();
    ctx.rotate(this.turret);
    ctx.drawImage(tur, -tur.pivotX, -tur.pivotY, tur.cw, tur.ch);
    ctx.restore();

    if (!this.alive) {
      // scorched over the top
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(20,16,12,0.55)';
      ctx.beginPath(); ctx.ellipse(0, 0, this.def.len * 0.44, this.def.wid * 0.52, 0, 0, U.TAU);
      ctx.fill();
    }

    ctx.restore();

    if (this.alive && this.hurtFlash > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(230,120,50,' + (this.hurtFlash * 0.25) + ')';
      ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, U.TAU); ctx.fill();
      ctx.restore();
    }
  };

  Tank.prototype.renderOverlay = function (ctx) {
    if (!this.alive) return;
    const w = 56, h = 5;
    const x = this.x - w / 2, y = this.y - this.def.wid / 2 - 22;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    const frac = U.clamp(this.health / this.maxHealth, 0, 1);
    ctx.fillStyle = this.team === 'ally' ? '#5da9d8' : (frac > 0.4 ? '#c8a13a' : '#c0522f');
    ctx.fillRect(x, y, w * frac, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  };

  TP.Tank = Tank;
})(window);
