/* =========================================================================
   TURNING POINT — heads-up display
   Drawn on the canvas in screen space, after the world has been rendered.
   Kept to the edges of the screen so it never covers the battlefield.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  const GOLD = '#c8a13a';
  const GOLD_DIM = 'rgba(200,161,58,0.35)';
  const INK = 'rgba(10,12,9,0.72)';
  const PAPER = '#e8dfc4';
  const RED = '#c0522f';
  const BLUE = '#5da9d8';
  const GREEN = '#7dab54';

  function rr(ctx, x, y, w, h, r) { TP.sprites.roundRect(ctx, x, y, w, h, r); }

  /** Angled corner panel, the recurring shape of the whole interface. */
  function panel(ctx, x, y, w, h, cut) {
    cut = cut === undefined ? 9 : cut;
    ctx.beginPath();
    ctx.moveTo(x + cut, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - cut);
    ctx.lineTo(x + w - cut, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + cut);
    ctx.closePath();
  }

  function label(ctx, text, x, y, size, colour, align) {
    ctx.font = '600 ' + (size || 11) + 'px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
    ctx.fillStyle = colour || GOLD;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }

  /** A bar with a dark bed, a fill and a hatched "recently lost" ghost. */
  function bar(ctx, x, y, w, h, frac, colour, ghost) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = 'rgba(30,32,26,0.9)';
    ctx.fillRect(x, y, w, h);
    if (ghost !== undefined && ghost > frac) {
      ctx.fillStyle = 'rgba(190,70,50,0.35)';
      ctx.fillRect(x + w * frac, y, w * (ghost - frac), h);
    }
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, U.shade(colour, 0.28));
    g.addColorStop(0.5, colour);
    g.addColorStop(1, U.shade(colour, -0.25));
    ctx.fillStyle = g;
    ctx.fillRect(x, y, Math.max(0, w * U.clamp(frac, 0, 1)), h);
    // notch marks
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      ctx.moveTo(x + (w / 4) * i, y);
      ctx.lineTo(x + (w / 4) * i, y + h);
    }
    ctx.stroke();
  }

  const HUD = {
    hitMarker: 0,
    hitMarkerKill: false,
    ghostHealth: 1,

    reset() {
      this.hitMarker = 0;
      this.hitMarkerKill = false;
      this.ghostHealth = 1;
    },

    onHit(isKill) {
      this.hitMarker = 0.35;
      this.hitMarkerKill = !!isKill;
    },

    update(dt, world) {
      this.hitMarker = Math.max(0, this.hitMarker - dt);
      const frac = world.player.health / world.player.maxHealth;
      // ghost bar drains toward the real value so damage is legible
      if (frac < this.ghostHealth) this.ghostHealth = Math.max(frac, this.ghostHealth - dt * 0.45);
      else this.ghostHealth = frac;
    },

    /* =================================================================== */
    render(ctx, world, input) {
      const W = world.camera.w, H = world.camera.h;
      const touch = !!(TP.touch && TP.touch.isVisible());

      ctx.save();
      ctx.textBaseline = 'alphabetic';

      this.renderScreenEffects(ctx, world, W, H);
      this.renderCrosshair(ctx, world, input);
      if (touch) {
        this.renderMobileObjective(ctx, world, W, H);
        this.renderMobileVitals(ctx, world, W, H);
        this.renderMobileWeapon(ctx, world, W, H);
        const mapSize = W < 520 ? 76 : (H < 520 ? 82 : 94);
        this.renderMinimap(ctx, world, W, H, {
          size: mapSize, x: W - mapSize - 12, y: 58
        });
      } else {
        this.renderVitals(ctx, world, W, H);
        this.renderWeapon(ctx, world, W, H);
        this.renderEquipment(ctx, world, W, H);
        this.renderObjective(ctx, world, W, H);
        this.renderMinimap(ctx, world, W, H);
      }
      this.renderNotifications(ctx, world, W, H);
      this.renderDamageDirection(ctx, world, W, H);
      this.renderBanner(ctx, world, W, H);
      this.renderHitMarker(ctx, world, W, H, input);

      ctx.restore();
    },

    /* ----------------------------------------------- compact mobile HUD */
    renderMobileObjective(ctx, world, W) {
      const runner = world.mrunner;
      const o = runner.currentObjective();
      if (!o) return;
      const x = 12, y = 12;
      const w = Math.max(178, Math.min(W - 116, W < 520 ? 260 : 330));

      ctx.save();
      ctx.fillStyle = 'rgba(9,12,9,0.82)';
      panel(ctx, x, y, w, 42, 7); ctx.fill();
      ctx.strokeStyle = GOLD_DIM; ctx.lineWidth = 1;
      panel(ctx, x, y, w, 42, 7); ctx.stroke();
      ctx.fillStyle = GOLD; ctx.fillRect(x, y + 7, 3, 28);
      label(ctx, 'OBJECTIVE', x + 11, y + 14, 8, GOLD);
      if (world.stats.intelTotal > 0) {
        label(ctx, world.stats.intelFound + '/' + world.stats.intelTotal + ' INTEL',
          x + w - 9, y + 14, 8, BLUE, 'right');
      }
      ctx.font = '700 12px "Arial Narrow", system-ui, sans-serif';
      ctx.fillStyle = PAPER; ctx.textAlign = 'left';
      ctx.fillText(trimToWidth(ctx, o.label, w - 22), x + 11, y + 31);
      ctx.restore();
    },

    renderMobileVitals(ctx, world, W) {
      const p = world.player;
      const x = 12, y = 62, w = Math.max(128, Math.min(205, W * 0.36));
      ctx.save();
      ctx.fillStyle = 'rgba(9,12,9,0.76)';
      panel(ctx, x, y, w, 48, 7); ctx.fill();
      label(ctx, 'HP ' + Math.ceil(p.health), x + 9, y + 13, 8,
        p.health / p.maxHealth < 0.35 ? RED : PAPER);
      bar(ctx, x + 9, y + 18, w - 18, 7, p.health / p.maxHealth, '#a8452f', this.ghostHealth);
      label(ctx, 'STAMINA', x + 9, y + 36, 7, GOLD);
      bar(ctx, x + 55, y + 31, w - 64, 5, p.stamina / p.maxStamina,
        p.exhausted ? '#796539' : GOLD);
      ctx.restore();
    },

    renderMobileWeapon(ctx, world, W) {
      const p = world.player, st = p.slotState(), wpn = st.weapon;
      const w = W < 520 ? 142 : 164;
      const x = W - w - 12, y = W < 520 ? 166 : 186;
      ctx.save();
      ctx.fillStyle = 'rgba(9,12,9,0.78)';
      panel(ctx, x, y, w, 48, 7); ctx.fill();
      ctx.strokeStyle = GOLD_DIM; ctx.lineWidth = 1;
      panel(ctx, x, y, w, 48, 7); ctx.stroke();
      label(ctx, trimToWidth(ctx, wpn.name.toUpperCase(), w - 54), x + 9, y + 14, 9, PAPER);
      label(ctx, p.slot === 0 ? 'PRIMARY' : 'SECONDARY', x + 9, y + 31, 7, GOLD);
      ctx.font = '800 22px "Arial Narrow", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = st.ammo <= wpn.mag * 0.25 ? '#d8a13a' : PAPER;
      ctx.fillText(String(st.ammo), x + w - 42, y + 32);
      label(ctx, '/ ' + st.reserve, x + w - 8, y + 31, 10, 'rgba(232,223,196,.58)', 'right');
      if (p.reloadTimer > 0) {
        const f = 1 - p.reloadTimer / p.reloadTotal;
        ctx.fillStyle = GOLD; ctx.fillRect(x, y + 45, w * f, 3);
      }
      ctx.restore();
    },

    /* ------------------------------------------------- full-screen tints */
    renderScreenEffects(ctx, world, W, H) {
      const p = world.player;

      // explosion / muzzle flash wash
      if (TP.fx.flash > 0.01) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.85, TP.fx.flash);
        ctx.fillStyle = TP.fx.flashColour;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // flashbang blindness: bright, brief, deliberately not painful
      if (p.flashBlind > 0.02) {
        ctx.save();
        ctx.globalAlpha = Math.min(0.72, p.flashBlind * 0.55);
        ctx.fillStyle = '#f4f1e4';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // taking damage
      if (p.hurtFlash > 0.01) {
        ctx.save();
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25,
                                           W / 2, H / 2, Math.max(W, H) * 0.62);
        g.addColorStop(0, 'rgba(150,20,10,0)');
        g.addColorStop(1, 'rgba(150,20,10,' + Math.min(0.6, p.hurtFlash * 0.6) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // sustained low health
      const frac = p.health / p.maxHealth;
      if (frac < 0.35 && p.alive) {
        const pulse = 0.5 + 0.5 * Math.sin(world.time * 4);
        ctx.save();
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22,
                                           W / 2, H / 2, Math.max(W, H) * 0.6);
        g.addColorStop(0, 'rgba(120,10,6,0)');
        g.addColorStop(1, 'rgba(120,10,6,' + (0.30 + 0.18 * pulse) * (1 - frac / 0.35) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // always-on cinematic vignette
      ctx.save();
      const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42,
                                         W / 2, H / 2, Math.max(W, H) * 0.75);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      if (!p.alive) {
        ctx.save();
        ctx.fillStyle = 'rgba(20,6,4,0.45)';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    },

    /* ------------------------------------------------------- crosshair */
    renderCrosshair(ctx, world, input) {
      const p = world.player;
      if (!p.alive) return;
      const x = input.mouseX, y = input.mouseY;

      // gap grows with the actual spread the weapon will use
      const spreadDeg = p.currentSpread();
      const dist = Math.max(80, p.aimDistance || 300);
      const gap = U.clamp(Math.tan(spreadDeg * Math.PI / 180) * dist * 0.5, 5, 60);
      const len = 9;

      const aiming = world.airSupport && world.airSupport.state === 'aiming';
      const col = aiming ? '#e0c14a' : 'rgba(240,236,220,0.9)';

      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 3.4;
      drawCross(ctx, x, y, gap, len);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      drawCross(ctx, x, y, gap, len);

      // centre dot
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, 1.3, 0, U.TAU); ctx.fill();

      if (aiming) {
        ctx.strokeStyle = 'rgba(224,193,74,0.5)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.arc(x, y, 46, 0, U.TAU); ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'LEFT CLICK TO CONFIRM STRIKE', x, y + 70, 12, '#e0c14a', 'center');
      }
      ctx.restore();

      function drawCross(c, cx, cy, g, l) {
        c.beginPath();
        c.moveTo(cx - g - l, cy); c.lineTo(cx - g, cy);
        c.moveTo(cx + g, cy);     c.lineTo(cx + g + l, cy);
        c.moveTo(cx, cy - g - l); c.lineTo(cx, cy - g);
        c.moveTo(cx, cy + g);     c.lineTo(cx, cy + g + l);
        c.stroke();
      }
    },

    renderHitMarker(ctx, world, W, H, input) {
      if (this.hitMarker <= 0) return;
      const a = this.hitMarker / 0.35;
      const x = input.mouseX, y = input.mouseY;
      const s = 7 + (1 - a) * 5;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = this.hitMarkerKill ? '#e05a3a' : '#f4efdc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x - s, y - s); ctx.lineTo(x - s * 0.45, y - s * 0.45);
      ctx.moveTo(x + s, y - s); ctx.lineTo(x + s * 0.45, y - s * 0.45);
      ctx.moveTo(x - s, y + s); ctx.lineTo(x - s * 0.45, y + s * 0.45);
      ctx.moveTo(x + s, y + s); ctx.lineTo(x + s * 0.45, y + s * 0.45);
      ctx.stroke();
      ctx.restore();
    },

    /* ---------------------------------------------------- bottom left */
    renderVitals(ctx, world, W, H) {
      const p = world.player;
      const touch = !!(TP.touch && TP.touch.isVisible());
      const x = 22, y = touch ? 136 : H - 96;
      const w = 226;

      ctx.save();
      ctx.fillStyle = INK;
      panel(ctx, x - 10, y - 22, w + 20, 84);
      ctx.fill();
      ctx.strokeStyle = GOLD_DIM;
      ctx.lineWidth = 1;
      panel(ctx, x - 10, y - 22, w + 20, 84);
      ctx.stroke();

      const hf = p.health / p.maxHealth;
      label(ctx, 'HEALTH', x, y - 6, 11, GOLD);
      label(ctx, Math.ceil(p.health) + ' / ' + p.maxHealth, x + w, y - 6, 11,
            hf < 0.35 ? RED : PAPER, 'right');
      bar(ctx, x, y, w, 11, hf, hf < 0.35 ? RED : '#a8452f', this.ghostHealth);

      const sf = p.stamina / p.maxStamina;
      label(ctx, p.exhausted ? 'STAMINA — SPENT' : 'STAMINA', x, y + 34, 11,
            p.exhausted ? RED : GOLD);
      bar(ctx, x, y + 40, w, 7, sf, p.exhausted ? '#7a6a3a' : '#c8a13a');
      ctx.restore();
    },

    /* --------------------------------------------------- bottom right */
    renderWeapon(ctx, world, W, H) {
      const p = world.player;
      const st = p.slotState();
      const wpn = st.weapon;
      const touch = !!(TP.touch && TP.touch.isVisible());
      const x = W - 22, y = touch ? 252 : H - 96;
      const w = 250;

      ctx.save();
      ctx.fillStyle = INK;
      panel(ctx, x - w - 10, y - 22, w + 20, 84);
      ctx.fill();
      ctx.strokeStyle = GOLD_DIM;
      ctx.lineWidth = 1;
      panel(ctx, x - w - 10, y - 22, w + 20, 84);
      ctx.stroke();

      label(ctx, wpn.name, x, y - 4, 17, PAPER, 'right');

      // weapon silhouette
      const spr = TP.sprites.weapon(st.id);
      ctx.save();
      ctx.globalAlpha = 0.85;
      const sc = Math.min(1.5, (w - 110) / spr.cw);
      ctx.translate(x - w + 4, y + 26);
      ctx.scale(sc, sc);
      ctx.drawImage(spr, 0, -spr.ch / 2, spr.cw, spr.ch);
      ctx.restore();

      // ammunition
      const low = st.ammo <= wpn.mag * 0.25;
      ctx.font = '700 30px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillStyle = st.ammo === 0 ? RED : (low ? '#d8a13a' : PAPER);
      ctx.fillText(String(st.ammo), x - 52, y + 40);
      ctx.font = '600 15px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(232,223,196,0.55)';
      ctx.fillText('/ ' + st.reserve, x, y + 40);

      // reload progress
      if (p.reloadTimer > 0) {
        const f = 1 - p.reloadTimer / p.reloadTotal;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(x - w, y + 48, w, 5);
        ctx.fillStyle = GOLD;
        ctx.fillRect(x - w, y + 48, w * f, 5);
        label(ctx, 'RELOADING', x - w, y + 44, 11, GOLD, 'left');
      } else if (st.ammo === 0 && st.reserve > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(world.time * 7);
        label(ctx, 'PRESS  R  TO RELOAD', x - w, y + 46, 12,
              'rgba(224,90,58,' + pulse + ')', 'left');
      } else if (st.ammo === 0 && st.reserve === 0) {
        label(ctx, 'NO AMMUNITION', x - w, y + 46, 12, RED, 'left');
      }

      // slot indicator
      const slotY = y - 30;
      p.slots.forEach((s, i) => {
        const sx = x - w + i * 30;
        const active = i === p.slot;
        ctx.fillStyle = active ? GOLD : 'rgba(0,0,0,0.5)';
        rr(ctx, sx, slotY - 12, 24, 15, 3);
        ctx.fill();
        label(ctx, String(i + 1), sx + 12, slotY, 11,
              active ? '#1a1a14' : 'rgba(232,223,196,0.6)', 'center');
      });
      ctx.restore();
    },

    /* ------------------------------------------------ equipment strip */
    renderEquipment(ctx, world, W, H) {
      const p = world.player;
      const items = [
        { key: 'G', n: p.frags, max: p.maxFrags, name: 'FRAG', col: '#a8452f' },
        { key: 'H', n: p.smokes, max: p.maxSmokes, name: 'SMOKE', col: '#8d8d84' },
        { key: 'F', n: p.flashes, max: p.maxFlashes, name: 'FLASH', col: '#c8b45a' }
      ];
      if (world.airSupport) {
        items.push({
          key: 'B', n: world.airSupport.charges, max: world.airSupport.maxCharges,
          name: 'AIR', col: '#5da9d8'
        });
      }

      const bw = 62, gap = 6;
      const total = items.length * bw + (items.length - 1) * gap;
      let x = (W - total) / 2;
      const y = H - 62;

      ctx.save();
      items.forEach((it) => {
        const empty = it.n <= 0;
        ctx.fillStyle = INK;
        panel(ctx, x, y, bw, 44, 6);
        ctx.fill();
        ctx.strokeStyle = empty ? 'rgba(120,110,90,0.28)' : GOLD_DIM;
        ctx.lineWidth = 1;
        panel(ctx, x, y, bw, 44, 6);
        ctx.stroke();

        // key cap
        ctx.fillStyle = empty ? 'rgba(90,86,70,0.4)' : GOLD;
        rr(ctx, x + 5, y + 5, 15, 14, 3);
        ctx.fill();
        label(ctx, it.key, x + 12.5, y + 16, 11, empty ? 'rgba(20,20,16,0.5)' : '#1a1a14', 'center');

        label(ctx, it.name, x + bw - 6, y + 16, 10,
              empty ? 'rgba(200,190,165,0.35)' : 'rgba(232,223,196,0.75)', 'right');

        // pips
        const pipY = y + 30;
        const n = Math.min(it.max, 6);
        const pw = 7, pg = 3;
        const totalP = n * pw + (n - 1) * pg;
        let px = x + (bw - totalP) / 2;
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = i < it.n ? it.col : 'rgba(255,255,255,0.13)';
          rr(ctx, px, pipY, pw, 8, 2);
          ctx.fill();
          px += pw + pg;
        }
        if (it.max > 6) {
          label(ctx, '×' + it.n, x + bw / 2, pipY + 7, 10, PAPER, 'center');
        }
        x += bw + gap;
      });

      // air support status line
      if (world.airSupport && world.airSupport.state === 'inbound') {
        const pulse = 0.5 + 0.5 * Math.sin(world.time * 9);
        label(ctx, 'AIR SUPPORT INBOUND', W / 2, y - 12, 14,
              'rgba(224,90,58,' + (0.6 + 0.4 * pulse) + ')', 'center');
      }
      ctx.restore();
    },

    /* ------------------------------------------------- objective panel */
    renderObjective(ctx, world, W, H) {
      const r = world.mrunner;
      const o = r.currentObjective();
      if (!o) return;

      const x = 22, y = 22, w = Math.min(320, W - 44);
      ctx.save();
      ctx.fillStyle = INK;
      panel(ctx, x, y, w, 58);
      ctx.fill();
      ctx.strokeStyle = GOLD_DIM;
      ctx.lineWidth = 1;
      panel(ctx, x, y, w, 58);
      ctx.stroke();
      // gold spine
      ctx.fillStyle = GOLD;
      ctx.fillRect(x, y + 9, 3, 40);

      label(ctx, 'OBJECTIVE', x + 14, y + 20, 11, GOLD);

      // wrap the objective text to the panel
      ctx.font = '600 14px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      ctx.fillStyle = PAPER;
      ctx.textAlign = 'left';
      wrapText(ctx, o.label, x + 14, y + 38, w - 28, 15, 2);

      // per-type progress read-out
      let sub = null;
      if (o.type === 'capture') {
        sub = o.contested ? 'CONTESTED — CLEAR THE ZONE'
          : Math.round(o.progress * 100) + '% SECURED';
      } else if (o.type === 'defend' || o.type === 'survive') {
        sub = 'HOLD  ' + U.formatTime(o.timeLeft);
      } else if (o.type === 'eliminate') {
        sub = (o.remaining || 0) + ' ENEMIES REMAINING';
      } else if (o.type === 'killTank') {
        sub = (o.remaining || 0) + ' ARMOUR REMAINING';
      } else if (o.type === 'destroy') {
        sub = o.charged ? 'CHARGE ARMED — FALL BACK' : 'PLANT AN EXPLOSIVE CHARGE';
      }

      // multi-objective stage counter
      const stageObjs = r.objectives.filter((q) => q.stage === r.stage && !q.optional);
      if (stageObjs.length > 1) {
        const done = stageObjs.filter((q) => q.state === 'done').length;
        sub = done + ' / ' + stageObjs.length + ' COMPLETE';
      }

      if (sub) label(ctx, sub, x + 14, y + 70, 12, GOLD);

      // objective progress bar
      if ((o.type === 'capture' || o.type === 'defend' || o.type === 'survive') &&
          o.progress !== undefined) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(x, y + 76, w, 4);
        ctx.fillStyle = o.contested ? RED : GOLD;
        ctx.fillRect(x, y + 76, w * U.clamp(o.progress, 0, 1), 4);
      }

      // intel counter
      if (world.stats.intelTotal > 0) {
        label(ctx, 'INTEL  ' + world.stats.intelFound + ' / ' + world.stats.intelTotal,
              x + w - 14, y + 20, 11, BLUE, 'right');
      }
      ctx.restore();
    },

    /* ------------------------------------------------- notifications */
    renderNotifications(ctx, world, W, H) {
      const list = world.notifications;
      ctx.save();
      ctx.textAlign = 'center';
      for (let i = 0; i < list.length; i++) {
        const n = list[i];
        const a = U.clamp(n.life / 0.6, 0, 1);
        const mobile = !!(TP.touch && TP.touch.isVisible());
        const y = (mobile ? Math.max(222, H * 0.27) : 128) + i * 26;
        const colours = { info: PAPER, good: GREEN, warn: '#e0a23a', support: BLUE };
        ctx.globalAlpha = a;
        ctx.font = '600 15px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
        const tw = ctx.measureText(n.text).width;
        ctx.fillStyle = 'rgba(10,12,9,0.6)';
        rr(ctx, W / 2 - tw / 2 - 12, y - 15, tw + 24, 22, 3);
        ctx.fill();
        ctx.fillStyle = colours[n.kind] || PAPER;
        ctx.fillText(n.text, W / 2, y);
      }
      ctx.restore();
    },

    /* -------------------------------------------------------- banner */
    renderBanner(ctx, world, W, H) {
      const r = world.mrunner;
      if (r.bannerTimer <= 0 || !r.banner) return;
      const t = r.bannerTimer / 3.2;
      const a = U.clamp(Math.min(t * 4, (1 - t) * 6 + 1), 0, 1);
      const slide = (1 - U.smoothstep(U.clamp((1 - t) * 5, 0, 1))) * 30;

      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      const mobile = !!(TP.touch && TP.touch.isVisible());
      const cy = (mobile ? H * (H < 520 ? 0.38 : 0.31) : H * 0.24) + slide;
      ctx.font = '700 ' + (mobile ? 23 : 30) + 'px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      const tw = Math.min(W - 76, Math.max(ctx.measureText(r.banner.title).width, mobile ? 210 : 280));
      ctx.fillStyle = 'rgba(10,12,9,0.66)';
      panel(ctx, W / 2 - tw / 2 - 30, cy - 34, tw + 60, 66, 12);
      ctx.fill();
      ctx.strokeStyle = GOLD_DIM;
      ctx.lineWidth = 1.2;
      panel(ctx, W / 2 - tw / 2 - 30, cy - 34, tw + 60, 66, 12);
      ctx.stroke();

      ctx.fillStyle = GOLD;
      ctx.fillText(r.banner.title, W / 2, cy - 4);
      ctx.font = '600 14px "Barlow Condensed", "Arial Narrow", system-ui, sans-serif';
      ctx.fillStyle = PAPER;
      ctx.fillText(r.banner.sub || '', W / 2, cy + 18);
      ctx.restore();
    },

    /* ------------------------------------------- damage direction */
    renderDamageDirection(ctx, world, W, H) {
      if (TP.save && TP.save.data && TP.save.data.settings.showDamage === false) return;
      if (world.damageDirTimer <= 0) return;
      const a = world.damageDirTimer / 1.1;
      const ang = world.damageDirection - Math.PI / 2;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(ang);
      ctx.globalAlpha = a * 0.85;
      const r0 = Math.min(W, H) * 0.20;
      const g = ctx.createLinearGradient(0, -r0, 0, -r0 - 46);
      g.addColorStop(0, 'rgba(224,60,40,0.85)');
      g.addColorStop(1, 'rgba(224,60,40,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-34, -r0);
      ctx.lineTo(0, -r0 - 40);
      ctx.lineTo(34, -r0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    /* -------------------------------------------------------- minimap */
    renderMinimap(ctx, world, W, H, options) {
      options = options || {};
      const size = options.size || 158;
      const x = options.x === undefined ? W - size - 22 : options.x;
      const y = options.y === undefined ? 22 : options.y;
      const t = world.terrain;
      const sx = size / t.w, sy = size / t.h;
      const s = Math.min(sx, sy);
      const mw = t.w * s, mh = t.h * s;
      const ox = x + (size - mw) / 2, oy = y + (size - mh) / 2;

      ctx.save();
      ctx.fillStyle = 'rgba(10,12,9,0.74)';
      panel(ctx, x - 6, y - 6, size + 12, size + 12, 10);
      ctx.fill();
      ctx.strokeStyle = GOLD_DIM;
      ctx.lineWidth = 1;
      panel(ctx, x - 6, y - 6, size + 12, size + 12, 10);
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, mw, mh);
      ctx.clip();

      // scaled-down terrain
      ctx.globalAlpha = 0.55;
      ctx.drawImage(t.ground, 0, 0, t.ground.width, t.ground.height, ox, oy, mw, mh);
      ctx.globalAlpha = 1;

      const px = (wx) => ox + wx * s;
      const py = (wy) => oy + wy * s;

      // objectives
      const active = world.mrunner.activeObjectives();
      active.forEach((o) => {
        if (o.x === undefined) return;
        const c = o.type === 'defend' ? BLUE : (o.type === 'destroy' ? RED : GOLD);
        if (o.radius) {
          ctx.fillStyle = U.rgba(c, 0.18);
          ctx.beginPath(); ctx.arc(px(o.x), py(o.y), o.radius * s, 0, U.TAU); ctx.fill();
        }
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(px(o.x), py(o.y) - 5);
        ctx.lineTo(px(o.x) + 4, py(o.y));
        ctx.lineTo(px(o.x), py(o.y) + 5);
        ctx.lineTo(px(o.x) - 4, py(o.y));
        ctx.closePath();
        ctx.fill();
      });

      // intel that has not been picked up
      world.pickups.forEach((k) => {
        if (k.taken || k.kind !== 'intel') return;
        ctx.fillStyle = BLUE;
        ctx.fillRect(px(k.x) - 1.5, py(k.y) - 1.5, 3, 3);
      });

      // Enemies appear only once they are actually engaging — the minimap is
      // situational awareness, not an all-seeing radar.
      world.soldiers.forEach((sd) => {
        if (!sd.alive) return;
        if (sd.team === 'ally') {
          ctx.fillStyle = BLUE;
          ctx.fillRect(px(sd.x) - 1.5, py(sd.y) - 1.5, 3, 3);
          return;
        }
        const engaged = sd.state === 'attack' || sd.state === 'alert' || sd.muzzleTimer > 0;
        if (!engaged) return;
        ctx.fillStyle = RED;
        ctx.fillRect(px(sd.x) - 1.8, py(sd.y) - 1.8, 3.6, 3.6);
      });

      world.tanks.forEach((tk) => {
        if (!tk.alive) return;
        ctx.fillStyle = tk.team === 'ally' ? BLUE : RED;
        ctx.fillRect(px(tk.x) - 3, py(tk.y) - 3, 6, 6);
      });

      // player with a facing wedge
      const p = world.player;
      ctx.save();
      ctx.translate(px(p.x), py(p.y));
      ctx.rotate(p.angle);
      ctx.fillStyle = 'rgba(240,236,220,0.30)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 22, -0.5, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f4efdc';
      ctx.beginPath();
      ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();

      // mission timer under the map
      const compactMap = size < 120;
      if (compactMap) {
        label(ctx, U.formatTime(world.elapsed), x + size / 2, y + size + 20,
          9, 'rgba(232,223,196,0.72)', 'center');
      } else {
        label(ctx, U.formatTime(world.elapsed), x + size, y + size + 20,
          12, 'rgba(232,223,196,0.6)', 'right');
        label(ctx, world.mission.name, x, y + size + 20, 12, GOLD, 'left');
      }
      ctx.restore();
    },

    /* --------------------------------------------------- world pickups */
    /** Called from world.js while rendering in world space. */
    drawPickup(ctx, p, time) {
      const bob = Math.sin(p.bob) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + bob);

      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(2, 8 - bob, 13, 7, 0, 0, U.TAU);
      ctx.fill();

      if (p.kind === 'ammo') {
        // ammunition crate
        const g = ctx.createLinearGradient(0, -9, 0, 9);
        g.addColorStop(0, '#7d6a3a'); g.addColorStop(1, '#4a3f22');
        ctx.fillStyle = g;
        rr(ctx, -13, -9, 26, 18, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(14,12,8,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.strokeStyle = 'rgba(220,205,150,0.5)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(9, 0); ctx.stroke();
        ctx.fillStyle = '#c9a227';
        for (let i = 0; i < 3; i++) { ctx.fillRect(-7 + i * 6, -6, 3, 4); }
      } else if (p.kind === 'health') {
        const g = ctx.createLinearGradient(0, -9, 0, 9);
        g.addColorStop(0, '#d8d2c0'); g.addColorStop(1, '#9a9484');
        ctx.fillStyle = g;
        rr(ctx, -11, -9, 22, 18, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(14,12,8,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = '#b03a2e';
        ctx.fillRect(-2.5, -6, 5, 12);
        ctx.fillRect(-6.5, -2, 13, 4);
      } else if (p.kind === 'intel') {
        const intel = TP.INTEL[p.intel];
        const pulse = 0.6 + 0.4 * Math.sin(time * 3);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(90,150,200,' + (0.16 * pulse) + ')';
        ctx.beginPath(); ctx.arc(0, 0, 26, 0, U.TAU); ctx.fill();
        ctx.restore();
        // document satchel
        const g = ctx.createLinearGradient(0, -10, 0, 10);
        g.addColorStop(0, '#6a6248'); g.addColorStop(1, '#403b2b');
        ctx.fillStyle = g;
        rr(ctx, -11, -10, 22, 20, 3); ctx.fill();
        ctx.strokeStyle = 'rgba(14,12,8,0.8)'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.fillStyle = '#ddd6bc';
        rr(ctx, -7, -12, 14, 11, 1.5); ctx.fill();
        ctx.strokeStyle = 'rgba(90,84,64,0.7)'; ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-5, -9); ctx.lineTo(5, -9);
        ctx.moveTo(-5, -6.5); ctx.lineTo(3, -6.5);
        ctx.moveTo(-5, -4); ctx.lineTo(4, -4);
        ctx.stroke();
        if (intel) {
          ctx.font = '12px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(intel.icon, 0, 6);
        }
      }
      ctx.restore();
    }
  };

  function trimToWidth(ctx, text, maxWidth) {
    text = String(text);
    if (ctx.measureText(text).width <= maxWidth) return text;
    while (text.length > 2 && ctx.measureText(text + '…').width > maxWidth) {
      text = text.slice(0, -1);
    }
    return text.trimEnd() + '…';
  }

  /** Word-wrap helper limited to `maxLines`, ellipsised if it overflows. */
  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    if (lines.length === maxLines) {
      // squeeze any remainder into the final line
      const used = lines.join(' ').split(' ').length;
      if (used < words.length) {
        let last = lines[maxLines - 1];
        for (let i = used; i < words.length; i++) {
          const test = last + ' ' + words[i];
          if (ctx.measureText(test + '…').width > maxWidth) { last += '…'; break; }
          last = test;
        }
        lines[maxLines - 1] = last;
      }
    }
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
    return lines.length;
  }

  HUD.wrapText = wrapText;
  HUD.panel = panel;
  HUD.label = label;
  HUD.bar = bar;

  TP.hud = HUD;
})(window);
