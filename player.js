/* =========================================================================
   TURNING POINT — the player soldier
   One playable role. Movement, aiming, weapon handling, grenades, stamina
   and the interaction verb used by objectives.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  const WALK_SPEED = 188;
  const SPRINT_SPEED = 302;
  const AIM_SPEED = 138;          // slower while firing, keeps aim readable
  const RADIUS = 13;

  function Player(world, countryId, loadout) {
    const country = TP.COUNTRIES[countryId];
    const trait = country.trait || {};

    this.world = world;
    this.countryId = countryId;
    this.country = country;
    this.trait = trait;
    this.team = 'player';
    this.isPlayer = true;

    this.x = 0; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.radius = RADIUS;
    this.angle = 0;
    this.aimAngle = 0;

    this.maxHealth = 100 + (trait.healthBonus || 0);
    this.health = this.maxHealth;
    this.maxStamina = 100 + (trait.staminaBonus || 0);
    this.stamina = this.maxStamina;
    this.exhausted = false;

    this.alive = true;
    this.deathTimer = 0;

    /* ---- weapons ---- */
    const primaries = loadout && loadout.primaries
      ? loadout.primaries : country.weapons.primary.slice();
    this.slots = [
      this.makeSlot(primaries[0]),
      this.makeSlot(loadout && loadout.secondary ? loadout.secondary : country.weapons.secondary)
    ];
    this.altPrimary = primaries[1] || primaries[0];
    this.slot = 0;

    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.reloadTotal = 0;
    this.swapTimer = 0;
    this.recoil = 0;
    this.spreadHeat = 0;
    this.triggerHeld = false;
    this.semiLatch = false;
    this.boltTimer = 0;

    /* ---- throwables ---- */
    this.frags = 3 + (trait.fragBonus || 0);
    this.smokes = 2 + (trait.smokeBonus || 0);
    this.flashes = 2;
    this.maxFrags = this.frags;
    this.maxSmokes = this.smokes;
    this.maxFlashes = this.flashes;

    this.throwTimer = 0;
    this.throwTotal = 0;
    this.throwType = null;
    this.throwReleased = false;

    /* ---- feedback ---- */
    this.animPhase = 0;
    this.pose = 'idle';
    this.frame = 0;
    this.hurtFlash = 0;
    this.lastDamageAt = -99;
    this.regenDelay = 4.5;
    this.flashBlind = 0;
    this.footTimer = 0;
    this.interacting = null;
    this.interactProgress = 0;

    /* ---- run of play ---- */
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.kills = 0;
  }

  Player.prototype.makeSlot = function (weaponId) {
    const w = TP.WEAPONS[weaponId];
    return {
      id: weaponId,
      weapon: w,
      ammo: w.mag,
      reserve: w.reserve
    };
  };

  Player.prototype.weapon = function () { return this.slots[this.slot].weapon; };
  Player.prototype.slotState = function () { return this.slots[this.slot]; };

  /* ------------------------------------------------------------- update */
  Player.prototype.update = function (dt, input) {
    if (!this.alive) { this.deathTimer += dt; return; }

    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.4);
    this.flashBlind = Math.max(0, this.flashBlind - dt * 0.55);
    this.fireCooldown -= dt;
    this.boltTimer -= dt;
    this.swapTimer -= dt;
    this.recoil = U.damp(this.recoil, 0, 0.16, dt);
    this.spreadHeat = Math.max(0, this.spreadHeat - dt * 5.5);

    this.updateAim(dt, input);
    this.updateMovement(dt, input);
    this.updateThrow(dt);
    this.updateReload(dt);
    this.updateFiring(dt, input);
    this.updateHealth(dt);
  };

  Player.prototype.updateAim = function (dt, input) {
    const w = this.world;
    const wx = input.mouseX + w.camera.x;
    const wy = input.mouseY + w.camera.y;
    this.aimAngle = U.angleTo(this.x, this.y, wx, wy);
    this.aimDistance = U.dist(this.x, this.y, wx, wy);
    // The body turns toward the aim quickly but not instantly, so the soldier
    // has some weight without the reticle ever feeling disconnected.
    const turnRate = 15;                 // radians per second
    this.angle = U.rotateToward(this.angle, this.aimAngle + this.recoil * 0.015, turnRate * dt);
  };

  Player.prototype.updateMovement = function (dt, input) {
    let mx = input.axisX || 0, my = input.axisY || 0;
    if (input.isDown('up')) my -= 1;
    if (input.isDown('down')) my += 1;
    if (input.isDown('left')) mx -= 1;
    if (input.isDown('right')) mx += 1;

    const moving = mx !== 0 || my !== 0;
    let moveStrength = Math.min(1, Math.hypot(mx, my));
    if (moving && moveStrength > 1) {
      const len = Math.hypot(mx, my);
      mx /= len; my /= len;
      moveStrength = 1;
    }

    // Sprinting needs stamina, an empty hand on the trigger, and forward intent.
    const wantSprint = input.isDown('sprint') && moving && !this.throwType && this.reloadTimer <= 0;
    const canSprint = wantSprint && this.stamina > 1 && !this.exhausted;
    this.sprinting = canSprint;

    if (canSprint) {
      this.stamina = Math.max(0, this.stamina - 30 * dt);
      if (this.stamina <= 0) this.exhausted = true;
    } else {
      const rate = moving ? 16 : 26;
      this.stamina = Math.min(this.maxStamina, this.stamina + rate * dt);
      if (this.exhausted && this.stamina > this.maxStamina * 0.32) this.exhausted = false;
    }

    let speed = canSprint
      ? SPRINT_SPEED * (this.trait.sprintMul || 1)
      : (this.triggerHeld ? AIM_SPEED : WALK_SPEED);
    if (this.reloadTimer > 0) speed *= 0.82;
    if (this.throwType) speed *= 0.7;
    if (this.flashBlind > 0.2) speed *= 0.72;

    this.vx = mx * speed;
    this.vy = my * speed;

    if (moving) {
      const p = this.world.terrain.moveCircle(this.x, this.y, this.radius, this.vx * dt, this.vy * dt);
      this.x = p.x; this.y = p.y;

      // animation phase advances with distance covered, not with time
      this.animPhase += (speed * Math.max(0.35, moveStrength) / (canSprint ? 62 : 46)) * dt;
      this.pose = canSprint ? 'sprint' : 'walk';
      this.frame = Math.floor(this.animPhase) % 8;

      // footsteps
      this.footTimer -= dt;
      if (this.footTimer <= 0) {
        this.footTimer = canSprint ? 0.26 : 0.38;
        TP.audio.play('footstep', this.x, this.y, this.world.listener,
          { volume: 0.5, kind: this.world.terrain.snow > 0.4 ? 'snow' : this.world.terrain.surface });
      }
    } else {
      this.pose = 'idle';
      this.frame = 0;
      this.animPhase = 0;
    }
  };

  /* -------------------------------------------------------------- firing */
  Player.prototype.updateFiring = function (dt, input) {
    const held = input.isDown('fire');
    if (!held) this.semiLatch = false;
    this.triggerHeld = held && this.reloadTimer <= 0 && !this.throwType;

    if (!held || this.reloadTimer > 0 || this.throwType || this.swapTimer > 0) return;
    if (this.sprinting) return;
    if (this.fireCooldown > 0 || this.boltTimer > 0) return;

    const w = this.weapon();
    const st = this.slotState();

    if (st.ammo <= 0) {
      if (!this.semiLatch) {
        TP.audio.play('dryFire', this.x, this.y, this.world.listener, { volume: 0.6 });
        this.semiLatch = true;
        this.tryReload();
      }
      return;
    }

    if (w.mode !== 'auto') {
      // Holding the mobile aim stick should remain playable with semi-auto and
      // bolt-action weapons; desktop mouse behavior still requires a new click.
      if (input.touchFire && this.semiLatch && this.fireCooldown <= 0 && this.boltTimer <= 0) {
        this.semiLatch = false;
      }
      if (this.semiLatch) return;
      this.semiLatch = true;
    }

    this.fire(w, st);
  };

  Player.prototype.currentSpread = function () {
    const w = this.weapon();
    let deg = w.spreadBase * (this.trait.spreadMul || 1);
    const speed = Math.hypot(this.vx, this.vy);
    deg += w.spreadMove * (speed / SPRINT_SPEED);
    deg += this.spreadHeat;
    if (this.flashBlind > 0) deg += this.flashBlind * 6;
    return Math.min(deg, w.spreadMax);
  };

  Player.prototype.fire = function (w, st) {
    st.ammo--;
    this.shotsFired++;

    const spreadDeg = this.currentSpread();
    const spread = (spreadDeg * Math.PI / 180) * U.rand.spread();
    const ang = this.aimAngle + spread;

    const off = TP.sprites.muzzleOffset(st.id);
    const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    const mx = this.x + off.x * cos - off.y * sin;
    const my = this.y + off.x * sin + off.y * cos;

    this.world.spawnBullet({
      x: mx, y: my,
      vx: Math.cos(ang) * w.bulletSpeed,
      vy: Math.sin(ang) * w.bulletSpeed,
      damage: w.damage,
      team: 'player',
      owner: this,
      weapon: w,
      range: w.range,
      falloffStart: w.falloffStart,
      falloffMin: w.falloffMin,
      tracer: U.rand.chance(w.tracer)
    });

    TP.fx.muzzleFlash(mx, my, ang, w.class === 'pistol' ? 0.7 : (w.class === 'mg' ? 1.25 : 1));
    if (w.shellEject) TP.fx.shellCasing(mx - cos * 8, my - sin * 8, this.angle);
    TP.audio.play(w.sound, this.x, this.y, this.world.listener, { volume: 0.95 });

    // recoil kicks the aim and shakes the camera a little
    this.recoil += w.recoil * (this.trait.recoilMul || 1);
    this.spreadHeat = Math.min(w.spreadMax, this.spreadHeat + w.spreadShot);
    TP.fx.addShake(w.recoil * 0.32);

    this.fireCooldown = 60 / w.rpm;
    if (w.mode === 'bolt') this.boltTimer = w.cycle || 0.7;
  };

  /* ------------------------------------------------------------- reload */
  Player.prototype.tryReload = function () {
    if (this.reloadTimer > 0 || this.throwType) return false;
    const st = this.slotState();
    const w = st.weapon;
    if (st.ammo >= w.mag || st.reserve <= 0) return false;
    this.reloadTotal = w.reload * (this.trait.reloadMul || 1);
    this.reloadTimer = this.reloadTotal;
    TP.audio.play('reload', this.x, this.y, this.world.listener, { volume: 0.85 });
    return true;
  };

  Player.prototype.updateReload = function (dt) {
    if (this.reloadTimer <= 0) return;
    this.reloadTimer -= dt;
    if (this.reloadTimer > 0) return;

    const st = this.slotState();
    const w = st.weapon;
    const need = w.mag - st.ammo;
    const take = Math.min(need, st.reserve);
    st.ammo += take;
    st.reserve -= take;
    this.reloadTimer = 0;
  };

  Player.prototype.swapTo = function (index) {
    if (index === this.slot || this.reloadTimer > 0 || this.throwType) return;
    if (index < 0 || index >= this.slots.length) return;
    this.slot = index;
    this.swapTimer = 0.45 * (this.trait.swapMul || 1);
    this.spreadHeat = 0;
    this.semiLatch = true;
    TP.audio.play('reload', this.x, this.y, this.world.listener, { volume: 0.4 });
  };

  /* --------------------------------------------------------- throwables */
  Player.prototype.throwCount = function (type) {
    return type === 'frag' ? this.frags : type === 'smoke' ? this.smokes : this.flashes;
  };

  Player.prototype.startThrow = function (type) {
    if (this.throwType || this.reloadTimer > 0 || !this.alive) return false;
    if (this.throwCount(type) <= 0) return false;
    this.throwType = type;
    this.throwTotal = 0.62;
    this.throwTimer = this.throwTotal;
    this.throwReleased = false;
    TP.audio.play('pinPull', this.x, this.y, this.world.listener, { volume: 0.7 });
    return true;
  };

  Player.prototype.updateThrow = function (dt) {
    if (!this.throwType) return;
    this.throwTimer -= dt;

    // release happens partway through the animation
    const t = 1 - this.throwTimer / this.throwTotal;
    if (!this.throwReleased && t >= 0.55) {
      this.throwReleased = true;
      this.releaseGrenade();
    }
    if (this.throwTimer <= 0) this.throwType = null;
  };

  Player.prototype.releaseGrenade = function () {
    const type = this.throwType;
    if (type === 'frag') this.frags--;
    else if (type === 'smoke') this.smokes--;
    else this.flashes--;

    // throw distance follows where the player is aiming, within limits
    const target = U.clamp(this.aimDistance || 300, 90, 470);
    const speed = U.clamp(target * 1.28, 190, 640);
    const ang = this.aimAngle;

    this.world.grenades.push(new TP.projectiles.Grenade({
      type: type,
      x: this.x + Math.cos(ang) * 18,
      y: this.y + Math.sin(ang) * 18,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      vz: 150,
      team: 'player',
      owner: this
    }));
  };

  /* -------------------------------------------------------------- health */
  Player.prototype.updateHealth = function (dt) {
    const since = this.world.time - this.lastDamageAt;
    if (since > this.regenDelay && this.health < this.maxHealth) {
      this.health = Math.min(this.maxHealth, this.health + 13 * dt);
    }
  };

  Player.prototype.hurt = function (amount, fromX, fromY, source) {
    if (!this.alive) return;
    this.health -= amount;
    this.lastDamageAt = this.world.time;
    this.hurtFlash = Math.min(1, this.hurtFlash + amount / 45);
    TP.fx.addShake(Math.min(7, amount * 0.16));

    if (fromX !== undefined) {
      this.world.damageDirection = U.angleTo(this.x, this.y, fromX, fromY);
      this.world.damageDirTimer = 1.1;
    }

    if (this.health <= 0) {
      this.health = 0;
      this.alive = false;
      this.pose = 'dead';
      this.world.onPlayerDeath(source);
    }
  };

  Player.prototype.blind = function (amount) {
    this.flashBlind = Math.min(1.6, this.flashBlind + amount);
  };

  Player.prototype.heal = function (amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  };

  Player.prototype.giveAmmo = function (fraction) {
    let gave = false;
    this.slots.forEach((s) => {
      const add = Math.ceil(s.weapon.reserve * (fraction || 0.5));
      if (s.reserve < s.weapon.reserve) gave = true;
      s.reserve = Math.min(s.weapon.reserve, s.reserve + add);
    });
    return gave;
  };

  /* ------------------------------------------------------------- render */
  Player.prototype.armMode = function () {
    if (this.throwType) return 'throw';
    if (this.reloadTimer > 0) return 'reload';
    return 'aim';
  };

  Player.prototype.render = function (ctx) {
    const scale = 1.25;
    ctx.save();
    ctx.translate(this.x, this.y);

    // ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(3, 5, 15, 10, 0, 0, U.TAU);
    ctx.fill();

    ctx.rotate(this.angle);
    ctx.scale(scale, scale);

    const armT = this.throwType
      ? 1 - this.throwTimer / this.throwTotal
      : (this.reloadTimer > 0 ? 1 - this.reloadTimer / this.reloadTotal : 0);

    TP.sprites.drawSoldierFull(ctx, {
      faction: this.countryId,
      variant: 'soldier',
      pose: this.alive ? this.pose : 'dead',
      frame: this.frame,
      weaponId: this.slotState().id,
      armMode: this.armMode(),
      armT: armT
    });

    ctx.restore();

    // damage tint over the sprite
    if (this.hurtFlash > 0.02 && this.alive) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(190,40,30,' + (this.hurtFlash * 0.30) + ')';
      ctx.beginPath();
      ctx.arc(this.x, this.y, 20, 0, U.TAU);
      ctx.fill();
      ctx.restore();
    }
  };

  TP.Player = Player;
})(window);
