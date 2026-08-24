/* =========================================================================
   TURNING POINT — mission objectives
   A small stage machine. Objectives sharing a stage number are active
   together; when all of them are done the runner advances. Optional
   objectives (intel) never block progress.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* ===================================================================== */
  /*  OBJECTIVE STRUCTURE ARTWORK                                          */
  /* ===================================================================== */
  const structCache = new Map();

  function bakeStruct(key, w, h, draw) {
    let c = structCache.get(key);
    if (c) return c;
    c = U.makeCanvas(w * 2, h * 2);
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.translate(w / 2, h / 2);
    draw(ctx);
    c.cw = w; c.ch = h;
    structCache.set(key, c);
    return c;
  }

  const rr = (ctx, x, y, w, h, r) => TP.sprites.roundRect(ctx, x, y, w, h, r);
  const ell = (ctx, x, y, rx, ry, rot) => TP.sprites.ellipse(ctx, x, y, rx, ry, rot);

  const STRUCTURES = {
    /* A field gun seen from above: trail legs, wheels, shield, long barrel. */
    artillery(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      rr(ctx, -34, -20, 84, 42, 8); ctx.fill();

      // split trail legs pointing rearward
      ctx.strokeStyle = '#5a5c4e'; ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-6, -4); ctx.lineTo(-40, -20);
      ctx.moveTo(-6, 4);  ctx.lineTo(-40, 20);
      ctx.stroke();
      ctx.strokeStyle = '#43453a'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-6, -4); ctx.lineTo(-40, -20);
      ctx.moveTo(-6, 4);  ctx.lineTo(-40, 20);
      ctx.stroke();
      // spades
      ctx.fillStyle = '#33352c';
      rr(ctx, -46, -24, 9, 9, 2); ctx.fill();
      rr(ctx, -46, 15, 9, 9, 2); ctx.fill();

      // wheels
      [-1, 1].forEach((s) => {
        ctx.save();
        ctx.translate(2, s * 19);
        ell(ctx, 0, 0, 11, 6.5);
        const g = ctx.createLinearGradient(0, -7, 0, 7);
        g.addColorStop(0, '#4b4d44'); g.addColorStop(1, '#24261f');
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = 'rgba(150,150,140,0.35)'; ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * U.TAU;
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 5); ctx.stroke();
        }
        ctx.restore();
      });

      // gun shield
      ctx.save();
      const sg = ctx.createLinearGradient(0, -22, 0, 22);
      sg.addColorStop(0, '#6a6c5c'); sg.addColorStop(0.5, '#54564a'); sg.addColorStop(1, '#33352c');
      ctx.fillStyle = sg;
      rr(ctx, 4, -22, 13, 44, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,8,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();

      // breech and barrel
      ctx.fillStyle = '#494b40';
      rr(ctx, -4, -7, 22, 14, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
      const bg = ctx.createLinearGradient(0, -4, 0, 4);
      bg.addColorStop(0, '#61635a'); bg.addColorStop(0.5, '#4a4c44'); bg.addColorStop(1, '#2b2d27');
      ctx.fillStyle = bg;
      rr(ctx, 14, -4.2, 46, 8.4, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#25272a';
      rr(ctx, 56, -5.4, 8, 10.8, 2); ctx.fill();

      // ammunition stacked beside the gun
      ctx.fillStyle = '#6b5a34';
      [[-16, -26], [-8, -28], [-16, 26]].forEach((p) => {
        rr(ctx, p[0], p[1], 12, 6, 2); ctx.fill();
      });
    },

    /* Radio / signals post: table, set, aerial mast, sandbag ring. */
    radio(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ell(ctx, 3, 5, 32, 26); ctx.fill();
      // sandbag ring
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * U.TAU;
        const x = Math.cos(a) * 28, y = Math.sin(a) * 22;
        const g = ctx.createLinearGradient(0, y - 5, 0, y + 5);
        g.addColorStop(0, '#a89a6e'); g.addColorStop(1, '#635a3c');
        ctx.fillStyle = g;
        ell(ctx, x, y, 7, 5, a);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,26,18,0.5)'; ctx.lineWidth = 0.9; ctx.stroke();
      }
      // table
      ctx.fillStyle = '#6b5231';
      rr(ctx, -14, -10, 28, 20, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,10,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
      // radio set
      ctx.fillStyle = '#4a5040';
      rr(ctx, -9, -7, 18, 14, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,8,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = '#2a2e26';
      rr(ctx, -6, -4, 7, 5, 1); ctx.fill();
      ctx.fillStyle = '#c9a227';
      ell(ctx, 4, -1, 2, 2); ctx.fill();
      ell(ctx, 4, 4, 2, 2); ctx.fill();
      // aerial
      ctx.strokeStyle = '#8a8a80'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(26, -30); ctx.stroke();
      ctx.strokeStyle = 'rgba(60,60,55,0.6)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(26, -30); ctx.lineTo(-6, -20); ctx.stroke();
    },

    /* Supply depot: crates, drums and a tarpaulin. */
    depot(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      rr(ctx, -38, -28, 84, 60, 6); ctx.fill();
      // tarpaulin
      const tg = ctx.createLinearGradient(0, -30, 0, 30);
      tg.addColorStop(0, '#6d6a4e'); tg.addColorStop(1, '#43412f');
      ctx.fillStyle = tg;
      rr(ctx, -40, -30, 52, 58, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(14,12,8,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(20,18,12,0.4)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-14, -30); ctx.lineTo(-14, 28);
      ctx.moveTo(-40, -2); ctx.lineTo(12, -2);
      ctx.stroke();
      // crates
      [[18, -20], [34, -14], [20, 4], [36, 12]].forEach((p, i) => {
        ctx.save();
        ctx.translate(p[0], p[1]);
        ctx.rotate(i * 0.3);
        const g = ctx.createLinearGradient(0, -11, 0, 11);
        g.addColorStop(0, '#9a7440'); g.addColorStop(1, '#553d1f');
        ctx.fillStyle = g;
        rr(ctx, -11, -9, 22, 18, 2); ctx.fill();
        ctx.strokeStyle = 'rgba(30,22,12,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = 'rgba(50,36,18,0.6)'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
        ctx.restore();
      });
      // fuel drums
      [[6, 24], [-6, 26]].forEach((p) => {
        const g = ctx.createRadialGradient(p[0] - 3, p[1] - 3, 1, p[0], p[1], 9);
        g.addColorStop(0, '#7d6a4a'); g.addColorStop(1, '#3a3021');
        ctx.fillStyle = g;
        ell(ctx, p[0], p[1], 8, 8); ctx.fill();
        ctx.strokeStyle = 'rgba(20,16,10,0.75)'; ctx.lineWidth = 1.2; ctx.stroke();
      });
    },

    /* Anti-aircraft gun on a cruciform mount. */
    flak(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.40)';
      ell(ctx, 3, 4, 30, 28); ctx.fill();
      // cruciform base
      ctx.fillStyle = '#4e5044';
      [0, Math.PI / 2].forEach((a) => {
        ctx.save(); ctx.rotate(a);
        rr(ctx, -30, -6, 60, 12, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.restore();
      });
      // turntable
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 17);
      g.addColorStop(0, '#6b6d5e'); g.addColorStop(1, '#35372e');
      ctx.fillStyle = g;
      ell(ctx, 0, 0, 17, 17); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,8,0.85)'; ctx.lineWidth = 1.6; ctx.stroke();
      // seats
      ctx.fillStyle = '#33352c';
      ell(ctx, -8, -11, 5, 4); ctx.fill();
      ell(ctx, -8, 11, 5, 4); ctx.fill();
      // barrels elevated skyward, drawn foreshortened
      ctx.save();
      ctx.rotate(-0.5);
      [-4, 4].forEach((o) => {
        const bg = ctx.createLinearGradient(0, o - 3, 0, o + 3);
        bg.addColorStop(0, '#63655a'); bg.addColorStop(1, '#2c2e28');
        ctx.fillStyle = bg;
        rr(ctx, 6, o - 3, 40, 6, 2.5); ctx.fill();
        ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();
      });
      ctx.restore();
    },

    /* A span of bridge decking with girders. */
    bridge(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      rr(ctx, -58, -30, 124, 64, 4); ctx.fill();
      const g = ctx.createLinearGradient(0, -32, 0, 32);
      g.addColorStop(0, '#7a7166'); g.addColorStop(0.5, '#5e564d'); g.addColorStop(1, '#3d382f');
      ctx.fillStyle = g;
      rr(ctx, -60, -32, 124, 64, 4); ctx.fill();
      ctx.strokeStyle = 'rgba(12,12,10,0.85)'; ctx.lineWidth = 2; ctx.stroke();
      // planking
      ctx.strokeStyle = 'rgba(30,26,20,0.45)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = -56; x < 62; x += 9) { ctx.moveTo(x, -30); ctx.lineTo(x, 30); }
      ctx.stroke();
      // side girders
      ctx.fillStyle = '#4a4740';
      rr(ctx, -60, -34, 124, 7, 2); ctx.fill();
      rr(ctx, -60, 27, 124, 7, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(180,178,170,0.2)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = -56; x < 62; x += 16) {
        ctx.moveTo(x, -34); ctx.lineTo(x + 8, -27);
        ctx.moveTo(x, 34); ctx.lineTo(x + 8, 27);
      }
      ctx.stroke();
    },

    /* Fortified machine-gun nest. */
    nest(ctx) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ell(ctx, 3, 5, 34, 28); ctx.fill();
      for (let i = 0; i < 14; i++) {
        const a = -0.9 + (i / 13) * (Math.PI + 1.8);
        const x = Math.cos(a) * 30, y = Math.sin(a) * 24;
        const g = ctx.createLinearGradient(0, y - 6, 0, y + 6);
        g.addColorStop(0, '#a89a6e'); g.addColorStop(1, '#5f5638');
        ctx.fillStyle = g;
        ell(ctx, x, y, 8, 5.6, a);
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,26,18,0.55)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.fillStyle = 'rgba(30,28,22,0.55)';
      ell(ctx, 0, 0, 22, 17); ctx.fill();
      // the gun itself
      ctx.save();
      ctx.rotate(0.2);
      ctx.fillStyle = '#3f423a';
      rr(ctx, -6, -3, 34, 6, 2); ctx.fill();
      ctx.strokeStyle = 'rgba(10,10,8,0.8)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.strokeStyle = '#3f423a'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-2, 0); ctx.lineTo(-12, -8);
      ctx.moveTo(-2, 0); ctx.lineTo(-12, 8);
      ctx.stroke();
      ctx.restore();
    }
  };

  function structSprite(kind) {
    const sizes = {
      artillery: [150, 110], radio: [90, 90], depot: [120, 90],
      flak: [110, 110], bridge: [150, 110], nest: [96, 88]
    };
    const s = sizes[kind] || [110, 110];
    return bakeStruct('st|' + kind, s[0], s[1], STRUCTURES[kind] || STRUCTURES.depot);
  }

  /* ===================================================================== */
  /*  MISSION RUNNER                                                       */
  /* ===================================================================== */
  function MissionRunner(world, mission) {
    this.world = world;
    this.mission = mission;
    this.objectives = [];
    this.markers = [];
    this.stage = 0;
    this.score = 0;
    this.intelFound = [];
    this.banner = null;
    this.bannerTimer = 0;
    this.plantTarget = null;
    this.plantProgress = 0;
    this.interactHint = null;
    this.timers = {};
  }

  MissionRunner.prototype.build = function () {
    const defs = this.mission.objectives || [];
    let intelTotal = 0;
    (this.mission.pickups || []).forEach((p) => { if (p.kind === 'intel') intelTotal++; });
    this.world.stats.intelTotal = intelTotal;

    defs.forEach((d, i) => {
      const o = Object.assign({
        id: d.id || ('obj' + i),
        stage: d.stage === undefined ? i : d.stage,
        state: 'locked',
        progress: 0,
        count: d.count || 1,
        done: 0,
        optional: !!d.optional,
        radius: d.radius || 110
      }, d);

      // structures that must be destroyed get a physical presence
      if (o.type === 'destroy') {
        o.structure = o.structure || 'artillery';
        o.sprite = structSprite(o.structure);
        o.hp = o.hp || 0;              // 0 = must be blown with a charge
        o.destroyed = false;
        o.charged = false;
        o.ang = o.ang || 0;
      }
      if (o.type === 'capture') { o.captureTime = o.captureTime || 5; }
      if (o.type === 'defend') { o.timeLeft = o.duration || 60; o.waveTimer = 3; o.waveIndex = 0; }
      if (o.type === 'survive') { o.timeLeft = o.duration || 60; o.waveTimer = 4; }

      this.objectives.push(o);
      if (o.x !== undefined) this.markers.push(o);
    });

    this.world.stats.objectivesTotal = this.objectives.filter((o) => !o.optional).length;
    this.activateStage();
  };

  MissionRunner.prototype.markerById = function (id) {
    for (let i = 0; i < this.objectives.length; i++) {
      if (this.objectives[i].id === id) return this.objectives[i];
    }
    return null;
  };

  MissionRunner.prototype.activateStage = function () {
    let any = false;
    this.objectives.forEach((o) => {
      if (o.stage === this.stage && o.state === 'locked') {
        o.state = 'active';
        any = true;
        if (o.onActivate) this.runScript(o.onActivate);
      }
    });
    if (any) {
      const first = this.activeObjectives()[0];
      if (first) {
        this.showBanner('OBJECTIVE', first.label);
        TP.audio.ui('objective');
      }
    }
    return any;
  };

  MissionRunner.prototype.activeObjectives = function () {
    return this.objectives.filter((o) => o.state === 'active');
  };

  MissionRunner.prototype.currentObjective = function () {
    const a = this.activeObjectives().filter((o) => !o.optional);
    return a.length ? a[0] : this.activeObjectives()[0];
  };

  MissionRunner.prototype.completeObjective = function (o) {
    if (o.state !== 'active') return;
    o.state = 'done';
    if (!o.optional) {
      this.world.stats.objectivesDone++;
      this.score += o.score || 500;
      this.showBanner('OBJECTIVE COMPLETE', o.label);
      TP.audio.ui('objective');
    }
    if (o.onComplete) this.runScript(o.onComplete);
    this.checkStage();
  };

  MissionRunner.prototype.failObjective = function (o, reason) {
    if (o.state !== 'active') return;
    o.state = 'failed';
    if (!o.optional) this.world.fail(reason || (o.label + ' failed.'));
  };

  MissionRunner.prototype.checkStage = function () {
    const blocking = this.objectives.filter(
      (o) => o.stage === this.stage && !o.optional && o.state !== 'done' && o.state !== 'failed');
    if (blocking.length) return;

    this.stage++;
    if (!this.activateStage()) {
      // no further stages: are there any objectives left anywhere?
      const remaining = this.objectives.filter(
        (o) => !o.optional && o.state !== 'done' && o.state !== 'failed');
      if (remaining.length === 0) {
        this.world.complete();
      } else {
        // stage numbers may skip; keep advancing until something activates
        let guard = 0;
        while (guard++ < 40 && !this.activateStage()) {
          this.stage++;
          if (this.stage > 40) break;
        }
      }
    }
  };

  /** Mission scripts are small declarative blobs, not code. */
  MissionRunner.prototype.runScript = function (script) {
    const w = this.world;
    if (script.notify) w.notify(script.notify, script.kind || 'info');
    if (script.reinforce) {
      (Array.isArray(script.reinforce) ? script.reinforce : [script.reinforce])
        .forEach((r) => w.spawnReinforcements(r));
    }
    if (script.spawnTank) {
      (Array.isArray(script.spawnTank) ? script.spawnTank : [script.spawnTank]).forEach((t) => {
        const tank = new TP.Tank(w, {
          tank: t.tank, team: t.team || 'enemy',
          x: t.x, y: t.y, angle: t.angle || 0, route: t.route, label: t.label
        });
        w.tanks.push(tank);
        (tank.team === 'enemy' ? w.enemySide : w.playerSide).push(tank);
        w.notify('ENEMY ARMOUR', 'warn');
      });
    }
    if (script.airSupport && w.airSupport) {
      w.airSupport.charges += script.airSupport;
      w.notify('AIR SUPPORT AVAILABLE', 'support');
    }
  };

  /* ------------------------------------------------------------- update */
  MissionRunner.prototype.update = function (dt) {
    const w = this.world;
    if (w.finished) return;

    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.interactHint = null;

    const active = this.activeObjectives();
    for (let i = 0; i < active.length; i++) {
      const o = active[i];
      switch (o.type) {
        case 'reach':     this.updateReach(o, dt); break;
        case 'capture':   this.updateCapture(o, dt); break;
        case 'destroy':   this.updateDestroy(o, dt); break;
        case 'eliminate': this.updateEliminate(o, dt); break;
        case 'killTank':  this.updateKillTank(o, dt); break;
        case 'defend':    this.updateDefend(o, dt); break;
        case 'survive':   this.updateSurvive(o, dt); break;
        case 'escort':    this.updateEscort(o, dt); break;
        case 'intel':     this.updateIntel(o, dt); break;
        case 'airstrike': this.updateAirstrike(o, dt); break;
      }
    }

    this.updateIntelPickups(dt);
    this.updateAirAttacks(dt);

    // escort tanks that must survive
    for (let i = 0; i < w.tanks.length; i++) {
      const t = w.tanks[i];
      if (t.escort && !t.alive && !t._failed) {
        t._failed = true;
        w.fail('The tank you were escorting was destroyed.');
      }
    }
  };

  /* Scripted hostile air attacks: strafing runs and dive-bombing on the
     player's position. Used where the threat is from the air rather than
     from enemy infantry. */
  MissionRunner.prototype.updateAirAttacks = function (dt) {
    const cfg = this.mission.airAttacks;
    if (!cfg) return;
    const w = this.world;
    if (this._airTimer === undefined) this._airTimer = cfg.firstDelay || 6;

    this._airTimer -= dt;
    if (this._airTimer > 0) return;
    this._airTimer = U.rand.f(cfg.interval ? cfg.interval[0] : 9,
                              cfg.interval ? cfg.interval[1] : 16);

    const p = w.player;
    let tx = p.x + U.rand.f(-160, 160);
    let ty = p.y + U.rand.f(-160, 160);
    tx = U.clamp(tx, 60, w.terrain.w - 60);
    ty = U.clamp(ty, 60, w.terrain.h - 60);

    const from = U.rand.angle();
    const dist = Math.max(w.terrain.w, w.terrain.h) * 0.8;
    const count = cfg.count || 1;
    const kind = U.rand.chance(cfg.bombChance === undefined ? 0.5 : cfg.bombChance)
      ? 'bomb' : 'strafe';

    w.notify('AIRCRAFT — TAKE COVER', 'warn');
    TP.audio.play('siren', p.x, p.y, w.listener, { volume: 0.6 });

    for (let i = 0; i < count; i++) {
      const sx = tx + Math.cos(from) * dist + Math.cos(from + Math.PI / 2) * (i - (count - 1) / 2) * 110;
      const sy = ty + Math.sin(from) * dist + Math.sin(from + Math.PI / 2) * (i - (count - 1) / 2) * 110;
      const plane = new TP.Plane(w, {
        plane: cfg.plane,
        team: 'enemy',
        role: kind,
        x: sx, y: sy,
        angle: U.angleTo(sx, sy, tx, ty),
        targetX: tx, targetY: ty,
        dropRadius: 90,
        ordnance: kind === 'bomb' ? 2 : 45,
        damage: kind === 'bomb' ? 190 : 26,
        life: 18, altitude: 1
      });
      plane.x -= Math.cos(plane.angle) * i * 180;
      plane.y -= Math.sin(plane.angle) * i * 180;
      w.planes.push(plane);
    }
  };

  MissionRunner.prototype.updateReach = function (o, dt) {
    const p = this.world.player;
    if (U.dist(p.x, p.y, o.x, o.y) < o.radius) this.completeObjective(o);
  };

  MissionRunner.prototype.updateCapture = function (o, dt) {
    const w = this.world;
    const p = w.player;
    const inside = U.dist(p.x, p.y, o.x, o.y) < o.radius;

    // enemies inside the zone contest it
    let contested = 0;
    for (let i = 0; i < w.soldiers.length; i++) {
      const s = w.soldiers[i];
      if (s.alive && s.team === 'enemy' && U.dist(s.x, s.y, o.x, o.y) < o.radius) contested++;
    }
    o.contested = contested > 0;

    if (inside && !o.contested) {
      o.progress = Math.min(1, o.progress + dt / o.captureTime);
      if (o.progress >= 1) this.completeObjective(o);
    } else if (!inside) {
      o.progress = Math.max(0, o.progress - dt * 0.28);
    }
  };

  MissionRunner.prototype.updateDestroy = function (o, dt) {
    const w = this.world;
    const p = w.player;
    if (o.destroyed) { this.completeObjective(o); return; }

    const d = U.dist(p.x, p.y, o.x, o.y);
    if (o.charged) return;

    if (d < 62) {
      if (this.plantTarget === o) {
        this.plantProgress += dt / (o.plantTime || 2.4);
        this.interactHint = { text: 'PLANTING EXPLOSIVE', progress: this.plantProgress, x: o.x, y: o.y };
        if (this.plantProgress >= 1) {
          this.plantTarget = null;
          this.plantProgress = 0;
          o.charged = true;
          w.charges.push(new TP.projectiles.Charge({
            x: o.x, y: o.y,
            timer: o.chargeTimer || 10,
            radius: 240, damage: 420,
            team: 'player', target: o
          }));
          w.notify('EXPLOSIVE ARMED — FALL BACK', 'warn');
          this.showBanner('EXPLOSIVE ARMED', 'Clear the blast radius');
        }
      } else {
        this.interactHint = { text: 'HOLD  E  — PLANT EXPLOSIVE', x: o.x, y: o.y };
      }
    } else if (this.plantTarget === o) {
      this.plantTarget = null;
      this.plantProgress = 0;
    }
  };

  MissionRunner.prototype.updateEliminate = function (o, dt) {
    const w = this.world;
    let left = 0;
    for (let i = 0; i < w.soldiers.length; i++) {
      const s = w.soldiers[i];
      if (!s.alive || s.team !== 'enemy') continue;
      if (o.zone) {
        if (U.dist(s.x, s.y, o.zone.x, o.zone.y) < (o.zone.r || 400)) left++;
      } else left++;
    }
    o.remaining = left;
    if (left === 0) this.completeObjective(o);
  };

  MissionRunner.prototype.updateKillTank = function (o, dt) {
    const w = this.world;
    let left = 0;
    for (let i = 0; i < w.tanks.length; i++) {
      if (w.tanks[i].alive && w.tanks[i].team === 'enemy') left++;
    }
    o.remaining = left;
    if (left === 0) this.completeObjective(o);
  };

  MissionRunner.prototype.updateDefend = function (o, dt) {
    const w = this.world;
    o.timeLeft -= dt;
    o.progress = 1 - o.timeLeft / (o.duration || 60);

    // enemies that reach the position break the defence
    if (o.loseIfBreached) {
      for (let i = 0; i < w.soldiers.length; i++) {
        const s = w.soldiers[i];
        if (s.alive && s.team === 'enemy' && U.dist(s.x, s.y, o.x, o.y) < o.radius * 0.4) {
          this.failObjective(o, 'The position was overrun.');
          return;
        }
      }
    }

    o.waveTimer -= dt;
    if (o.waveTimer <= 0 && o.waves && o.waveIndex < o.waves.length) {
      const wv = o.waves[o.waveIndex++];
      o.waveTimer = wv.gap || 14;
      w.spawnReinforcements({
        x: wv.x, y: wv.y, count: wv.count || 4,
        types: wv.types, faction: wv.faction, spread: wv.spread || 90
      });
      w.notify('ENEMY ATTACK INBOUND', 'warn');
    }

    if (o.timeLeft <= 0) this.completeObjective(o);
  };

  MissionRunner.prototype.updateSurvive = function (o, dt) {
    const w = this.world;
    o.timeLeft -= dt;
    o.progress = 1 - o.timeLeft / (o.duration || 60);
    o.waveTimer -= dt;
    if (o.waveTimer <= 0) {
      o.waveTimer = o.waveGap || 12;
      const a = U.rand.angle();
      const d = 700;
      w.spawnReinforcements({
        x: U.clamp(w.player.x + Math.cos(a) * d, 60, w.terrain.w - 60),
        y: U.clamp(w.player.y + Math.sin(a) * d, 60, w.terrain.h - 60),
        count: o.waveCount || 3,
        types: o.types
      });
    }
    if (o.timeLeft <= 0) this.completeObjective(o);
  };

  MissionRunner.prototype.updateEscort = function (o, dt) {
    const w = this.world;
    let tank = null;
    for (let i = 0; i < w.tanks.length; i++) {
      if (w.tanks[i].objectiveId === o.id || w.tanks[i].escort) { tank = w.tanks[i]; break; }
    }
    if (!tank) { this.completeObjective(o); return; }
    if (!tank.alive) { this.failObjective(o, 'The tank you were escorting was destroyed.'); return; }
    o.x = tank.x; o.y = tank.y;
    if (o.to && U.dist(tank.x, tank.y, o.to.x, o.to.y) < (o.to.r || 120)) {
      this.completeObjective(o);
    }
  };

  MissionRunner.prototype.updateIntel = function (o, dt) {
    o.done = this.intelFound.length;
    if (o.done >= o.count) this.completeObjective(o);
  };

  MissionRunner.prototype.updateAirstrike = function (o, dt) {
    // completed when the marked area has been hit by a strike
    if (o.hit) this.completeObjective(o);
  };

  MissionRunner.prototype.updateIntelPickups = function (dt) {
    const w = this.world;
    for (let i = 0; i < w.pickups.length; i++) {
      const p = w.pickups[i];
      if (p.taken || p.kind !== 'intel') continue;
      const d = U.dist(w.player.x, w.player.y, p.x, p.y);
      if (d < 42) {
        this.interactHint = { text: 'PRESS  E  — COLLECT INTEL', x: p.x, y: p.y };
        p.collectable = true;
      } else {
        p.collectable = false;
      }
    }
  };

  /* -------------------------------------------------------------- input */
  MissionRunner.prototype.handleInput = function (input) {
    const w = this.world;
    const p = w.player;

    // collect intel
    if (input.pressed('interact')) {
      for (let i = 0; i < w.pickups.length; i++) {
        const pk = w.pickups[i];
        if (pk.taken || pk.kind !== 'intel' || !pk.collectable) continue;
        pk.taken = true;
        this.intelFound.push(pk.intel);
        w.stats.intelFound++;
        this.score += 250;
        TP.audio.ui('pickup');
        w.onEvent('intel', { intel: pk.intel });
        return;
      }
    }

    // plant explosives: hold E next to a demolition objective
    const holding = input.isDown('interact');
    if (holding) {
      if (!this.plantTarget) {
        const active = this.activeObjectives();
        for (let i = 0; i < active.length; i++) {
          const o = active[i];
          if (o.type === 'destroy' && !o.charged && !o.destroyed &&
              U.dist(p.x, p.y, o.x, o.y) < 62) {
            this.plantTarget = o;
            this.plantProgress = 0;
            break;
          }
        }
      }
    } else if (this.plantTarget) {
      this.plantTarget = null;
      this.plantProgress = 0;
    }
  };

  /* -------------------------------------------------------------- events */
  MissionRunner.prototype.onSoldierKilled = function (s, killer) { /* handled by polls */ };
  MissionRunner.prototype.onTankDestroyed = function (t) { /* handled by polls */ };
  MissionRunner.prototype.onEnemyAlerted = function (s) {
    if (this.mission.stealth && !this.alerted) {
      this.alerted = true;
      this.world.notify('YOU HAVE BEEN SPOTTED', 'warn');
    }
  };

  MissionRunner.prototype.onChargeDetonated = function (o) {
    o.destroyed = true;
    o.charged = false;
    this.world.notify((o.label || 'TARGET') + ' DESTROYED', 'good');
    this.score += 400;
  };

  MissionRunner.prototype.onExplosion = function (x, y, radius, damage) {
    const active = this.activeObjectives();
    for (let i = 0; i < active.length; i++) {
      const o = active[i];
      if (o.type === 'airstrike' && !o.hit && U.dist(x, y, o.x, o.y) < (o.radius || 140)) {
        o.hit = true;
      }
      // structures with hit points can be blown up by heavy ordnance
      if (o.type === 'destroy' && o.hp > 0 && !o.destroyed) {
        const d = U.dist(x, y, o.x, o.y);
        if (d < radius) {
          o.hp -= damage * (1 - d / radius);
          if (o.hp <= 0) {
            o.destroyed = true;
            TP.fx.explosion(o.x, o.y, 190, { shake: 18 });
            TP.audio.play('explosion', o.x, o.y, this.world.listener, { volume: 1, size: 1.6 });
            this.world.notify((o.label || 'TARGET') + ' DESTROYED', 'good');
          }
        }
      }
    }
  };

  MissionRunner.prototype.showBanner = function (title, sub) {
    this.banner = { title: title, sub: sub };
    this.bannerTimer = 3.2;
  };

  /* ------------------------------------------------------------- render */
  MissionRunner.prototype.renderGround = function (ctx, view) {
    const t = this.world.time;
    const active = this.activeObjectives();

    for (let i = 0; i < active.length; i++) {
      const o = active[i];
      if (o.x === undefined) continue;
      if (o.type === 'capture' || o.type === 'defend') {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2);
        const col = o.type === 'defend' ? '#4a86c8'
          : (o.contested ? '#c0522f' : '#c8a13a');
        ctx.save();
        // filled zone
        const g = ctx.createRadialGradient(o.x, o.y, o.radius * 0.2, o.x, o.y, o.radius);
        g.addColorStop(0, U.rgba(col, 0.06));
        g.addColorStop(0.75, U.rgba(col, 0.16));
        g.addColorStop(1, U.rgba(col, 0.04));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, U.TAU); ctx.fill();
        // dashed boundary
        ctx.strokeStyle = U.rgba(col, 0.5 + 0.3 * pulse);
        ctx.lineWidth = 3;
        ctx.setLineDash([16, 12]);
        ctx.lineDashOffset = -t * 22;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.radius, 0, U.TAU); ctx.stroke();
        ctx.setLineDash([]);
        // capture progress ring
        if (o.progress > 0) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.radius - 9, -Math.PI / 2, -Math.PI / 2 + o.progress * U.TAU);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // demolition structures sit on the ground
    this.objectives.forEach((o) => {
      if (o.type !== 'destroy' || !o.sprite) return;
      if (o.x + 90 < view.x || o.x - 90 > view.x + view.w ||
          o.y + 90 < view.y || o.y - 90 > view.y + view.h) return;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.ang);
      if (o.destroyed) {
        ctx.globalAlpha = 0.85;
        ctx.filter = 'grayscale(0.7) brightness(0.45)';
      }
      ctx.drawImage(o.sprite, -o.sprite.cw / 2, -o.sprite.ch / 2, o.sprite.cw, o.sprite.ch);
      ctx.filter = 'none';
      ctx.restore();
      if (o.destroyed) {
        ctx.save();
        ctx.fillStyle = 'rgba(16,12,8,0.45)';
        ctx.beginPath(); ctx.ellipse(o.x, o.y, 58, 44, 0, 0, U.TAU); ctx.fill();
        ctx.restore();
      }
    });
  };

  /** Floating markers, arrows and hints in world space. */
  MissionRunner.prototype.renderMarkers = function (ctx, view) {
    const t = this.world.time;
    const active = this.activeObjectives();

    for (let i = 0; i < active.length; i++) {
      const o = active[i];
      if (o.x === undefined) continue;
      const onScreen = o.x > view.x && o.x < view.x + view.w &&
                       o.y > view.y && o.y < view.y + view.h;
      if (!onScreen) continue;
      this.drawMarkerIcon(ctx, o, t);
    }

    // intel pickups get their own marker
    const w = this.world;
    for (let i = 0; i < w.pickups.length; i++) {
      const p = w.pickups[i];
      if (p.taken || p.kind !== 'intel') continue;
      if (p.x < view.x || p.x > view.x + view.w || p.y < view.y || p.y > view.y + view.h) continue;
      ctx.save();
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3);
      ctx.fillStyle = '#6fa8d0';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 40);
      ctx.lineTo(p.x - 6, p.y - 50);
      ctx.lineTo(p.x + 6, p.y - 50);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // interaction hint
    if (this.interactHint) {
      const h = this.interactHint;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '600 13px "Barlow Condensed", system-ui, sans-serif';
      const wpx = ctx.measureText(h.text).width + 26;
      ctx.fillStyle = 'rgba(12,14,10,0.82)';
      TP.sprites.roundRect(ctx, h.x - wpx / 2, h.y - 74, wpx, 24, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,161,58,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#e8dfc4';
      ctx.fillText(h.text, h.x, h.y - 57);
      if (h.progress !== undefined) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(h.x - wpx / 2 + 6, h.y - 48, wpx - 12, 5);
        ctx.fillStyle = '#c8a13a';
        ctx.fillRect(h.x - wpx / 2 + 6, h.y - 48, (wpx - 12) * U.clamp(h.progress, 0, 1), 5);
      }
      ctx.restore();
    }
  };

  MissionRunner.prototype.drawMarkerIcon = function (ctx, o, t) {
    const bob = Math.sin(t * 2.4) * 4;
    const y = o.y - 62 + bob;
    const colours = {
      capture: '#c8a13a', defend: '#4a86c8', destroy: '#c0522f',
      reach: '#7dab54', escort: '#4a86c8', airstrike: '#c0522f'
    };
    const col = colours[o.type] || '#c8a13a';

    ctx.save();
    ctx.translate(o.x, y);
    // diamond marker
    ctx.fillStyle = col;
    ctx.strokeStyle = 'rgba(10,10,8,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(9, 0); ctx.lineTo(0, 11); ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // inner glyph
    ctx.fillStyle = 'rgba(20,18,12,0.85)';
    if (o.type === 'destroy') {
      ctx.fillRect(-1.6, -5, 3.2, 7);
      ctx.beginPath(); ctx.arc(0, 4, 1.9, 0, U.TAU); ctx.fill();
    } else if (o.type === 'capture' || o.type === 'defend') {
      ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, U.TAU); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, 2); ctx.lineTo(0, -4); ctx.lineTo(4, 2);
      ctx.closePath(); ctx.fill();
    }
    // stem down to the ground
    ctx.strokeStyle = U.rgba(col, 0.4);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, 30); ctx.stroke();
    ctx.restore();
  };

  TP.MissionRunner = MissionRunner;
  TP.structSprite = structSprite;
})(window);
