/* =========================================================================
   TURNING POINT — application controller
   Input, the game loop, the screen state machine and the save system.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  /* ===================================================================== */
  /*  INPUT                                                                */
  /* ===================================================================== */
  const BINDINGS = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyR: 'reload',
    KeyG: 'frag',
    KeyH: 'smoke',
    KeyF: 'flash',
    KeyB: 'special',
    KeyE: 'interact',
    Digit1: 'slot1', Digit2: 'slot2',
    Escape: 'pause',
    Space: 'confirm',
    Enter: 'confirm',
    KeyM: 'mute'
  };

  function Input(canvas) {
    this.down = {};
    this.justPressed = {};
    this.virtualDown = {};
    this.virtualPressed = {};
    this.axisX = 0;
    this.axisY = 0;
    this.touchFire = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.canvas = canvas;
    this.enabled = true;

    const self = this;

    window.addEventListener('keydown', (e) => {
      const action = BINDINGS[e.code];
      if (action) {
        // stop the page scrolling / activating buttons underneath
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        if (!self.down[action]) self.justPressed[action] = true;
        self.down[action] = true;
      }
      self.lastKey = e.code;
    });

    window.addEventListener('keyup', (e) => {
      const action = BINDINGS[e.code];
      if (action) self.down[action] = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      self.mouseX = (e.clientX - r.left) * (canvas.width / r.width) / TP.app.dpr;
      self.mouseY = (e.clientY - r.top) * (canvas.height / r.height) / TP.app.dpr;
    });

    canvas.addEventListener('mousedown', (e) => {
      const action = e.button === 0 ? 'fire' : e.button === 2 ? 'cancel' : null;
      if (!action) return;
      if (!self.down[action]) self.justPressed[action] = true;
      self.down[action] = true;
      TP.audio.unlock();
    });

    window.addEventListener('mouseup', (e) => {
      const action = e.button === 0 ? 'fire' : e.button === 2 ? 'cancel' : null;
      if (action) self.down[action] = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // never leave a key stuck down when focus is lost
    window.addEventListener('blur', () => {
      self.clear();
      if (TP.touch) TP.touch.releaseAll();
    });
  }

  Input.prototype.isDown = function (a) {
    // Keep a very quick phone tap alive for one game frame. Some mobile
    // browsers can deliver pointerdown and pointerup between two renders.
    return this.enabled && (!!this.down[a] || !!this.virtualDown[a] || !!this.virtualPressed[a]);
  };
  Input.prototype.pressed = function (a) {
    return this.enabled && (!!this.justPressed[a] || !!this.virtualPressed[a]);
  };
  Input.prototype.setVirtual = function (a, on) {
    if (on && !this.virtualDown[a]) this.virtualPressed[a] = true;
    this.virtualDown[a] = !!on;
  };
  Input.prototype.pulse = function (a) {
    this.virtualPressed[a] = true;
  };
  Input.prototype.endFrame = function () {
    this.justPressed = {};
    this.virtualPressed = {};
  };
  Input.prototype.clear = function () {
    this.down = {}; this.justPressed = {};
    this.virtualDown = {}; this.virtualPressed = {};
    this.axisX = this.axisY = 0;
    this.touchFire = false;
  };

  /* ===================================================================== */
  /*  SAVE                                                                 */
  /* ===================================================================== */
  const SAVE_KEY = 'turningpoint.save.v1';

  const Save = {
    data: null,

    defaults() {
      return {
        version: 1,
        xp: 0,
        lastCountry: null,
        missions: {},          // id -> { completed, bestScore, bestAccuracy, quizScore, intel:[] }
        intel: [],             // every intel id ever collected
        settings: {
          master: 0.8, sfx: 0.9, music: 0.45,
          difficulty: 'regular', showDamage: true,
          touchControls: 'auto', touchLayout: 'standard',
          touchMoveSize: 1, touchAimSize: 1, touchButtonSize: 1,
          touchOpacity: 0.8
        }
      };
    },

    load() {
      try {
        const raw = global.localStorage.getItem(SAVE_KEY);
        this.data = raw ? Object.assign(this.defaults(), JSON.parse(raw)) : this.defaults();
        this.data.settings = Object.assign(this.defaults().settings, this.data.settings || {});
      } catch (e) {
        this.data = this.defaults();
      }
      return this.data;
    },

    save() {
      try {
        global.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
      } catch (e) { /* private browsing or quota — the game still plays */ }
    },

    reset() {
      this.data = this.defaults();
      this.save();
    },

    mission(id) {
      if (!this.data.missions[id]) {
        this.data.missions[id] = {
          completed: false, bestScore: 0, bestAccuracy: 0, quizScore: 0, intel: []
        };
      }
      return this.data.missions[id];
    },

    /** A mission is unlocked if it is the first of its campaign, or the one
     *  before it in the same campaign has been completed. */
    isUnlocked(mission) {
      if (mission.index === 0) return true;
      const list = TP.missionsFor(mission.country);
      const prev = list[mission.index - 1];
      return !!(prev && this.mission(prev.id).completed);
    },

    countryProgress(countryId) {
      const list = TP.missionsFor(countryId);
      let done = 0;
      list.forEach((m) => { if (this.mission(m.id).completed) done++; });
      return { done: done, total: list.length };
    },

    addXp(n) {
      this.data.xp += n;
      this.save();
      return this.data.xp;
    },

    rank() {
      const xp = this.data.xp;
      const ranks = [
        [0, 'RECRUIT'], [500, 'PRIVATE'], [1200, 'CORPORAL'], [2200, 'SERGEANT'],
        [3600, 'LIEUTENANT'], [5400, 'CAPTAIN'], [7600, 'MAJOR'], [10500, 'COLONEL'],
        [14000, 'GENERAL']
      ];
      let r = ranks[0];
      ranks.forEach((k) => { if (xp >= k[0]) r = k; });
      const idx = ranks.indexOf(r);
      const next = ranks[idx + 1] || null;
      return {
        name: r[1], xp: xp, base: r[0],
        next: next ? next[0] : null,
        nextName: next ? next[1] : null
      };
    }
  };

  TP.save = Save;

  /* ===================================================================== */
  /*  APPLICATION                                                          */
  /* ===================================================================== */
  const App = {
    state: 'boot',
    canvas: null,
    ctx: null,
    dpr: 1,
    world: null,
    input: null,
    lastTime: 0,
    accum: 0,
    fps: 0,
    fpsSamples: [],
    countryId: null,
    mission: null,
    pendingResult: null,
    debugOverlay: false,

    init() {
      this.canvas = document.getElementById('game');
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.canvas.addEventListener('contextlost', (e) => {
        e.preventDefault();
        this._contextLost = true;
      });
      this.canvas.addEventListener('contextrestored', () => {
        this._contextLost = false;
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        this.resize();
      });
      this.input = new Input(this.canvas);

      Save.load();
      TP.audio.setVolume('master', Save.data.settings.master);
      TP.audio.setVolume('sfx', Save.data.settings.sfx);
      TP.audio.setVolume('music', Save.data.settings.music);

      TP.touch.init(this.input, this);
      TP.menu.init(this);

      window.addEventListener('resize', () => this.scheduleResize());
      if (global.visualViewport) {
        global.visualViewport.addEventListener('resize', () => this.scheduleResize());
      }
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.leaveForeground();
        else if (this.state !== 'paused') TP.audio.resume();
      });
      window.addEventListener('blur', () => this.leaveForeground());
      window.addEventListener('focus', () => {
        if (!document.hidden && this.state !== 'paused') TP.audio.resume();
      });
      window.addEventListener('pagehide', () => {
        TP.audio.stopCombat();
        TP.audio.suspend();
      });
      this.resize();

      this.setState('menu');
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.frame(t));
    },

    leaveForeground() {
      if (this.state === 'playing') this.setState('paused');
      TP.audio.suspend();
    },

    scheduleResize() {
      if (this._resizePending) return;
      this._resizePending = true;
      requestAnimationFrame(() => {
        this._resizePending = false;
        this.resize();
      });
    },

    resize() {
      // Address-bar animation can resize visualViewport while a finger is on
      // a joystick. Preserve the live frame until that gesture ends.
      if (this.state === 'playing' && TP.touch &&
          (TP.touch.move.pointer !== null || TP.touch.aim.pointer !== null)) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const dprChanged = this.dpr !== dpr;
      // visualViewport tracks the actually usable phone/tablet display as the
      // browser chrome expands or collapses. Keep only tiny emergency minima;
      // never force a desktop-sized canvas onto a short landscape phone.
      const viewport = global.visualViewport;
      const w = Math.max(280, Math.round(viewport ? viewport.width : window.innerWidth));
      const h = Math.max(220, Math.round(viewport ? viewport.height : window.innerHeight));
      const backingW = Math.floor(w * dpr);
      const backingH = Math.floor(h * dpr);
      // Assigning canvas.width/height clears the entire frame. Mobile browsers
      // can emit repeated visualViewport resize events while a joystick is
      // being dragged, which previously produced a persistent black screen.
      if (this.canvas.width !== backingW || this.canvas.height !== backingH || dprChanged) {
        this.canvas.width = backingW;
        this.canvas.height = backingH;
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      this.dpr = dpr;
      if (this.canvas.style.width !== w + 'px') this.canvas.style.width = w + 'px';
      if (this.canvas.style.height !== h + 'px') this.canvas.style.height = h + 'px';
      this.viewW = w;
      this.viewH = h;
      if (this.world) this.world.resize(w, h);
      if (TP.touch) TP.touch.applySettings();
    },

    setState(next) {
      const prev = this.state;
      this.state = next;
      this.input.clear();
      TP.menu.onStateChange(next, prev);

      const inGame = next === 'playing';
      this.canvas.classList.toggle('crosshair', inGame);
      if (this.world) this.world.paused = next !== 'playing';
      if (TP.touch) TP.touch.updateVisibility(next);
      if (next === 'paused') TP.audio.suspend();
      else if (next === 'playing' && !document.hidden) TP.audio.resume();
    },

    /* ---------------------------------------------------- mission flow */
    chooseCountry(id) {
      this.countryId = id;
      Save.data.lastCountry = id;
      Save.save();
      this.setState('missions');
    },

    startMission(missionId) {
      const mission = TP.getMission(missionId);
      if (!mission) return;
      this.mission = mission;
      this.setState('briefing');
    },

    beginCombat() {
      TP.audio.unlock();
      TP.hud.reset();
      const self = this;

      this.world = new TP.World({
        mission: this.mission,
        countryId: this.countryId,
        difficulty: Save.data.settings.difficulty,
        onEvent: (name, data) => self.onWorldEvent(name, data)
      });
      this.world.resize(this.viewW, this.viewH);
      this.world.centreCamera();

      TP.audio.startCombat(this.mission.theme);
      this.setState('playing');
    },

    onWorldEvent(name, data) {
      if (name === 'hitmarker') {
        TP.hud.onHit(false);
      } else if (name === 'kill') {
        TP.hud.onHit(true);
      } else if (name === 'intel') {
        TP.menu.showIntel(data.intel);
      } else if (name === 'mission-complete') {
        this.finishMission(true);
      } else if (name === 'mission-failed') {
        this.finishMission(false, data && data.reason);
      }
    },

    finishMission(success, reason) {
      const w = this.world;
      const s = w.stats;
      const accuracy = s.shotsFired > 0 ? s.shotsHit / s.shotsFired : 0;

      // Score is deliberately not just kills: objectives and intel matter more.
      const objectiveScore = w.mrunner.score;
      const killScore = s.kills * 100 + s.tanksDestroyed * 600;
      const accuracyBonus = Math.round(accuracy * 1200);
      const intelBonus = s.intelFound * 250;
      const timeBonus = success ? Math.max(0, Math.round(900 - s.timeTaken * 2)) : 0;
      const total = success
        ? objectiveScore + killScore + accuracyBonus + intelBonus + timeBonus
        : Math.round((objectiveScore + killScore) * 0.35);

      this.pendingResult = {
        success: success,
        reason: reason,
        mission: this.mission,
        stats: s,
        accuracy: accuracy,
        breakdown: [
          { label: 'OBJECTIVES', value: objectiveScore },
          { label: 'ENEMIES DEFEATED', value: killScore },
          { label: 'ACCURACY BONUS', value: accuracyBonus },
          { label: 'INTEL RECOVERED', value: intelBonus },
          { label: 'TIME BONUS', value: timeBonus }
        ],
        score: total,
        xpEarned: 0,
        intelCollected: w.mrunner.intelFound.slice()
      };

      if (success) {
        const rec = Save.mission(this.mission.id);
        rec.completed = true;
        rec.bestScore = Math.max(rec.bestScore, total);
        rec.bestAccuracy = Math.max(rec.bestAccuracy, accuracy);
        w.mrunner.intelFound.forEach((id) => {
          if (rec.intel.indexOf(id) === -1) rec.intel.push(id);
          if (Save.data.intel.indexOf(id) === -1) Save.data.intel.push(id);
        });
        const xp = TP.XP.missionComplete + s.intelFound * TP.XP.intel;
        this.pendingResult.xpEarned = xp;
        Save.addXp(xp);
        Save.save();
      }

      this.setState(success ? 'debrief' : 'failed');
    },

    restartMission() {
      this.beginCombat();
    },

    quitToMenu() {
      TP.audio.stopCombat();
      this.world = null;
      this.setState('missions');
    },

    /* ------------------------------------------------------------ loop */
    frame(now) {
      // Queue first so a one-off mobile canvas/context error cannot kill the
      // game loop permanently.
      requestAnimationFrame((t) => this.frame(t));
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      // clamp so a tab-switch never teleports everything across the map
      const dt = Math.min(rawDt, 1 / 20);

      this.fpsSamples.push(rawDt);
      if (this.fpsSamples.length > 40) this.fpsSamples.shift();

      try {
        this.update(dt);
        if (!this._contextLost) this.render(dt);
      } catch (error) {
        if (this._lastFrameError !== String(error)) {
          this._lastFrameError = String(error);
          console.error('TURNING POINT frame recovered:', error);
        }
      } finally {
        this.input.endFrame();
      }
    },

    update(dt) {
      if (this.state === 'playing' && this.world) {
        if (this.input.pressed('pause')) {
          this.setState('paused');
          this.input.endFrame();
          return;
        }
        this.world.update(dt, this.input);
        TP.hud.update(dt, this.world);
        TP.touch.update(this.world);
      } else if (this.state === 'paused') {
        if (this.input.pressed('pause')) this.setState('playing');
      } else {
        TP.audio.update(dt);
      }

      TP.menu.update(dt);
    },

    render(dt) {
      const ctx = this.ctx;
      const W = this.viewW, H = this.viewH;

      // Every frame is authoritative. Reset any transient drawing state and
      // paint an opaque base before the camera moves. Without this, a browser
      // that preserves a leaked alpha/composite state blends new positions
      // over old ones, producing the full-screen ghosting shown in the mobile
      // movement report.
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#0a0d0c';
      ctx.fillRect(0, 0, W, H);

      if (this.world && (this.state === 'playing' || this.state === 'paused' ||
                         this.state === 'debrief' || this.state === 'failed')) {
        this.world.render(ctx, this.input);
        if (this.state === 'playing') {
          TP.hud.render(ctx, this.world, this.input);
        } else {
          // dim the battlefield behind an overlay screen
          ctx.save();
          ctx.fillStyle = 'rgba(8,10,7,0.72)';
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      } else {
        TP.menu.renderBackdrop(ctx, W, H, dt);
      }

      if (this.debugOverlay) this.renderDebug(ctx, W, H);
    },

    renderDebug(ctx, W, H) {
      const avg = this.fpsSamples.reduce((a, b) => a + b, 0) / Math.max(1, this.fpsSamples.length);
      const lines = ['FPS ' + Math.round(1 / Math.max(avg, 0.0001))];
      if (this.world) {
        const w = this.world;
        lines.push('soldiers ' + w.soldiers.length);
        lines.push('bullets ' + w.bullets.length);
        lines.push('particles ' + TP.fx.activeCount());
        lines.push('smokes ' + TP.fx.smokes.length);
        lines.push('props ' + w.terrain.props.length);
        lines.push('sprites ' + TP.sprites.stats().cached);
        lines.push('stage ' + w.mrunner.stage);
      }
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(W - 172, H - 20 - lines.length * 15, 160, lines.length * 15 + 10);
      ctx.font = '11px monospace';
      ctx.fillStyle = '#8fd18f';
      ctx.textAlign = 'left';
      lines.forEach((l, i) => ctx.fillText(l, W - 164, H - 22 - (lines.length - 1 - i) * 15));
      ctx.restore();
    }
  };

  TP.app = App;

  window.addEventListener('DOMContentLoaded', () => {
    try {
      App.init();
    } catch (err) {
      console.error('TURNING POINT failed to start:', err);
      const el = document.getElementById('boot-error');
      if (el) {
        el.style.display = 'block';
        el.textContent = 'Failed to start: ' + err.message;
      }
    }
  });

  // Debug overlay toggle
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F3') { App.debugOverlay = !App.debugOverlay; e.preventDefault(); }
  });

})(window);
