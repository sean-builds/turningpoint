/* =========================================================================
   TURNING POINT — the battlefield
   Owns every entity, the camera, the update order and the render pipeline.
   Mission rules live in objectives.js; this file is the simulation.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  const DIFFICULTIES = {
    recruit:  { label: 'RECRUIT',  enemyAccuracy: 0.66, enemyDamage: 0.62, enemyCount: 0.8,  playerDamage: 1.15 },
    regular:  { label: 'REGULAR',  enemyAccuracy: 1.0,  enemyDamage: 1.0,  enemyCount: 1.0,  playerDamage: 1.0 },
    veteran:  { label: 'VETERAN',  enemyAccuracy: 1.22, enemyDamage: 1.35, enemyCount: 1.25, playerDamage: 0.92 }
  };
  TP.DIFFICULTIES = DIFFICULTIES;

  const TIME_TINTS = {
    day:   { colour: null, vis: 1.0 },
    dawn:  { colour: 'rgba(90,70,110,0.20)', vis: 0.9 },
    dusk:  { colour: 'rgba(120,60,30,0.24)', vis: 0.82 },
    night: { colour: 'rgba(10,18,48,0.60)', vis: 0.52 }
  };

  function World(opts) {
    this.mission = opts.mission;
    this.countryId = opts.countryId;
    this.difficulty = DIFFICULTIES[opts.difficulty || 'regular'];
    this.difficultyId = opts.difficulty || 'regular';
    this.onEvent = opts.onEvent || function () {};

    this.time = 0;
    this.elapsed = 0;
    this.paused = false;
    this.finished = false;
    this.outcome = null;

    /* ---- world ---- */
    this.terrain = TP.terrain.build(this.mission);
    TP.fx.init(this.terrain.w, this.terrain.h);

    const tod = TIME_TINTS[this.mission.timeOfDay || 'day'] || TIME_TINTS.day;
    this.timeTint = tod.colour;
    this.weather = this.mission.weather || 'clear';
    this.visibilityMul = tod.vis *
      (this.weather === 'fog' ? 0.62 : this.weather === 'rain' ? 0.85 :
       this.weather === 'snowfall' ? 0.78 : 1);

    /* ---- entities ---- */
    this.soldiers = [];       // every infantry unit including the player's allies
    this.tanks = [];
    this.planes = [];
    this.bullets = [];
    this.bulletPool = [];
    this.grenades = [];
    this.shells = [];
    this.bombs = [];
    this.charges = [];
    this.pickups = [];
    this.markers = [];        // objective world markers

    this.playerSide = [];     // things the enemy shoots at
    this.enemySide = [];      // things the player's side shoots at

    /* ---- player ---- */
    this.player = new TP.Player(this, this.countryId, this.mission.loadout);
    const sp = this.terrain.findOpen(this.mission.spawn.x, this.mission.spawn.y, 14);
    this.player.x = sp.x; this.player.y = sp.y;
    this.player.angle = this.mission.spawn.angle || 0;
    this.listener = this.player;
    this.playerSide.push(this.player);

    /* ---- camera ---- */
    this.camera = { x: 0, y: 0, w: 1280, h: 720, shakeX: 0, shakeY: 0 };
    this.centreCamera();

    /* ---- air support ---- */
    const country = TP.COUNTRIES[this.countryId];
    const airCfg = this.mission.airSupport;
    if (airCfg) {
      const bonus = (country.trait && country.trait.airStrikeBonus) || 0;
      this.airSupport = new TP.AirSupport(this, {
        charges: airCfg.charges + bonus,
        plane: airCfg.plane || country.aircraft[0],
        kind: airCfg.kind || 'bomb',
        delay: (airCfg.delay || 3.6) * ((country.trait && country.trait.airStrikeDelay) || 1)
      });
    } else {
      this.airSupport = null;
    }

    /* ---- run of play ---- */
    this.notifications = [];
    this.damageDirection = 0;
    this.damageDirTimer = 0;
    this.stats = {
      shotsFired: 0, shotsHit: 0,
      kills: 0, tanksDestroyed: 0,
      intelFound: 0, intelTotal: 0,
      objectivesDone: 0, objectivesTotal: 0,
      damageTaken: 0, timeTaken: 0
    };

    this.mrunner = new TP.MissionRunner(this, this.mission);
    this.mrunner.build();

    this.spawnFromMission();

    // pre-bake everything this mission can draw
    const factions = [this.countryId];
    (this.mission.enemyFactions || [this.mission.enemyFaction]).forEach((f) => {
      if (f && factions.indexOf(f) === -1) factions.push(f);
    });
    const weapons = [];
    factions.forEach((f) => {
      const c = TP.COUNTRIES[f];
      weapons.push(c.weapons.primary[0], c.weapons.primary[1], c.weapons.secondary, c.mg);
    });
    const tankIds = this.tanks.map((t) => t.tankId);
    const planeIds = [];
    if (this.airSupport) planeIds.push(this.airSupport.planeId);
    (this.mission.flyovers || []).forEach((f) => planeIds.push(f.plane));
    TP.sprites.prewarm(factions, weapons, tankIds, planeIds);

    this.flyoverTimer = U.rand.f(6, 16);
    this.ambientTimer = U.rand.f(2, 6);
  }

  /* ===================================================================== */
  /*  SPAWNING                                                             */
  /* ===================================================================== */
  World.prototype.spawnFromMission = function () {
    const m = this.mission;
    const mul = this.difficulty.enemyCount;

    (m.squads || []).forEach((squad) => {
      const count = Math.max(1, Math.round((squad.count || 3) * (squad.fixed ? 1 : mul)));
      for (let i = 0; i < count; i++) {
        const a = U.rand.angle(), d = U.rand.f(0, squad.spread || 90);
        const pos = this.terrain.findOpen(squad.x + Math.cos(a) * d, squad.y + Math.sin(a) * d, 13);
        this.addSoldier({
          faction: squad.faction || m.enemyFaction,
          team: squad.team || 'enemy',
          type: squad.types ? U.rand.pick(squad.types) : (squad.type || 'rifleman'),
          x: pos.x, y: pos.y,
          angle: squad.angle,
          patrol: squad.patrol,
          guard: squad.guard ? this.mrunner.markerById(squad.guard) : null,
          state: squad.state
        });
      }
    });

    (m.tanks || []).forEach((t) => {
      this.tanks.push(new TP.Tank(this, {
        tank: t.tank, team: t.team || 'enemy',
        x: t.x, y: t.y, angle: t.angle || 0,
        route: t.route, guard: t.guard ? this.mrunner.markerById(t.guard) : null,
        escort: t.escort, objectiveId: t.objectiveId, label: t.label
      }));
    });
    this.tanks.forEach((t) => {
      (t.team === 'enemy' ? this.enemySide : this.playerSide).push(t);
    });

    (m.pickups || []).forEach((p) => {
      this.pickups.push({
        kind: p.kind, x: p.x, y: p.y, taken: false,
        intel: p.intel || null, bob: U.rand.f(0, 6.28), radius: 22
      });
    });
  };

  World.prototype.addSoldier = function (opts) {
    const s = new TP.Soldier(this, opts);
    this.soldiers.push(s);
    (s.team === 'enemy' ? this.enemySide : this.playerSide).push(s);
    return s;
  };

  /** Reinforcements walk in from the edge nearest a point. */
  World.prototype.spawnReinforcements = function (o) {
    const count = Math.max(1, Math.round((o.count || 3) * this.difficulty.enemyCount));
    for (let i = 0; i < count; i++) {
      const a = U.rand.angle(), d = U.rand.f(0, o.spread || 70);
      const pos = this.terrain.findOpen(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 13);
      const s = this.addSoldier({
        faction: o.faction || this.mission.enemyFaction,
        team: o.team || 'enemy',
        type: o.types ? U.rand.pick(o.types) : (o.type || 'rifleman'),
        x: pos.x, y: pos.y,
        state: 'search'
      });
      s.lastSeen = { x: this.player.x, y: this.player.y };
      s.moveTarget = { x: this.player.x, y: this.player.y };
    }
  };

  /* ===================================================================== */
  /*  BULLETS                                                              */
  /* ===================================================================== */
  World.prototype.spawnBullet = function (o) {
    let b = this.bulletPool.pop();
    if (!b) b = new TP.projectiles.Bullet();
    b.set(o);
    this.bullets.push(b);
    if (o.team === 'player' && o.owner === this.player) this.stats.shotsFired++;
    return b;
  };

  World.prototype.updateBullets = function (dt) {
    const list = this.bullets;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.alive) continue;

      b.life -= dt;
      b.px = b.x; b.py = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const step = U.dist(b.px, b.py, b.x, b.y);
      b.travelled += step;

      if (b.life <= 0 || b.travelled > b.range) { b.alive = false; continue; }
      if (b.x < 0 || b.y < 0 || b.x > this.terrain.w || b.y > this.terrain.h) {
        b.alive = false; continue;
      }

      // hit an entity along the swept segment?
      const hit = this.bulletSweepHit(b);
      if (hit) {
        this.resolveBulletHit(b, hit);
        b.alive = false;
        continue;
      }

      // hit terrain?
      const prop = this.terrain.blocksSight(b.px, b.py, b.x, b.y);
      if (prop) {
        const kind = prop.type === 'rock' || prop.type === 'ruinwall' ||
                     prop.type === 'building' || prop.type === 'rubble' ||
                     prop.type === 'bunker' ? 'stone'
                   : prop.type === 'wreck' || prop.type === 'barrel' ||
                     prop.type === 'tankTrap' ? 'metal'
                   : prop.type === 'sandbags' ? 'dirt' : 'wood';
        TP.fx.impact(b.x, b.y, Math.atan2(b.vy, b.vx), kind);
        TP.audio.play('impact', b.x, b.y, this.listener, { volume: 0.35, maxDistance: 900 });
        b.alive = false;
        // near-miss cracks suppress soldiers behind cover
        this.suppressNear(b.x, b.y, 90, b.team);
        continue;
      }
    }

    // recycle
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      if (list[i].alive) list[w++] = list[i];
      else if (this.bulletPool.length < 400) this.bulletPool.push(list[i]);
    }
    list.length = w;
  };

  /** Sweep the bullet segment against every hostile entity. */
  World.prototype.bulletSweepHit = function (b) {
    const foes = b.team === 'player' ? this.enemySide : this.playerSide;
    let best = null, bestT = Infinity;

    for (let i = 0; i < foes.length; i++) {
      const e = foes[i];
      if (!e.alive) continue;
      if (e === b.owner) continue;
      const r = e.isVehicle ? e.radius * 0.86 : e.radius;
      const d = U.pointSegDist(e.x, e.y, b.px, b.py, b.x, b.y);
      if (d > r) continue;
      const t = U.dist2(b.px, b.py, e.x, e.y);
      if (t < bestT) { bestT = t; best = e; }
    }

    // friendly fire is off for allies but bullets still stop on tanks
    if (!best && b.team === 'player') {
      for (let i = 0; i < this.playerSide.length; i++) {
        const e = this.playerSide[i];
        if (!e.alive || !e.isVehicle || e === b.owner) continue;
        if (U.pointSegDist(e.x, e.y, b.px, b.py, b.x, b.y) < e.radius * 0.86) { best = e; break; }
      }
    }
    return best;
  };

  World.prototype.resolveBulletHit = function (b, target) {
    const d = b.travelled;
    const dmg = b.damageAt(d) * (b.team === 'player' && b.owner === this.player
      ? this.difficulty.playerDamage : 1);

    const fromX = b.px, fromY = b.py;
    const ang = Math.atan2(b.vy, b.vx);

    if (target.isVehicle) {
      const killed = target.hurt(dmg, fromX, fromY, 'bullet', b.owner, b.antiTank);
      if (b.owner === this.player && killed) this.stats.shotsHit++;
      return;
    }

    TP.fx.hitPuff(b.x, b.y, ang);
    TP.audio.play('impact', b.x, b.y, this.listener, { volume: 0.5, maxDistance: 900 });

    if (b.owner === this.player) {
      this.stats.shotsHit++;
      this.onEvent('hitmarker');
    }
    target.hurt(dmg, fromX, fromY, 'bullet', b.owner);
  };

  World.prototype.shellSweepHit = function (s) {
    const foes = s.team === 'player' ? this.enemySide : this.playerSide;
    for (let i = 0; i < foes.length; i++) {
      const e = foes[i];
      if (!e.alive || e === s.owner) continue;
      const r = e.isVehicle ? e.radius : e.radius + 3;
      if (U.pointSegDist(e.x, e.y, s.px, s.py, s.x, s.y) < r) return e;
    }
    return null;
  };

  World.prototype.suppressNear = function (x, y, radius, fromTeam) {
    for (let i = 0; i < this.soldiers.length; i++) {
      const s = this.soldiers[i];
      if (!s.alive || s.team === fromTeam) continue;
      const d = U.dist(s.x, s.y, x, y);
      if (d < radius) s.suppress(0.22 * (1 - d / radius));
    }
  };

  /* ===================================================================== */
  /*  AREA EFFECTS                                                         */
  /* ===================================================================== */
  World.prototype.applyExplosion = function (x, y, radius, damage, team, opts) {
    opts = opts || {};
    const all = this.soldiers.concat([this.player]);

    for (let i = 0; i < all.length; i++) {
      const e = all[i];
      if (!e.alive) continue;
      const d = U.dist(e.x, e.y, x, y);
      if (d > radius) continue;
      // cover between the blast and the target soaks a lot of it
      let falloff = 1 - d / radius;
      falloff *= falloff;
      if (this.terrain.blocksSight(x, y, e.x, e.y)) falloff *= 0.35;
      const dmg = damage * falloff;
      if (dmg < 2) continue;
      if (e === this.player) {
        e.hurt(dmg, x, y, opts.source || 'explosion');
      } else {
        e.hurt(dmg, x, y, opts.source || 'explosion', opts.owner || null);
        if (e.alive) { e.suppress(0.8 * falloff); e.stun(falloff * 0.5); }
      }
    }

    for (let i = 0; i < this.tanks.length; i++) {
      const t = this.tanks[i];
      if (!t.alive) continue;
      const d = U.dist(t.x, t.y, x, y);
      if (d > radius * 0.9) continue;
      let falloff = 1 - d / (radius * 0.9);
      falloff *= falloff;
      t.hurt(damage * falloff, x, y, opts.source || 'explosion', opts.owner || null,
        opts.antiTank !== false);
    }

    // destructible mission props
    this.mrunner.onExplosion(x, y, radius, damage);
  };

  World.prototype.applyFlash = function (x, y, radius, team) {
    // Player
    const dp = U.dist(this.player.x, this.player.y, x, y);
    if (dp < radius && !this.terrain.blocksSight(x, y, this.player.x, this.player.y)) {
      this.player.blind(1.4 * (1 - dp / radius));
    }
    for (let i = 0; i < this.soldiers.length; i++) {
      const s = this.soldiers[i];
      if (!s.alive || s.team === team) continue;
      const d = U.dist(s.x, s.y, x, y);
      if (d > radius) continue;
      if (this.terrain.blocksSight(x, y, s.x, s.y)) continue;
      const k = 1 - d / radius;
      s.stun(3.4 * k);
      s.suppress(1);
    }
  };

  /** Keeps soldiers from stacking on the same pixel. */
  World.prototype.separation = function (self) {
    let sx = 0, sy = 0;
    const list = this.soldiers;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === self || !o.alive) continue;
      const dx = self.x - o.x, dy = self.y - o.y;
      const d2 = dx * dx + dy * dy;
      const minD = 26;
      if (d2 > minD * minD || d2 < 0.01) continue;
      const d = Math.sqrt(d2);
      const push = (minD - d) / minD;
      sx += (dx / d) * push * 90;
      sy += (dy / d) * push * 90;
    }
    return { x: sx, y: sy };
  };

  /* ===================================================================== */
  /*  EVENTS                                                               */
  /* ===================================================================== */
  World.prototype.onSoldierKilled = function (s, killer, source) {
    if (killer === this.player) {
      this.stats.kills++;
      this.addScore(s.scoreValue, s.typeName);
      this.onEvent('kill', { type: s.typeName });
    }
    this.mrunner.onSoldierKilled(s, killer);

    // squadmates nearby notice
    for (let i = 0; i < this.soldiers.length; i++) {
      const o = this.soldiers[i];
      if (!o.alive || o.team !== s.team) continue;
      if (U.dist(o.x, o.y, s.x, s.y) < 260) {
        o.suppress(0.35);
        if (o.state === 'patrol') {
          o.lastSeen = killer ? { x: killer.x, y: killer.y } : { x: s.x, y: s.y };
          o.enter('alert');
        }
      }
    }
  };

  World.prototype.onTankDestroyed = function (t, killer) {
    if (killer === this.player || !killer) {
      if (t.team === 'enemy') {
        this.stats.tanksDestroyed++;
        this.addScore(600, 'tank');
        this.notify(t.label + ' DESTROYED', 'good');
      }
    }
    this.mrunner.onTankDestroyed(t);
  };

  World.prototype.onPlayerDeath = function (source) {
    TP.audio.play('fail', 0, 0, null, { volume: 1 });
    this.fail('You were killed in action.');
  };

  World.prototype.onEnemyAlerted = function (s) {
    this.mrunner.onEnemyAlerted(s);
  };

  World.prototype.onChargeDetonated = function (marker) {
    this.mrunner.onChargeDetonated(marker);
  };

  World.prototype.addScore = function (points, reason) {
    this.mrunner.score += Math.round(points);
  };

  World.prototype.notify = function (text, kind) {
    if (!text) return;
    this.notifications.push({ text: text, kind: kind || 'info', life: 3.4, max: 3.4 });
    if (this.notifications.length > 5) this.notifications.shift();
  };

  World.prototype.complete = function () {
    if (this.finished) return;
    this.finished = true;
    this.outcome = 'complete';
    this.stats.timeTaken = this.elapsed;
    TP.audio.stopCombat();
    this.onEvent('mission-complete');
  };

  World.prototype.fail = function (reason) {
    if (this.finished) return;
    this.finished = true;
    this.outcome = 'failed';
    this.failReason = reason;
    this.stats.timeTaken = this.elapsed;
    TP.audio.stopCombat();
    this.onEvent('mission-failed', { reason: reason });
  };

  /* ===================================================================== */
  /*  UPDATE                                                               */
  /* ===================================================================== */
  World.prototype.update = function (dt, input) {
    if (this.paused) return;
    this.time += dt;
    if (!this.finished) this.elapsed += dt;

    this.handleInput(input);

    this.player.update(dt, input);

    for (let i = 0; i < this.soldiers.length; i++) this.soldiers[i].update(dt);
    for (let i = 0; i < this.tanks.length; i++) this.tanks[i].update(dt);

    this.updateBullets(dt);

    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.update(this, dt);
      if (!g.alive) this.grenades.splice(i, 1);
    }
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.update(this, dt);
      if (!s.alive) this.shells.splice(i, 1);
    }
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      c.update(this, dt);
      if (!c.alive) this.charges.splice(i, 1);
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.update(dt);
      if (!b.alive) this.bombs.splice(i, 1);
    }
    for (let i = this.planes.length - 1; i >= 0; i--) {
      const p = this.planes[i];
      p.update(dt);
      if (!p.alive) this.planes.splice(i, 1);
    }

    if (this.airSupport) this.airSupport.update(dt);

    this.updatePickups(dt);
    this.mrunner.update(dt);

    TP.fx.update(dt);
    TP.audio.update(dt);

    this.updateCamera(dt, input);
    this.updateNotifications(dt);
    this.updateAtmosphere(dt);

    // prune bodies that have faded
    U.compact(this.soldiers, (s) => s.alive || s.deadTime < 30);
    this.playerSide = this.playerSide.filter((e) => e.alive || e.isPlayer || e.deadTime < 30);
    this.enemySide = this.enemySide.filter((e) => e.alive || e.deadTime < 30);
  };

  World.prototype.handleInput = function (input) {
    const p = this.player;
    if (!p.alive || this.finished) return;

    if (input.pressed('reload')) p.tryReload();
    if (input.pressed('slot1')) p.swapTo(0);
    if (input.pressed('slot2')) p.swapTo(1);
    if (input.pressed('frag')) p.startThrow('frag');
    if (input.pressed('smoke')) p.startThrow('smoke');
    if (input.pressed('flash')) p.startThrow('flash');

    // air support: B to arm, left click to place, B or right click to cancel
    if (this.airSupport) {
      if (input.pressed('special')) {
        if (this.airSupport.state === 'aiming') this.airSupport.cancel();
        else if (this.airSupport.canCall()) {
          this.airSupport.beginAiming();
          this.notify('SELECT TARGET AREA', 'support');
        } else if (this.airSupport.charges <= 0) {
          this.notify('NO AIR SUPPORT REMAINING', 'warn');
        }
      }
      if (this.airSupport.state === 'aiming') {
        if (input.pressed('fire')) {
          const wx = input.mouseX + this.camera.x;
          const wy = input.mouseY + this.camera.y;
          this.airSupport.confirm(wx, wy);
        }
        if (input.pressed('cancel')) this.airSupport.cancel();
      }
    }

    this.mrunner.handleInput(input);
  };

  World.prototype.updatePickups = function (dt) {
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (p.taken) continue;
      p.bob += dt * 2;
      const d = U.dist(this.player.x, this.player.y, p.x, p.y);
      p.inRange = d < p.radius + 16;
      // ammo and health are collected by walking over them
      if (p.inRange && (p.kind === 'ammo' || p.kind === 'health')) {
        if (p.kind === 'ammo') {
          if (this.player.giveAmmo(0.5)) {
            p.taken = true;
            this.notify('AMMUNITION RESUPPLIED', 'good');
            TP.audio.ui('pickup');
          }
        } else if (this.player.health < this.player.maxHealth) {
          this.player.heal(45);
          p.taken = true;
          this.notify('MEDICAL SUPPLIES', 'good');
          TP.audio.ui('pickup');
        }
      }
    }
  };

  World.prototype.updateNotifications = function (dt) {
    for (let i = this.notifications.length - 1; i >= 0; i--) {
      this.notifications[i].life -= dt;
      if (this.notifications[i].life <= 0) this.notifications.splice(i, 1);
    }
    this.damageDirTimer = Math.max(0, this.damageDirTimer - dt);
  };

  /** Scripted flyovers and distant battle noise keep the map feeling alive. */
  World.prototype.updateAtmosphere = function (dt) {
    if (this.finished) return;

    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = U.rand.f(6, 18);
      const a = U.rand.angle();
      const d = U.rand.f(900, 1600);
      TP.audio.play('distantBattle',
        this.player.x + Math.cos(a) * d, this.player.y + Math.sin(a) * d,
        this.listener, { volume: 0.55, maxDistance: 2400 });
    }

    const flyovers = this.mission.flyovers;
    if (!flyovers || !flyovers.length) return;
    this.flyoverTimer -= dt;
    if (this.flyoverTimer > 0) return;
    this.flyoverTimer = U.rand.f(14, 30);

    const f = U.rand.pick(flyovers);
    const edge = U.rand.angle();
    const dist = Math.max(this.terrain.w, this.terrain.h) * 0.8;
    const cx = this.terrain.w / 2, cy = this.terrain.h / 2;
    const sx = cx + Math.cos(edge) * dist;
    const sy = cy + Math.sin(edge) * dist;
    this.planes.push(new TP.Plane(this, {
      plane: f.plane,
      team: f.team || 'player',
      role: 'flyover',
      x: sx, y: sy,
      angle: U.angleTo(sx, sy, cx + U.rand.f(-300, 300), cy + U.rand.f(-300, 300)),
      altitude: f.altitude === undefined ? 1.4 : f.altitude,
      speedMul: 1,
      life: 18
    }));
  };

  /* ===================================================================== */
  /*  CAMERA                                                               */
  /* ===================================================================== */
  World.prototype.centreCamera = function () {
    this.camera.x = this.player.x - this.camera.w / 2;
    this.camera.y = this.player.y - this.camera.h / 2;
    this.clampCamera();
  };

  World.prototype.updateCamera = function (dt, input) {
    const p = this.player;
    // look a little way toward the cursor, so aiming reveals ground ahead
    const lookX = U.clamp((input.mouseX - this.camera.w / 2) * 0.22, -190, 190);
    const lookY = U.clamp((input.mouseY - this.camera.h / 2) * 0.22, -150, 150);

    const targetX = p.x + lookX - this.camera.w / 2;
    const targetY = p.y + lookY - this.camera.h / 2;

    this.camera.x = U.damp(this.camera.x, targetX, 0.16, dt);
    this.camera.y = U.damp(this.camera.y, targetY, 0.16, dt);
    this.clampCamera();

    this.camera.shakeX = TP.fx.shakeX;
    this.camera.shakeY = TP.fx.shakeY;
  };

  World.prototype.clampCamera = function () {
    const c = this.camera;
    if (this.terrain.w <= c.w) c.x = (this.terrain.w - c.w) / 2;
    else c.x = U.clamp(c.x, 0, this.terrain.w - c.w);
    if (this.terrain.h <= c.h) c.y = (this.terrain.h - c.h) / 2;
    else c.y = U.clamp(c.y, 0, this.terrain.h - c.h);
  };

  World.prototype.resize = function (w, h) {
    this.camera.w = w;
    this.camera.h = h;
    this.clampCamera();
  };

  World.prototype.view = function () {
    return {
      x: this.camera.x, y: this.camera.y,
      w: this.camera.w, h: this.camera.h
    };
  };

  /* ===================================================================== */
  /*  RENDER                                                               */
  /* ===================================================================== */
  World.prototype.render = function (ctx, input) {
    const cam = this.camera;
    const view = this.view();

    ctx.save();
    ctx.translate(-Math.round(cam.x + cam.shakeX), -Math.round(cam.y + cam.shakeY));

    // 1. ground and permanent damage
    this.terrain.renderGround(ctx, view);
    if (TP.fx.decalCanvas) {
      const decalScale = TP.fx.decalScale || 1;
      ctx.drawImage(TP.fx.decalCanvas,
        view.x * decalScale, view.y * decalScale, view.w * decalScale, view.h * decalScale,
        view.x, view.y, view.w, view.h);
    }

    // 2. objective ground markers, under everything else
    this.mrunner.renderGround(ctx, view);
    this.renderPickups(ctx, view);

    // 3. low-lying scenery
    if (!this._lowProps) { this._lowProps = []; this._tallProps = []; }
    this.terrain.collectVisible(view, this._lowProps, this._tallProps);
    this._lowProps.sort(byY);
    for (let i = 0; i < this._lowProps.length; i++) this.terrain.drawProp(ctx, this._lowProps[i]);

    // 4. ground-level particles (casings, debris)
    TP.fx.renderGround(ctx, view);

    // 5. entities, painter-sorted, dead first so bodies never cover the living
    const ents = this.collectEntities(view);
    for (let i = 0; i < ents.length; i++) ents[i].render(ctx);

    // 6. projectiles
    TP.projectiles.drawBullets(ctx, this.bullets);
    for (let i = 0; i < this.shells.length; i++) TP.projectiles.drawShell(ctx, this.shells[i]);
    for (let i = 0; i < this.grenades.length; i++) TP.projectiles.drawGrenade(ctx, this.grenades[i]);
    for (let i = 0; i < this.charges.length; i++) TP.projectiles.drawCharge(ctx, this.charges[i]);

    // 7. tall scenery over the top of entities
    this._tallProps.sort(byY);
    for (let i = 0; i < this._tallProps.length; i++) this.terrain.drawProp(ctx, this._tallProps[i]);

    // 8. fire, smoke and flashes
    TP.fx.renderOver(ctx, view);

    // 9. air
    for (let i = 0; i < this.bombs.length; i++) this.bombs[i].render(ctx);
    for (let i = 0; i < this.planes.length; i++) this.planes[i].render(ctx);

    // 10. lighting and weather
    this.renderLighting(ctx, view);

    // 11. world-space UI: markers, health pips, air-strike reticle
    this.mrunner.renderMarkers(ctx, view);
    for (let i = 0; i < ents.length; i++) {
      if (ents[i].renderOverlay) ents[i].renderOverlay(ctx);
    }
    if (this.airSupport) {
      this.airSupport.render(ctx, input.mouseX + cam.x, input.mouseY + cam.y);
    }

    ctx.restore();
  };

  function byY(a, b) { return a.y - b.y; }

  World.prototype.collectEntities = function (view) {
    if (!this._ents) this._ents = [];
    const out = this._ents;
    out.length = 0;
    const pad = 90;
    const inView = (e) => e.x > view.x - pad && e.x < view.x + view.w + pad &&
                          e.y > view.y - pad && e.y < view.y + view.h + pad;

    for (let i = 0; i < this.soldiers.length; i++) {
      if (inView(this.soldiers[i])) out.push(this.soldiers[i]);
    }
    for (let i = 0; i < this.tanks.length; i++) {
      if (inView(this.tanks[i])) out.push(this.tanks[i]);
    }
    if (inView(this.player)) out.push(this.player);

    // dead bodies sink to the bottom of the sort, then normal painter order
    out.sort((a, b) => {
      const ad = a.alive ? 1 : 0, bd = b.alive ? 1 : 0;
      if (ad !== bd) return ad - bd;
      return a.y - b.y;
    });
    return out;
  };

  World.prototype.renderPickups = function (ctx, view) {
    for (let i = 0; i < this.pickups.length; i++) {
      const p = this.pickups[i];
      if (p.taken) continue;
      if (p.x < view.x - 60 || p.x > view.x + view.w + 60 ||
          p.y < view.y - 60 || p.y > view.y + view.h + 60) continue;
      TP.hud.drawPickup(ctx, p, this.time);
    }
  };

  World.prototype.renderLighting = function (ctx, view) {
    const p = this.player;

    if (this.timeTint) {
      ctx.save();
      ctx.fillStyle = this.timeTint;
      ctx.fillRect(view.x, view.y, view.w, view.h);
      // the soldier carries his own pool of visibility at night
      if ((this.mission.timeOfDay || 'day') === 'night') {
        ctx.globalCompositeOperation = 'destination-out';
        const g = ctx.createRadialGradient(p.x, p.y, 40, p.x, p.y, 430);
        g.addColorStop(0, 'rgba(0,0,0,0.85)');
        g.addColorStop(0.6, 'rgba(0,0,0,0.35)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(view.x, view.y, view.w, view.h);
      }
      ctx.restore();
    }

    if (this.weather === 'fog') {
      ctx.save();
      ctx.fillStyle = 'rgba(186,192,196,0.30)';
      ctx.fillRect(view.x, view.y, view.w, view.h);
      ctx.globalCompositeOperation = 'destination-out';
      const g = ctx.createRadialGradient(p.x, p.y, 60, p.x, p.y, 520);
      g.addColorStop(0, 'rgba(0,0,0,0.8)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(view.x, view.y, view.w, view.h);
      ctx.restore();
    }

    if (this.terrain.theme.ambientTint) {
      ctx.save();
      ctx.fillStyle = this.terrain.theme.ambientTint;
      ctx.fillRect(view.x, view.y, view.w, view.h);
      ctx.restore();
    }

    // falling weather
    if (this.weather === 'rain' || this.weather === 'snowfall') {
      this.renderPrecipitation(ctx, view);
    }
  };

  World.prototype.renderPrecipitation = function (ctx, view) {
    const rain = this.weather === 'rain';
    const n = rain ? 190 : 130;
    const t = this.time;
    ctx.save();
    ctx.strokeStyle = rain ? 'rgba(180,200,220,0.30)' : 'rgba(240,246,252,0.72)';
    ctx.fillStyle = 'rgba(240,246,252,0.75)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < n; i++) {
      // deterministic pseudo-random streaks that scroll with time
      const seed = i * 97.13;
      const speed = rain ? 900 : 120;
      const drift = rain ? 180 : 40;
      const x = ((seed * 31.7 + t * drift) % (view.w + 60)) + view.x - 30;
      const y = ((seed * 57.3 + t * speed) % (view.h + 60)) + view.y - 30;
      if (rain) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 17);
        ctx.stroke();
      } else {
        const sway = Math.sin(t * 1.4 + seed) * 9;
        ctx.beginPath();
        ctx.arc(x + sway, y, 1.7, 0, U.TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  TP.World = World;
})(window);
