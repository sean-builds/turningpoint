/* =========================================================================
   TURNING POINT - phone/tablet touch controls
   Dual-stick combat input with scalable, handed, save-backed presentation.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  const Touch = {
    root: null,
    input: null,
    app: null,
    move: { pointer: null, x: 0, y: 0 },
    aim: { pointer: null, x: 0, y: 0 },
    active: false,

    init(input, app) {
      this.root = document.getElementById('touch-controls');
      this.input = input;
      this.app = app;
      if (!this.root) return;

      this.bindStick(this.root.querySelector('[data-stick="move"]'), 'move');
      this.bindStick(this.root.querySelector('[data-stick="aim"]'), 'aim');
      this.root.querySelectorAll('[data-touch-action]').forEach((button) => this.bindButton(button));

      this.applySettings();
      this.updateVisibility(app.state);
      global.addEventListener('orientationchange', () => setTimeout(() => this.applySettings(), 120));
    },

    capable() {
      return (navigator.maxTouchPoints || 0) > 0 ||
        (global.matchMedia && global.matchMedia('(pointer: coarse)').matches);
    },

    shouldShow() {
      if (!this.root || !TP.save || !TP.save.data) return false;
      const mode = TP.save.data.settings.touchControls || 'auto';
      if (mode === 'off') return false;
      return mode === 'on' || this.capable();
    },

    isVisible() {
      return !!(this.root && this.root.classList.contains('visible'));
    },

    updateVisibility(state) {
      if (!this.root) return;
      const show = state === 'playing' && this.shouldShow();
      this.active = show;
      this.root.classList.toggle('visible', show);
      document.body.classList.toggle('touch-playing', show);
      if (!show) this.releaseAll();
    },

    applySettings() {
      if (!this.root || !TP.save || !TP.save.data) return;
      const s = TP.save.data.settings;
      const doc = document.documentElement;
      doc.style.setProperty('--touch-move-scale', clamp(s.touchMoveSize, 0.7, 1.45, 1));
      doc.style.setProperty('--touch-aim-scale', clamp(s.touchAimSize, 0.7, 1.45, 1));
      doc.style.setProperty('--touch-button-scale', clamp(s.touchButtonSize, 0.7, 1.45, 1));
      doc.style.setProperty('--touch-opacity', clamp(s.touchOpacity, 0.35, 1, 0.82));
      this.root.classList.toggle('southpaw', s.touchLayout === 'southpaw');
      this.updateVisibility(this.app ? this.app.state : 'menu');
    },

    bindStick(el, kind) {
      if (!el) return;
      const knob = el.querySelector('.touch-stick-knob');
      const state = this[kind];

      const update = (e) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const limit = r.width * 0.31;
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > limit) { dx = dx / d * limit; dy = dy / d * limit; }
        state.x = limit ? dx / limit : 0;
        state.y = limit ? dy / limit : 0;
        knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';

        if (kind === 'move') {
          this.input.axisX = state.x;
          this.input.axisY = state.y;
        } else {
          const magnitude = Math.hypot(state.x, state.y);
          if (magnitude > 0.08) {
            const reach = Math.max(this.app.viewW, this.app.viewH) * 0.62;
            this.input.mouseX = this.app.viewW / 2 + state.x * reach;
            this.input.mouseY = this.app.viewH / 2 + state.y * reach;
          }
        }
      };

      el.addEventListener('pointerdown', (e) => {
        if (!this.active || state.pointer !== null) return;
        e.preventDefault();
        TP.audio.unlock();
        state.pointer = e.pointerId;
        el.classList.add('active');
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        update(e);
      });
      el.addEventListener('pointermove', (e) => {
        if (e.pointerId !== state.pointer) return;
        e.preventDefault(); update(e);
      });
      const end = (e) => {
        if (e.pointerId !== state.pointer) return;
        state.pointer = null; state.x = 0; state.y = 0;
        knob.style.transform = 'translate(0px,0px)';
        el.classList.remove('active');
        if (kind === 'move') { this.input.axisX = 0; this.input.axisY = 0; }
        if (this.app && this.app.scheduleResize) this.app.scheduleResize();
        // Releasing the aim stick keeps the last facing direction. Fire is a
        // separate control so players can track a target without shooting.
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', (e) => { if (e.pointerId === state.pointer) end(e); });
    },

    bindButton(button) {
      const raw = button.dataset.touchAction;
      const press = (e) => {
        if (!this.active) return;
        e.preventDefault(); e.stopPropagation();
        TP.audio.unlock();
        button.classList.add('active');
        try { button.setPointerCapture(e.pointerId); } catch (_) {}

        if (raw === 'swap') {
          const p = this.app.world && this.app.world.player;
          this.input.pulse(p && p.slot === 0 ? 'slot2' : 'slot1');
        } else if (raw === 'fullscreen') {
          this.toggleFullscreen();
        } else {
          if (raw === 'fire') this.input.touchFire = true;
          this.input.setVirtual(raw, true);
        }
      };
      const release = (e) => {
        button.classList.remove('active');
        if (raw === 'fire') this.input.touchFire = false;
        if (raw !== 'swap' && raw !== 'fullscreen') this.input.setVirtual(raw, false);
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
    },

    toggleFullscreen() {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
        } else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } catch (_) {}
    },

    update(world) {
      if (!this.root || !this.isVisible() || !world) return;
      const p = world.player;
      this.setCount('frag', p.frags);
      this.setCount('smoke', p.smokes);
      this.setCount('flash', p.flashes);
      this.setCount('special', world.airSupport ? world.airSupport.charges : 0);
      const air = this.root.querySelector('[data-touch-action="special"]');
      if (air) air.classList.toggle('unavailable', !world.airSupport);
      const reload = this.root.querySelector('[data-touch-action="reload"]');
      if (reload) reload.classList.toggle('busy', p.reloadTimer > 0);
      const swap = this.root.querySelector('[data-touch-action="swap"] .touch-key');
      if (swap) swap.textContent = p.slot === 0 ? '2' : '1';
    },

    setCount(name, value) {
      const el = this.root.querySelector('[data-touch-count="' + name + '"]');
      if (el) {
        el.textContent = value;
        el.parentElement.classList.toggle('empty', value <= 0);
      }
    },

    releaseAll() {
      if (!this.input) return;
      this.move.pointer = this.aim.pointer = null;
      this.move.x = this.move.y = this.aim.x = this.aim.y = 0;
      this.input.axisX = this.input.axisY = 0;
      this.input.touchFire = false;
      this.input.virtualDown = {};
      if (this.root) {
        this.root.querySelectorAll('.active').forEach((el) => el.classList.remove('active'));
        this.root.querySelectorAll('.touch-stick-knob').forEach((el) => { el.style.transform = 'translate(0px,0px)'; });
      }
    }
  };

  function clamp(v, lo, hi, fallback) {
    v = Number(v);
    return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
  }

  TP.touch = Touch;
})(window);
