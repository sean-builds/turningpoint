/* =========================================================================
   TURNING POINT — enemy and allied infantry
   One AI class driven by a state machine and a per-type profile, rather than
   a dozen near-identical subclasses.

     PATROL -> ALERT -> ATTACK -> SEARCH -> REPOSITION -> DEAD

   Soldiers deliberately shoot imperfectly: they lead badly, pause between
   bursts, and their accuracy degrades with range, movement and suppression.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* Enemy archetypes. `weapon` resolves against the faction loadout. */
  const TYPES = {
    rifleman: {
      health: 100, speed: 96, weaponSlot: 'rifle', variant: 'soldier',
      sight: 620, accuracy: 0.62, burst: [1, 2], burstGap: [0.7, 1.5],
      aggression: 0.55, coverBias: 0.6, score: 100
    },
    smg: {
      health: 95, speed: 122, weaponSlot: 'smg', variant: 'soldier',
      sight: 520, accuracy: 0.5, burst: [4, 8], burstGap: [0.5, 1.1],
      aggression: 0.85, coverBias: 0.35, score: 110
    },
    mg: {
      health: 135, speed: 66, weaponSlot: 'mg', variant: 'soldier',
      sight: 700, accuracy: 0.55, burst: [8, 16], burstGap: [1.2, 2.4],
      aggression: 0.3, coverBias: 0.85, score: 160
    },
    grenadier: {
      health: 105, speed: 100, weaponSlot: 'rifle', variant: 'soldier',
      sight: 560, accuracy: 0.5, burst: [1, 2], burstGap: [0.9, 1.8],
      aggression: 0.6, coverBias: 0.5, grenades: 2, score: 140
    },
    antitank: {
      health: 110, speed: 88, weaponSlot: 'rifle', variant: 'soldier',
      sight: 620, accuracy: 0.5, burst: [1, 2], burstGap: [1.0, 1.9],
      aggression: 0.45, coverBias: 0.7, antiTank: true, score: 170
    },
    officer: {
      health: 130, speed: 104, weaponSlot: 'pistol', variant: 'officer',
      sight: 660, accuracy: 0.6, burst: [2, 3], burstGap: [0.8, 1.4],
      aggression: 0.5, coverBias: 0.6, rally: true, score: 220
    }
  };

  TP.ENEMY_TYPES = TYPES;

  function pickWeapon(country, slot) {
    if (slot === 'mg') return country.mg;
    if (slot === 'pistol') return country.weapons.secondary;
    if (slot === 'smg') return country.weapons.primary[1];
    return country.weapons.primary[0];
  }

  function Soldier(world, opts) {
    const type = TYPES[opts.type] || TYPES.rifleman;
    const country = TP.COUNTRIES[opts.faction];

    this.world = world;
    this.typeName = opts.type || 'rifleman';
    this.type = type;
    this.faction = opts.faction;
    this.country = country;
    this.team = opts.team || 'enemy';    // 'enemy' or 'ally'
    this.isPlayer = false;

    this.x = opts.x; this.y = opts.y;
    this.spawnX = opts.x; this.spawnY = opts.y;
    this.radius = 12;
    this.angle = opts.angle !== undefined ? opts.angle : U.rand.angle();

    this.maxHealth = type.health * (opts.healthMul || 1);
    this.health = this.maxHealth;
    this.alive = true;
    this.deadTime = 0;

    this.weaponId = opts.weapon || pickWeapon(country, type.weaponSlot);
    this.weapon = TP.WEAPONS[this.weaponId];
    this.ammo = this.weapon.mag;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.burstLeft = 0;
    this.burstGap = 0;

    this.state = opts.state || 'patrol';
    this.stateTime = 0;
    this.target = null;
    this.lastSeen = null;               // {x,y} last known enemy position
    this.alertLevel = 0;                // 0..1, fills while a target is visible
    this.suppression = 0;
    this.stunned = 0;
    this.reactionTimer = 0;

    this.moveTarget = null;
    this.coverSpot = null;
    this.repathTimer = 0;
    this.strafeDir = U.rand.sign();
    this.grenades = type.grenades || 0;
    this.grenadeCooldown = U.rand.f(3, 9);

    // patrol route
    this.patrol = opts.patrol || null;
    this.patrolIndex = 0;
    this.patrolWait = 0;

    this.guard = opts.guard || null;     // objective this soldier defends
    this.leash = opts.leash || 720;

    this.animPhase = 0;
    this.pose = 'idle';
    this.frame = 0;
    this.hurtFlash = 0;
    this.muzzleTimer = 0;
    this.footTimer = 0;

    this.scoreValue = type.score;
  }

  /* ------------------------------------------------------------ senses */
  Soldier.prototype.canSee = function (t) {
    if (!t || !t.alive) return false;
    const d = U.dist(this.x, this.y, t.x, t.y);
    let range = this.type.sight;

    // night, fog and weather cut sighting range
    range *= this.world.visibilityMul;
    // concealment where the target is standing
    range *= 1 - this.world.terrain.concealAt(t.x, t.y) * 0.55;
    // stunned soldiers barely see anything
    if (this.stunned > 0) range *= 0.28;
    // sprinting targets are easier to notice
    if (t.sprinting) range *= 1.18;

    if (d > range) return false;
    if (TP.fx.smokeBlocks(this.x, this.y, t.x, t.y)) return false;
    if (this.world.terrain.blocksSight(this.x, this.y, t.x, t.y)) return false;

    // rear arc awareness is poorer than the front
    const rel = Math.abs(U.angleDiff(this.angle, U.angleTo(this.x, this.y, t.x, t.y)));
    if (rel > 2.2 && d > range * 0.42) return false;

    return true;
  };

  Soldier.prototype.findTarget = function () {
    const w = this.world;
    const foes = this.team === 'enemy' ? w.playerSide : w.enemySide;
    let best = null, bestD = Infinity;
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      if (!f.alive) continue;
      const d = U.dist2(this.x, this.y, f.x, f.y);
      if (d < bestD && this.canSee(f)) { bestD = d; best = f; }
    }
    return best;
  };

  /* ------------------------------------------------------------- update */
  Soldier.prototype.update = function (dt) {
    if (!this.alive) { this.deadTime += dt; return; }

    this.stateTime += dt;
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.5);
    this.fireCooldown -= dt;
    this.burstGap -= dt;
    this.grenadeCooldown -= dt;
    this.repathTimer -= dt;
    this.muzzleTimer -= dt;
    this.suppression = Math.max(0, this.suppression - dt * 0.55);
    this.stunned = Math.max(0, this.stunned - dt);
    this.reactionTimer -= dt;

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this.ammo = this.weapon.mag;
    }

    // sighting
    const seen = this.findTarget();
    if (seen) {
      this.target = seen;
      this.lastSeen = { x: seen.x, y: seen.y };
      this.alertLevel = Math.min(1, this.alertLevel + dt * (this.stunned > 0 ? 0.5 : 2.2));
      if (this.state === 'patrol') this.enter('alert');
    } else {
      this.alertLevel = Math.max(0, this.alertLevel - dt * 0.35);
      if (this.target && !this.target.alive) this.target = null;
    }

    switch (this.state) {
      case 'patrol':      this.doPatrol(dt); break;
      case 'alert':       this.doAlert(dt, seen); break;
      case 'attack':      this.doAttack(dt, seen); break;
      case 'search':      this.doSearch(dt); break;
      case 'reposition':  this.doReposition(dt); break;
    }

    this.updateAnimation(dt);
  };

  Soldier.prototype.enter = function (state) {
    if (this.state === state) return;
    this.state = state;
    this.stateTime = 0;
    if (state === 'alert') {
      // a beat of hesitation before returning fire, so the player is never
      // instantly punished for stepping into view
      this.reactionTimer = U.rand.f(0.22, 0.62) + (1 - this.type.accuracy) * 0.3;
    }
    if (state === 'search' && this.lastSeen) {
      this.moveTarget = { x: this.lastSeen.x, y: this.lastSeen.y };
    }
    if (state === 'reposition') {
      this.coverSpot = null;
      this.repathTimer = 0;
    }
  };

  /* --------------------------------------------------------- behaviours */
  Soldier.prototype.doPatrol = function (dt) {
    if (this.patrol && this.patrol.length) {
      if (this.patrolWait > 0) { this.patrolWait -= dt; this.faceMove(dt, null); return; }
      const p = this.patrol[this.patrolIndex];
      if (U.dist(this.x, this.y, p.x, p.y) < 26) {
        this.patrolIndex = (this.patrolIndex + 1) % this.patrol.length;
        this.patrolWait = U.rand.f(0.8, 2.4);
        return;
      }
      this.moveToward(p.x, p.y, dt, this.type.speed * 0.55);
    } else if (this.guard) {
      // loiter around the position being guarded
      if (!this.moveTarget || U.dist(this.x, this.y, this.moveTarget.x, this.moveTarget.y) < 24) {
        if (this.patrolWait > 0) { this.patrolWait -= dt; return; }
        const a = U.rand.angle(), d = U.rand.f(30, 130);
        this.moveTarget = {
          x: this.guard.x + Math.cos(a) * d,
          y: this.guard.y + Math.sin(a) * d
        };
        this.patrolWait = U.rand.f(1.0, 3.0);
      }
      this.moveToward(this.moveTarget.x, this.moveTarget.y, dt, this.type.speed * 0.5);
    } else {
      // stand watch, scanning slowly
      this.angle += Math.sin(this.world.time * 0.5 + this.spawnX) * dt * 0.35;
      this.pose = 'idle';
    }
  };

  Soldier.prototype.doAlert = function (dt, seen) {
    // turn to face the threat, then open fire
    if (this.lastSeen) this.faceToward(this.lastSeen.x, this.lastSeen.y, dt, 6.5);
    if (this.reactionTimer <= 0) {
      if (seen) {
        this.enter('attack');
        this.world.onEnemyAlerted(this);
      } else {
        this.enter('search');
      }
    }
  };

  Soldier.prototype.doAttack = function (dt, seen) {
    const t = this.target;
    if (!t || !t.alive) { this.enter('search'); return; }

    if (!seen) {
      // lost sight — push to the last known position
      if (this.stateTime > 0.7) this.enter('search');
      return;
    }

    const d = U.dist(this.x, this.y, t.x, t.y);
    this.faceToward(t.x, t.y, dt, 7.5);

    // take cover if hurt, suppressed or naturally cautious
    const wantCover = (this.health < this.maxHealth * 0.55 ? 0.5 : 0) +
                      this.suppression * 0.5 + this.type.coverBias;
    if (wantCover > 0.75 && this.stateTime > 1.2 && U.rand.chance(dt * 0.6)) {
      this.enter('reposition');
      return;
    }

    // grenade when the target is behind cover at a sensible range
    if (this.grenades > 0 && this.grenadeCooldown <= 0 && d > 150 && d < 380 &&
        U.rand.chance(dt * 0.5)) {
      this.throwGrenade(t);
    }

    // manoeuvre: close in if aggressive, hold if not
    const ideal = this.weapon.class === 'smg' ? 170
      : this.weapon.class === 'pistol' ? 150
      : this.weapon.class === 'mg' ? 400 : 300;

    if (this.stunned > 0) {
      // stumble while stunned
      this.moveToward(this.x + U.rand.f(-40, 40), this.y + U.rand.f(-40, 40), dt, this.type.speed * 0.35);
    } else if (d > ideal * 1.35 && this.type.aggression > 0.4) {
      this.moveToward(t.x, t.y, dt, this.type.speed);
    } else if (d < ideal * 0.6) {
      const a = U.angleTo(t.x, t.y, this.x, this.y);
      this.moveToward(this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 80, dt, this.type.speed * 0.8);
    } else {
      // strafe to stay awkward to hit
      if (this.repathTimer <= 0) {
        this.repathTimer = U.rand.f(0.8, 1.8);
        this.strafeDir = U.rand.sign();
      }
      const a = U.angleTo(this.x, this.y, t.x, t.y) + Math.PI / 2 * this.strafeDir;
      this.moveToward(this.x + Math.cos(a) * 60, this.y + Math.sin(a) * 60, dt, this.type.speed * 0.55);
    }

    this.tryShoot(dt, t, d);
  };

  Soldier.prototype.doSearch = function (dt) {
    if (this.stateTime > 9) { this.enter('patrol'); this.target = null; return; }
    if (this.moveTarget) {
      const d = U.dist(this.x, this.y, this.moveTarget.x, this.moveTarget.y);
      if (d < 34) {
        // sweep the area, then pick a new spot nearby
        if (this.repathTimer <= 0) {
          this.repathTimer = U.rand.f(1.0, 2.2);
          const a = U.rand.angle(), dd = U.rand.f(60, 190);
          this.moveTarget = {
            x: U.clamp(this.moveTarget.x + Math.cos(a) * dd, 40, this.world.terrain.w - 40),
            y: U.clamp(this.moveTarget.y + Math.sin(a) * dd, 40, this.world.terrain.h - 40)
          };
        }
        this.angle += dt * 1.4 * this.strafeDir;
        this.pose = 'idle';
      } else {
        this.moveToward(this.moveTarget.x, this.moveTarget.y, dt, this.type.speed * 0.75);
      }
    } else {
      this.enter('patrol');
    }
  };

  Soldier.prototype.doReposition = function (dt) {
    const t = this.target;
    if (!t) { this.enter('search'); return; }

    if (!this.coverSpot || this.repathTimer <= 0) {
      this.repathTimer = 1.6;
      this.coverSpot = this.world.terrain.findCover(this.x, this.y, t.x, t.y, 300);
      if (!this.coverSpot) {
        // nothing to hide behind — back away instead
        const a = U.angleTo(t.x, t.y, this.x, this.y);
        this.coverSpot = { x: this.x + Math.cos(a) * 140, y: this.y + Math.sin(a) * 140 };
      }
    }

    const d = U.dist(this.x, this.y, this.coverSpot.x, this.coverSpot.y);
    if (d < 22 || this.stateTime > 4) {
      this.enter('attack');
      return;
    }
    this.moveToward(this.coverSpot.x, this.coverSpot.y, dt, this.type.speed * 1.05);

    // keep shooting on the move if the target is visible
    if (this.canSee(t)) {
      this.faceToward(t.x, t.y, dt, 5);
      this.tryShoot(dt, t, U.dist(this.x, this.y, t.x, t.y), 0.5);
    }
  };

  /* ------------------------------------------------------------ combat */
  Soldier.prototype.tryShoot = function (dt, t, d, accuracyPenalty) {
    if (this.reloadTimer > 0 || this.stunned > 0) return;
    if (this.ammo <= 0) {
      this.reloadTimer = this.weapon.reload * U.rand.f(0.95, 1.3);
      TP.audio.play('reload', this.x, this.y, this.world.listener, { volume: 0.45 });
      return;
    }
    if (d > this.weapon.range * 0.95) return;
    if (this.fireCooldown > 0) return;

    if (this.burstLeft <= 0) {
      if (this.burstGap > 0) return;
      this.burstLeft = U.rand.int(this.type.burst[0], this.type.burst[1]);
    }

    // must actually be facing the target
    const aimErr = Math.abs(U.angleDiff(this.angle, U.angleTo(this.x, this.y, t.x, t.y)));
    if (aimErr > 0.30) return;

    this.fireShot(t, d, accuracyPenalty || 0);
  };

  Soldier.prototype.fireShot = function (t, d, penalty) {
    const w = this.weapon;
    this.ammo--;
    this.burstLeft--;
    this.fireCooldown = 60 / w.rpm;
    if (w.mode === 'bolt') this.fireCooldown = Math.max(this.fireCooldown, w.cycle || 0.7);
    if (this.burstLeft <= 0) {
      this.burstGap = U.rand.f(this.type.burstGap[0], this.type.burstGap[1]);
    }

    /* Accuracy model — deliberately imperfect.
       Skill, range, suppression and the target's movement all widen the cone. */
    let acc = this.type.accuracy * this.world.difficulty.enemyAccuracy;
    acc *= 1 - penalty;
    acc *= 1 - this.suppression * 0.45;
    acc *= U.clamp(1 - (d / w.range) * 0.55, 0.32, 1);
    if (t.sprinting) acc *= 0.82;
    acc = U.clamp(acc, 0.05, 0.95);

    // cone half-angle in radians: good shots ~1.5deg, poor ones ~11deg
    const coneDeg = U.lerp(11, 1.3, acc);
    const spread = (coneDeg * Math.PI / 180) * U.rand.spread();

    // slight lead on a moving target, imperfectly applied
    const travel = d / w.bulletSpeed;
    const leadX = (t.vx || 0) * travel * U.rand.f(0.2, 0.9);
    const leadY = (t.vy || 0) * travel * U.rand.f(0.2, 0.9);
    const ang = U.angleTo(this.x, this.y, t.x + leadX, t.y + leadY) + spread;

    const off = TP.sprites.muzzleOffset(this.weaponId);
    const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    const mx = this.x + off.x * cos - off.y * sin;
    const my = this.y + off.x * sin + off.y * cos;

    this.world.spawnBullet({
      x: mx, y: my,
      vx: Math.cos(ang) * w.bulletSpeed,
      vy: Math.sin(ang) * w.bulletSpeed,
      damage: w.damage * this.world.difficulty.enemyDamage,
      team: this.team,
      owner: this,
      weapon: w,
      range: w.range,
      falloffStart: w.falloffStart,
      falloffMin: w.falloffMin,
      tracer: U.rand.chance(w.tracer * 1.4)
    });

    TP.fx.muzzleFlash(mx, my, ang, w.class === 'pistol' ? 0.6 : 0.9);
    this.muzzleTimer = 0.05;
    TP.audio.play(w.sound, this.x, this.y, this.world.listener, { volume: 0.7, maxDistance: 1700 });
  };

  Soldier.prototype.throwGrenade = function (t) {
    if (this.world.terrain.blocksSight(this.x, this.y, t.x, t.y)) return;
    this.grenades--;
    this.grenadeCooldown = U.rand.f(8, 16);
    const d = U.dist(this.x, this.y, t.x, t.y);
    // aim at where the target is heading, with a generous error
    const ang = U.angleTo(this.x, this.y, t.x, t.y) + U.rand.f(-0.16, 0.16);
    const speed = U.clamp(d * 1.25, 180, 560);
    this.world.grenades.push(new TP.projectiles.Grenade({
      type: 'frag',
      x: this.x + Math.cos(ang) * 16,
      y: this.y + Math.sin(ang) * 16,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      vz: 150,
      team: this.team,
      owner: this
    }));
    this.world.notify(this.team === 'enemy' ? 'GRENADE!' : null, 'warn');
  };

  /* ---------------------------------------------------------- movement */
  Soldier.prototype.moveToward = function (tx, ty, dt, speed) {
    const a = U.angleTo(this.x, this.y, tx, ty);
    let vx = Math.cos(a) * speed;
    let vy = Math.sin(a) * speed;

    // simple obstacle avoidance: if blocked ahead, slide around it
    const probe = 26;
    const ahead = this.world.terrain.collides(
      this.x + Math.cos(a) * probe, this.y + Math.sin(a) * probe, this.radius);
    if (ahead) {
      const side = this.strafeDir;
      const na = a + side * 1.1;
      vx = Math.cos(na) * speed;
      vy = Math.sin(na) * speed;
    }

    // keep out of each other's pockets
    const sep = this.world.separation(this);
    vx += sep.x; vy += sep.y;

    const p = this.world.terrain.moveCircle(this.x, this.y, this.radius, vx * dt, vy * dt);
    const moved = U.dist(this.x, this.y, p.x, p.y);
    this.x = p.x; this.y = p.y;
    this.vx = vx; this.vy = vy;

    if (moved > 0.4) {
      this.animPhase += (speed / 46) * dt;
      this.pose = speed > this.type.speed * 0.9 ? 'walk' : 'walk';
      this.frame = Math.floor(this.animPhase) % 8;
      this.footTimer -= dt;
      if (this.footTimer <= 0) {
        this.footTimer = 0.42;
        TP.audio.play('footstep', this.x, this.y, this.world.listener,
          { volume: 0.22, maxDistance: 420 });
      }
    } else {
      this.pose = 'idle';
    }

    // face the direction of travel unless engaging
    if (!this.target || this.state === 'patrol') this.faceToward(tx, ty, dt, 5);
  };

  Soldier.prototype.faceToward = function (tx, ty, dt, rate) {
    const want = U.angleTo(this.x, this.y, tx, ty);
    this.angle = U.rotateToward(this.angle, want, (rate || 5) * dt);
  };

  Soldier.prototype.faceMove = function () { this.pose = 'idle'; };

  Soldier.prototype.updateAnimation = function (dt) {
    if (this.pose !== 'walk') { this.frame = 0; }
  };

  /* ---------------------------------------------------------- damage */
  Soldier.prototype.hurt = function (amount, fromX, fromY, source, attacker) {
    if (!this.alive) return false;
    this.health -= amount;
    this.hurtFlash = 1;
    this.suppression = Math.min(1, this.suppression + 0.4);

    // being shot at gives away the shooter's position
    if (fromX !== undefined && !this.target) {
      this.lastSeen = { x: fromX, y: fromY };
      if (this.state === 'patrol') this.enter('alert');
      else if (this.state === 'search') this.moveTarget = { x: fromX, y: fromY };
    }
    if (attacker && attacker.alive) this.target = attacker;

    if (this.health <= 0) {
      this.die(attacker, source);
      return true;
    }
    return false;
  };

  Soldier.prototype.suppress = function (amount) {
    this.suppression = Math.min(1, this.suppression + amount);
    if (this.state === 'patrol' && this.suppression > 0.5) this.enter('alert');
  };

  Soldier.prototype.stun = function (seconds) {
    this.stunned = Math.max(this.stunned, seconds);
    this.suppression = 1;
    this.burstGap = Math.max(this.burstGap, seconds * 0.7);
  };

  Soldier.prototype.die = function (killer, source) {
    this.alive = false;
    this.state = 'dead';
    this.pose = 'dead';
    this.health = 0;
    this.world.onSoldierKilled(this, killer, source);
  };

  /* ---------------------------------------------------------- render */
  Soldier.prototype.render = function (ctx) {
    const scale = 1.2;
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.fillStyle = this.alive ? 'rgba(0,0,0,0.32)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 14, 9.5, 0, 0, U.TAU);
    ctx.fill();

    ctx.rotate(this.angle);
    ctx.scale(scale, scale);

    if (!this.alive) ctx.globalAlpha = U.clamp(1 - (this.deadTime - 22) / 6, 0.25, 1);

    TP.sprites.drawSoldierFull(ctx, {
      faction: this.faction,
      variant: this.type.variant,
      pose: this.alive ? this.pose : 'dead',
      frame: this.frame,
      weaponId: this.weaponId,
      armMode: this.reloadTimer > 0 ? 'reload' : 'aim',
      armT: this.reloadTimer > 0 ? 1 - this.reloadTimer / this.weapon.reload : 0
    });
    ctx.restore();

    if (!this.alive) return;

    // hit flash
    if (this.hurtFlash > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(220,70,40,' + (this.hurtFlash * 0.35) + ')';
      ctx.beginPath(); ctx.arc(this.x, this.y, 17, 0, U.TAU); ctx.fill();
      ctx.restore();
    }

    // stunned indicator
    if (this.stunned > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const n = 3;
      for (let i = 0; i < n; i++) {
        const a = this.world.time * 5 + (i / n) * U.TAU;
        ctx.fillStyle = 'rgba(255,240,180,0.7)';
        ctx.beginPath();
        ctx.arc(this.x + Math.cos(a) * 15, this.y - 22 + Math.sin(a) * 5, 2.2, 0, U.TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  };

  /** Small health pip drawn above wounded enemies so damage is legible. */
  Soldier.prototype.renderOverlay = function (ctx) {
    if (!this.alive) return;
    if (this.health >= this.maxHealth) return;
    const w = 26, h = 3.4;
    const x = this.x - w / 2, y = this.y - 30;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    const frac = U.clamp(this.health / this.maxHealth, 0, 1);
    ctx.fillStyle = this.team === 'ally' ? '#5da9d8'
      : (frac > 0.5 ? '#c8a13a' : '#c0522f');
    ctx.fillRect(x, y, w * frac, h);
  };

  TP.Soldier = Soldier;
})(window);
