/* =========================================================================
   TURNING POINT — audio
   Every sound is synthesised with the Web Audio API. No external files, no
   copyright questions. Weapons get distinct character from their noise
   colour, body resonance and decay rather than from samples.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;

  let ctx = null;
  let master = null, sfxBus = null, musicBus = null;
  let noiseBuf = null;
  let started = false;
  let ambience = null;
  let musicTimer = 0, musicOn = false;
  let lifecycleSuspended = false;

  const settings = { master: 0.8, sfx: 0.9, music: 0.45, enabled: true };

  function ensure() {
    if (ctx) return ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = settings.master;
    master.connect(ctx.destination);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = settings.sfx;
    sfxBus.connect(master);

    musicBus = ctx.createGain();
    musicBus.gain.value = settings.music;
    musicBus.connect(master);

    return ctx;
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  function ensureNoiseBuffer() {
    if (noiseBuf) return noiseBuf;
    const len = Math.max(2048, Math.floor(ctx.sampleRate * 0.5));
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function noise(dur, gainVal, filterType, freq, q, dest) {
    // Allocate this only when a noise-based effect is actually requested.
    // Creating and filling a large buffer during the PLAY tap caused a long
    // main-thread stall on some phones. The source loops, so half a second is
    // enough for effects of any duration.
    ensureNoiseBuffer();
    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer();
    src.loop = true;
    src.playbackRate.value = U.rand.f(0.92, 1.08);

    const filt = ctx.createBiquadFilter();
    filt.type = filterType || 'lowpass';
    filt.frequency.value = freq || 1200;
    filt.Q.value = q || 1;

    const g = ctx.createGain();
    g.gain.value = 0;

    src.connect(filt); filt.connect(g); g.connect(dest || sfxBus);
    src.start();
    src.stop(now() + dur + 0.1);
    return { src: src, filt: filt, gain: g };
  }

  function tone(type, f0, f1, dur, gainVal, dest) {
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    const g = ctx.createGain();
    o.frequency.setValueAtTime(f0, now());
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), now() + dur);
    g.gain.setValueAtTime(0, now());
    g.gain.linearRampToValueAtTime(gainVal, now() + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0008, now() + dur);
    o.connect(g); g.connect(dest || sfxBus);
    o.start();
    o.stop(now() + dur + 0.05);
    return o;
  }

  /** Distance attenuation + a little stereo placement. */
  function placed(vol, pan) {
    const g = ctx.createGain();
    g.gain.value = vol;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = U.clamp(pan || 0, -1, 1);
      g.connect(p); p.connect(sfxBus);
      return g;
    }
    g.connect(sfxBus);
    return g;
  }

  const SFX = {
    /* ------------------------------------------------------------ guns */
    rifle(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.34, 1, 'lowpass', 2600, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.9, t + 0.003);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.30);
      n.filt.frequency.setValueAtTime(4200, t);
      n.filt.frequency.exponentialRampToValueAtTime(420, t + 0.26);
      tone('triangle', 190, 55, 0.20, 0.34, dest);
      tone('square', 95, 40, 0.10, 0.15, dest);
    },
    smg(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.16, 1, 'bandpass', 1700, 1.4, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.62, t + 0.002);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
      n.filt.frequency.setValueAtTime(2600, t);
      n.filt.frequency.exponentialRampToValueAtTime(600, t + 0.12);
      tone('square', 150, 60, 0.09, 0.20, dest);
    },
    pistol(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.20, 1, 'bandpass', 2100, 1.1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.55, t + 0.002);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      tone('triangle', 240, 70, 0.12, 0.22, dest);
    },
    mg(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.20, 1, 'lowpass', 2200, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.72, t + 0.002);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.17);
      tone('sawtooth', 130, 48, 0.13, 0.24, dest);
    },
    mg42(vol, pan) {
      // the famously high cyclic rate reads as a buzz rather than a beat
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.11, 1, 'bandpass', 2400, 2.0, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.5, t + 0.0015);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
      tone('sawtooth', 210, 90, 0.07, 0.16, dest);
    },

    /* ------------------------------------------------- impacts and booms */
    impact(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.10, 1, 'highpass', 1800, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.3, t + 0.002);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
    },
    ricochet(vol, pan) {
      const dest = placed(vol, pan);
      tone('sine', U.rand.f(1400, 2600), U.rand.f(300, 700), 0.22, 0.14, dest);
    },
    explosion(vol, pan, size) {
      const s = size || 1;
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(1.5 * s, 1, 'lowpass', 900, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(1.0, t + 0.01);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.1 * s);
      n.filt.frequency.setValueAtTime(1800, t);
      n.filt.frequency.exponentialRampToValueAtTime(90, t + 0.9 * s);
      tone('sine', 110 * (1 / s), 24, 0.85 * s, 0.85, dest);
      tone('triangle', 60, 18, 1.1 * s, 0.5, dest);
    },
    tankFire(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.9, 1, 'lowpass', 1400, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.95, t + 0.005);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.7);
      n.filt.frequency.setValueAtTime(2600, t);
      n.filt.frequency.exponentialRampToValueAtTime(120, t + 0.6);
      tone('square', 140, 34, 0.5, 0.6, dest);
    },

    /* ---------------------------------------------------------- handling */
    reload(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      [0, 0.13, 0.26].forEach((off, i) => {
        const n = noise(0.09, 1, 'bandpass', 1800 + i * 600, 3, dest);
        n.gain.gain.setValueAtTime(0.0001, t + off);
        n.gain.gain.linearRampToValueAtTime(0.30, t + off + 0.004);
        n.gain.gain.exponentialRampToValueAtTime(0.0008, t + off + 0.07);
      });
    },
    dryFire(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(0.05, 1, 'bandpass', 3200, 4, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.28, t + 0.002);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.04);
    },
    footstep(vol, pan, surface) {
      const dest = placed(vol, pan);
      const t = now();
      const freq = surface === 'snow' ? 900 : surface === 'stone' ? 2600 : 1400;
      const n = noise(0.10, 1, 'bandpass', freq, 1.6, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.22, t + 0.006);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);
    },
    grenadeBounce(vol, pan) {
      const dest = placed(vol, pan);
      tone('triangle', 420, 180, 0.10, 0.16, dest);
    },
    pinPull(vol, pan) {
      const dest = placed(vol, pan);
      tone('square', 1800, 1400, 0.05, 0.10, dest);
    },

    /* -------------------------------------------------------- atmosphere */
    aircraft(vol, pan, kind) {
      const dest = placed(vol, pan);
      const t = now();
      const dur = 3.4;
      const n = noise(dur, 1, 'bandpass', kind === 'bomber' ? 190 : 320, 3.5, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.5, t + 1.1);
      n.gain.gain.linearRampToValueAtTime(0.5, t + 1.9);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      const g = ctx.createGain();
      o.frequency.setValueAtTime(kind === 'bomber' ? 62 : 108, t);
      o.frequency.linearRampToValueAtTime(kind === 'bomber' ? 78 : 150, t + 1.6);
      o.frequency.linearRampToValueAtTime(kind === 'bomber' ? 48 : 82, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 1.0);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(dest);
      o.start(); o.stop(t + dur + 0.1);
    },
    siren(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      const g = ctx.createGain();
      o.frequency.setValueAtTime(420, t);
      o.frequency.linearRampToValueAtTime(900, t + 0.9);
      o.frequency.linearRampToValueAtTime(380, t + 2.0);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.2);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 2.1);
      o.connect(g); g.connect(dest);
      o.start(); o.stop(t + 2.2);
    },
    distantBattle(vol, pan) {
      const dest = placed(vol, pan);
      const t = now();
      const n = noise(1.2, 1, 'lowpass', 260, 1, dest);
      n.gain.gain.setValueAtTime(0.0001, t);
      n.gain.gain.linearRampToValueAtTime(0.35, t + 0.05);
      n.gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.0);
      tone('sine', 70, 26, 0.8, 0.3, dest);
    },

    /* ------------------------------------------------------------- UI */
    uiMove(vol) {
      const dest = placed(vol === undefined ? 0.5 : vol, 0);
      tone('square', 620, 620, 0.035, 0.06, dest);
    },
    uiSelect(vol) {
      const dest = placed(vol === undefined ? 0.6 : vol, 0);
      tone('square', 480, 720, 0.09, 0.09, dest);
      tone('square', 720, 960, 0.12, 0.05, dest);
    },
    uiBack(vol) {
      const dest = placed(vol === undefined ? 0.5 : vol, 0);
      tone('square', 520, 300, 0.10, 0.07, dest);
    },
    objective(vol) {
      const dest = placed(vol === undefined ? 0.7 : vol, 0);
      const t = now();
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        const g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.10);
        g.gain.linearRampToValueAtTime(0.13, t + i * 0.10 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.10 + 0.42);
        o.connect(g); g.connect(dest);
        o.start(t + i * 0.10); o.stop(t + i * 0.10 + 0.5);
      });
    },
    fail(vol) {
      const dest = placed(vol === undefined ? 0.7 : vol, 0);
      const t = now();
      [392, 311, 233].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        const g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.16);
        g.gain.linearRampToValueAtTime(0.14, t + i * 0.16 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.16 + 0.6);
        o.connect(g); g.connect(dest);
        o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.7);
      });
    },
    correct(vol) {
      const dest = placed(vol === undefined ? 0.7 : vol, 0);
      const t = now();
      [659.25, 987.77].forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        const g = ctx.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.08);
        g.gain.linearRampToValueAtTime(0.14, t + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.08 + 0.35);
        o.connect(g); g.connect(dest);
        o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.4);
      });
    },
    wrong(vol) {
      const dest = placed(vol === undefined ? 0.6 : vol, 0);
      tone('sawtooth', 220, 130, 0.35, 0.11, dest);
    },
    pickup(vol) {
      const dest = placed(vol === undefined ? 0.6 : vol, 0);
      tone('sine', 880, 1320, 0.14, 0.10, dest);
    },
    heartbeat(vol) {
      const dest = placed(vol === undefined ? 0.8 : vol, 0);
      tone('sine', 70, 40, 0.20, 0.35, dest);
    }
  };

  /* ----------------------------------------------------- ambient bed */
  function startAmbience(theme) {
    if (!ctx || ambience) return;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(musicBus);

    const src = ctx.createBufferSource();
    src.buffer = ensureNoiseBuffer();
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = theme === 'pacific' ? 900 : 380;
    filt.Q.value = 0.6;
    src.connect(filt); filt.connect(g);
    src.start();
    g.gain.linearRampToValueAtTime(theme === 'pacific' ? 0.05 : 0.035, now() + 3);

    ambience = { src: src, gain: g, filt: filt };
  }

  function stopAmbience() {
    if (!ambience) return;
    const a = ambience;
    ambience = null;
    try {
      a.gain.gain.linearRampToValueAtTime(0, now() + 0.8);
      a.src.stop(now() + 1.0);
    } catch (e) { /* already stopped */ }
  }

  /* Sparse, slow minor-key drone. Atmospheric, never a melody that competes
     with the firefight. */
  const MOTIF = [146.83, 174.61, 220.00, 164.81, 130.81, 196.00];
  function musicTick(dt) {
    if (!musicOn || !ctx) return;
    musicTimer -= dt;
    if (musicTimer > 0) return;
    musicTimer = U.rand.f(4.5, 8.0);
    const f = U.rand.pick(MOTIF);
    const t = now();
    [1, 2].forEach((mult, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = f * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.075 : 0.03, t + 1.6);
      g.gain.linearRampToValueAtTime(0, t + 5.2);
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 700;
      o.connect(filt); filt.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + 5.4);
    });
  }

  /* --------------------------------------------------------- public API */
  TP.audio = {
    settings: settings,

    /** Must be called from a user gesture (browser autoplay policy). */
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended' && !lifecycleSuspended) ctx.resume().catch(() => {});
      started = true;
    },

    ready() { return !!ctx && settings.enabled; },

    /** Play a sound, attenuated and panned by world position. */
    play(name, x, y, listener, opts) {
      if (!settings.enabled || !started || lifecycleSuspended) return;
      if (!ensure()) return;
      const fn = SFX[name];
      if (!fn) return;
      opts = opts || {};
      let vol = opts.volume === undefined ? 1 : opts.volume;
      let pan = 0;
      if (x !== undefined && listener) {
        const d = U.dist(x, y, listener.x, listener.y);
        const maxD = opts.maxDistance || 1500;
        vol *= U.clamp(1 - d / maxD, 0, 1);
        vol *= vol;                       // perceptual falloff
        pan = U.clamp((x - listener.x) / 700, -1, 1);
      }
      if (vol < 0.008) return;
      try { fn(vol, pan, opts.kind || opts.size); } catch (e) { /* audio glitch, never fatal */ }
    },

    ui(name) {
      if (!settings.enabled || lifecycleSuspended) return;
      if (!ensure()) return;
      const aliases = { move: 'uiMove', select: 'uiSelect', back: 'uiBack' };
      const fn = SFX[aliases[name] || name];
      if (!fn) return;
      try { fn(); } catch (e) { /* ignore */ }
    },

    startCombat(theme) {
      if (!settings.enabled || !ensure()) return;
      startAmbience(theme);
      musicOn = true;
      musicTimer = 3;
    },
    stopCombat() {
      stopAmbience();
      musicOn = false;
    },

    /** Silence immediately when the page is hidden or the window loses focus. */
    suspend() {
      lifecycleSuspended = true;
      if (!ctx) return;
      try {
        master.gain.cancelScheduledValues(now());
        master.gain.setValueAtTime(0, now());
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } catch (_) {}
    },

    /** Resume only after the app deliberately returns to an audible state. */
    resume() {
      lifecycleSuspended = false;
      if (!ctx || !settings.enabled) return;
      try {
        master.gain.setValueAtTime(settings.master, now());
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      } catch (_) {}
    },

    update(dt) { musicTick(dt); },

    setVolume(kind, v) {
      settings[kind] = U.clamp(v, 0, 1);
      if (!ctx) return;
      if (kind === 'master') master.gain.value = lifecycleSuspended ? 0 : settings.master;
      if (kind === 'sfx') sfxBus.gain.value = settings.sfx;
      if (kind === 'music') musicBus.gain.value = settings.music;
    },

    setEnabled(on) {
      settings.enabled = on;
      if (!ctx) return;
      master.gain.value = on && !lifecycleSuspended ? settings.master : 0;
      if (!on) stopAmbience();
    }
  };

})(window);
