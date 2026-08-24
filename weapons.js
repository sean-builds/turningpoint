/* =========================================================================
   TURNING POINT — weapons
   15 player firearms (3 per nation) plus one support MG per nation.
   Tuned for readable arcade feel: bolt rifles hit hard and slow, SMGs spray
   fast but bleed damage at range, pistols are the reliable fallback.
   `art` drives the procedural weapon sprite baker in game/sprites.js.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  const WOOD_LIGHT = '#8a5f3a';
  const WOOD_DARK  = '#5e3f26';
  const WOOD_RED   = '#7a4a2c';
  const STEEL      = '#4a4e52';
  const STEEL_DARK = '#2e3234';
  const BLUED      = '#33383c';

  /* Shared defaults — every weapon overrides what matters. */
  function W(def) {
    return Object.assign({
      class: 'rifle',
      mode: 'semi',
      damage: 50,
      rpm: 250,
      mag: 8,
      reserve: 64,
      reload: 2.6,
      spreadBase: 1.1,      // degrees at rest
      spreadMove: 2.2,      // extra degrees while moving at full speed
      spreadShot: 0.9,      // extra degrees added per shot (decays)
      spreadMax: 9,
      recoil: 2.2,          // camera/aim kick
      range: 900,
      falloffStart: 420,    // full damage up to here
      falloffMin: 0.55,     // damage multiplier at max range
      bulletSpeed: 1750,
      tracer: 0.18,
      shellEject: true,
      sound: 'rifle'
    }, def);
  }

  TP.WEAPONS = {

    /* ---------------- UNITED STATES ---------------- */
    m1garand: W({
      id: 'm1garand', name: 'M1 GARAND', country: 'usa', class: 'rifle', mode: 'semi',
      blurb: 'Semi-automatic service rifle. Eight rounds, then the clip pings clear.',
      damage: 58, rpm: 260, mag: 8, reserve: 72, reload: 2.5,
      spreadBase: 1.0, spreadShot: 1.2, recoil: 2.4, range: 950, falloffStart: 480,
      sound: 'rifle',
      art: { len: 46, stock: 'wood', wood: WOOD_LIGHT, metal: STEEL, barrel: 20, mag: 'internal', sight: true }
    }),
    thompson: W({
      id: 'thompson', name: 'THOMPSON M1A1', country: 'usa', class: 'smg', mode: 'auto',
      blurb: 'Heavy, controllable submachine gun. Brutal up close.',
      damage: 27, rpm: 700, mag: 30, reserve: 210, reload: 2.8,
      spreadBase: 3.0, spreadMove: 2.6, spreadShot: 0.5, spreadMax: 10,
      recoil: 1.4, range: 560, falloffStart: 210, falloffMin: 0.42, bulletSpeed: 1450,
      sound: 'smg',
      art: { len: 36, stock: 'wood', wood: WOOD_DARK, metal: BLUED, barrel: 12, mag: 'box', magLen: 9, grip: true }
    }),
    m1911: W({
      id: 'm1911', name: 'M1911', country: 'usa', class: 'pistol', mode: 'semi',
      blurb: 'Heavy .45 sidearm. Slow to empty, always there.',
      damage: 34, rpm: 380, mag: 7, reserve: 49, reload: 1.9,
      spreadBase: 2.4, spreadMove: 2.4, spreadShot: 1.4, spreadMax: 11,
      recoil: 1.7, range: 420, falloffStart: 160, falloffMin: 0.4, bulletSpeed: 1250,
      sound: 'pistol',
      art: { len: 18, stock: 'none', wood: WOOD_DARK, metal: BLUED, barrel: 7, mag: 'grip' }
    }),

    /* ---------------- UNITED KINGDOM ---------------- */
    lee_enfield: W({
      id: 'lee_enfield', name: 'LEE-ENFIELD No.4', country: 'uk', class: 'rifle', mode: 'bolt',
      blurb: 'Fast-worked bolt action with a ten-round magazine.',
      damage: 92, rpm: 190, mag: 10, reserve: 60, reload: 3.1, cycle: 0.62,
      spreadBase: 0.7, spreadMove: 2.4, spreadShot: 0.6, recoil: 2.6,
      range: 1000, falloffStart: 620, falloffMin: 0.7,
      sound: 'rifle',
      art: { len: 48, stock: 'wood', wood: WOOD_RED, metal: STEEL_DARK, barrel: 18, mag: 'box', magLen: 5, sight: true, bolt: true }
    }),
    sten: W({
      id: 'sten', name: 'STEN Mk II', country: 'uk', class: 'smg', mode: 'auto',
      blurb: 'Crude, cheap and everywhere. Side-mounted magazine.',
      damage: 24, rpm: 560, mag: 32, reserve: 224, reload: 2.5,
      spreadBase: 3.4, spreadMove: 2.8, spreadShot: 0.5, spreadMax: 11,
      recoil: 1.2, range: 520, falloffStart: 190, falloffMin: 0.4, bulletSpeed: 1400,
      sound: 'smg',
      art: { len: 34, stock: 'wire', wood: WOOD_DARK, metal: '#54585c', barrel: 12, mag: 'side', magLen: 10 }
    }),
    webley: W({
      id: 'webley', name: 'WEBLEY Mk IV', country: 'uk', class: 'pistol', mode: 'semi',
      blurb: 'Top-break revolver. Six shots, no jams.',
      damage: 36, rpm: 300, mag: 6, reserve: 42, reload: 2.5,
      spreadBase: 2.2, spreadMove: 2.4, spreadShot: 1.5, spreadMax: 11,
      recoil: 1.9, range: 400, falloffStart: 150, falloffMin: 0.4, bulletSpeed: 1200,
      shellEject: false, sound: 'pistol',
      art: { len: 17, stock: 'none', wood: '#3a2a20', metal: '#3c4044', barrel: 8, mag: 'cylinder' }
    }),

    /* ---------------- SOVIET UNION ---------------- */
    mosin: W({
      id: 'mosin', name: 'MOSIN-NAGANT M91/30', country: 'ussr', class: 'rifle', mode: 'bolt',
      blurb: 'Long, powerful and unforgiving. Five rounds a clip.',
      damage: 100, rpm: 150, mag: 5, reserve: 50, reload: 3.4, cycle: 0.78,
      spreadBase: 0.6, spreadMove: 2.6, spreadShot: 0.6, recoil: 3.0,
      range: 1050, falloffStart: 680, falloffMin: 0.75,
      sound: 'rifle',
      art: { len: 52, stock: 'wood', wood: '#7d5a35', metal: STEEL_DARK, barrel: 24, mag: 'internal', sight: true, bolt: true }
    }),
    ppsh41: W({
      id: 'ppsh41', name: 'PPSh-41', country: 'ussr', class: 'smg', mode: 'auto',
      blurb: 'Drum-fed and ferociously fast. Empties in seconds.',
      damage: 22, rpm: 900, mag: 35, reserve: 245, reload: 3.0,
      spreadBase: 3.8, spreadMove: 3.0, spreadShot: 0.45, spreadMax: 12,
      recoil: 1.1, range: 500, falloffStart: 180, falloffMin: 0.38, bulletSpeed: 1500,
      sound: 'smg',
      art: { len: 35, stock: 'wood', wood: '#8a6238', metal: '#50545a', barrel: 13, mag: 'drum' }
    }),
    tt33: W({
      id: 'tt33', name: 'TT-33 TOKAREV', country: 'ussr', class: 'pistol', mode: 'semi',
      blurb: 'Fast, flat-shooting service pistol.',
      damage: 30, rpm: 420, mag: 8, reserve: 56, reload: 1.8,
      spreadBase: 2.5, spreadMove: 2.4, spreadShot: 1.3, spreadMax: 11,
      recoil: 1.5, range: 430, falloffStart: 170, falloffMin: 0.42, bulletSpeed: 1300,
      sound: 'pistol',
      art: { len: 17, stock: 'none', wood: '#4a3324', metal: '#3a3e42', barrel: 7, mag: 'grip' }
    }),

    /* ---------------- GERMANY ---------------- */
    kar98k: W({
      id: 'kar98k', name: 'KARABINER 98k', country: 'ger', class: 'rifle', mode: 'bolt',
      blurb: 'Short, accurate bolt-action carbine. The standard German rifle.',
      damage: 96, rpm: 165, mag: 5, reserve: 55, reload: 3.2, cycle: 0.72,
      spreadBase: 0.6, spreadMove: 2.5, spreadShot: 0.6, recoil: 2.8,
      range: 1000, falloffStart: 650, falloffMin: 0.72,
      sound: 'rifle',
      art: { len: 47, stock: 'wood', wood: '#6f4b2c', metal: STEEL_DARK, barrel: 19, mag: 'internal', sight: true, bolt: true }
    }),
    mp40: W({
      id: 'mp40', name: 'MP 40', country: 'ger', class: 'smg', mode: 'auto',
      blurb: 'Steady rate of fire and a folding stock. Very controllable.',
      damage: 26, rpm: 550, mag: 32, reserve: 224, reload: 2.6,
      spreadBase: 2.8, spreadMove: 2.5, spreadShot: 0.45, spreadMax: 9.5,
      recoil: 1.15, range: 560, falloffStart: 215, falloffMin: 0.44, bulletSpeed: 1450,
      sound: 'smg',
      art: { len: 34, stock: 'folding', wood: '#2f2b28', metal: '#464b50', barrel: 12, mag: 'box', magLen: 11, grip: true }
    }),
    luger: W({
      id: 'luger', name: 'P08 LUGER', country: 'ger', class: 'pistol', mode: 'semi',
      blurb: 'Toggle-action sidearm. Precise in a steady hand.',
      damage: 30, rpm: 390, mag: 8, reserve: 56, reload: 2.0,
      spreadBase: 2.0, spreadMove: 2.3, spreadShot: 1.2, spreadMax: 10,
      recoil: 1.5, range: 420, falloffStart: 165, falloffMin: 0.42, bulletSpeed: 1280,
      sound: 'pistol',
      art: { len: 18, stock: 'none', wood: '#5a4030', metal: '#383c40', barrel: 8, mag: 'grip', toggle: true }
    }),

    /* ---------------- JAPAN ---------------- */
    arisaka: W({
      id: 'arisaka', name: 'TYPE 99 ARISAKA', country: 'jpn', class: 'rifle', mode: 'bolt',
      blurb: 'Sturdy bolt-action rifle with a folding monopod sight.',
      damage: 94, rpm: 165, mag: 5, reserve: 55, reload: 3.3, cycle: 0.74,
      spreadBase: 0.65, spreadMove: 2.5, spreadShot: 0.6, recoil: 2.8,
      range: 980, falloffStart: 640, falloffMin: 0.72,
      sound: 'rifle',
      art: { len: 49, stock: 'wood', wood: '#795232', metal: '#33383c', barrel: 21, mag: 'internal', sight: true, bolt: true }
    }),
    type100: W({
      id: 'type100', name: 'TYPE 100', country: 'jpn', class: 'smg', mode: 'auto',
      blurb: 'Rare, light submachine gun with a curved side magazine.',
      damage: 23, rpm: 620, mag: 30, reserve: 210, reload: 2.8,
      spreadBase: 3.2, spreadMove: 2.7, spreadShot: 0.5, spreadMax: 10.5,
      recoil: 1.2, range: 510, falloffStart: 195, falloffMin: 0.4, bulletSpeed: 1400,
      sound: 'smg',
      art: { len: 35, stock: 'wood', wood: '#7a5432', metal: '#4a4e54', barrel: 13, mag: 'side', magLen: 9 }
    }),
    nambu: W({
      id: 'nambu', name: 'TYPE 14 NAMBU', country: 'jpn', class: 'pistol', mode: 'semi',
      blurb: 'Light sidearm with a distinctive slim barrel.',
      damage: 28, rpm: 360, mag: 8, reserve: 56, reload: 2.1,
      spreadBase: 2.4, spreadMove: 2.4, spreadShot: 1.3, spreadMax: 11,
      recoil: 1.4, range: 400, falloffStart: 155, falloffMin: 0.4, bulletSpeed: 1220,
      sound: 'pistol',
      art: { len: 18, stock: 'none', wood: '#5c4028', metal: '#3a3e42', barrel: 9, mag: 'grip' }
    }),

    /* ---------------- SUPPORT MGs (carried by MG troopers) ---------------- */
    bar: W({
      id: 'bar', name: 'M1918 BAR', country: 'usa', class: 'mg', mode: 'auto',
      damage: 34, rpm: 550, mag: 20, reserve: 200, reload: 3.2,
      spreadBase: 2.6, spreadMove: 4.0, spreadShot: 0.55, spreadMax: 10,
      recoil: 1.8, range: 800, falloffStart: 380, falloffMin: 0.6,
      sound: 'mg',
      art: { len: 46, stock: 'wood', wood: WOOD_DARK, metal: STEEL_DARK, barrel: 20, mag: 'box', magLen: 8, bipod: true }
    }),
    bren: W({
      id: 'bren', name: 'BREN Mk I', country: 'uk', class: 'mg', mode: 'auto',
      damage: 33, rpm: 500, mag: 30, reserve: 240, reload: 3.4,
      spreadBase: 2.4, spreadMove: 4.0, spreadShot: 0.5, spreadMax: 10,
      recoil: 1.7, range: 820, falloffStart: 400, falloffMin: 0.62,
      sound: 'mg',
      art: { len: 47, stock: 'wood', wood: WOOD_RED, metal: STEEL_DARK, barrel: 20, mag: 'top', magLen: 10, bipod: true }
    }),
    dp28: W({
      id: 'dp28', name: 'DP-28', country: 'ussr', class: 'mg', mode: 'auto',
      damage: 32, rpm: 550, mag: 47, reserve: 235, reload: 4.0,
      spreadBase: 2.6, spreadMove: 4.2, spreadShot: 0.5, spreadMax: 11,
      recoil: 1.7, range: 800, falloffStart: 380, falloffMin: 0.6,
      sound: 'mg',
      art: { len: 48, stock: 'wood', wood: '#7d5a35', metal: '#3a3e42', barrel: 22, mag: 'pan', bipod: true }
    }),
    mg42: W({
      id: 'mg42', name: 'MG 42', country: 'ger', class: 'mg', mode: 'auto',
      damage: 30, rpm: 1150, mag: 50, reserve: 300, reload: 4.2,
      spreadBase: 3.0, spreadMove: 5.0, spreadShot: 0.42, spreadMax: 12,
      recoil: 1.5, range: 850, falloffStart: 400, falloffMin: 0.6,
      sound: 'mg42',
      art: { len: 50, stock: 'wood', wood: '#4a3a2c', metal: '#4e5358', barrel: 24, mag: 'belt', bipod: true }
    }),
    type99: W({
      id: 'type99', name: 'TYPE 99 LMG', country: 'jpn', class: 'mg', mode: 'auto',
      damage: 31, rpm: 520, mag: 30, reserve: 240, reload: 3.6,
      spreadBase: 2.6, spreadMove: 4.0, spreadShot: 0.5, spreadMax: 10.5,
      recoil: 1.7, range: 800, falloffStart: 380, falloffMin: 0.6,
      sound: 'mg',
      art: { len: 47, stock: 'wood', wood: '#795232', metal: '#3a3e42', barrel: 21, mag: 'top', magLen: 8, bipod: true }
    })
  };

  /* Convenience lookups ---------------------------------------------------- */
  TP.getWeapon = function (id) { return TP.WEAPONS[id]; };

  /** Seconds between shots for a weapon. */
  TP.weaponInterval = function (w) {
    const base = 60 / w.rpm;
    return w.mode === 'bolt' ? Math.max(base, w.cycle || 0.7) : base;
  };

  /** Damage after range falloff. */
  TP.weaponDamageAt = function (w, distance) {
    if (distance <= w.falloffStart) return w.damage;
    const t = TP.util.clamp(
      (distance - w.falloffStart) / Math.max(1, w.range - w.falloffStart), 0, 1);
    return w.damage * TP.util.lerp(1, w.falloffMin, t);
  };

  /* Ordered list used by the armoury / how-to screens. */
  TP.PLAYER_WEAPON_IDS = [
    'm1garand', 'thompson', 'm1911',
    'lee_enfield', 'sten', 'webley',
    'mosin', 'ppsh41', 'tt33',
    'kar98k', 'mp40', 'luger',
    'arisaka', 'type100', 'nambu'
  ];

})(window);
