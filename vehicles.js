/* =========================================================================
   TURNING POINT — tanks and aircraft
   Arcade entities, deliberately not simulations. Tanks drive, traverse a
   turret and shoot; aircraft fly scripted paths across the battlefield.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  /* ---------------------------------------------------------------- TANKS */
  TP.TANKS = {
    sherman: {
      id: 'sherman', name: 'M4 SHERMAN', country: 'usa',
      hp: 900, armour: 0.30, speed: 74, turnSpeed: 1.15, turretSpeed: 1.5,
      reload: 3.6, shellDamage: 260, shellSplash: 108, shellSpeed: 900,
      sightRange: 760, mgRange: 460,
      len: 96, wid: 54, turretLen: 46, turretWid: 34, barrelLen: 44,
      hull: '#5c6046', hullDark: '#3d4130', track: '#3a382f', trim: '#6f7454',
      blurb: 'Reliable, mass-produced and mechanically simple. Outgunned by heavy German armour but always in supply.'
    },
    churchill: {
      id: 'churchill', name: 'CHURCHILL Mk IV', country: 'uk',
      hp: 1250, armour: 0.44, speed: 54, turnSpeed: 0.95, turretSpeed: 1.25,
      reload: 4.0, shellDamage: 250, shellSplash: 106, shellSpeed: 860,
      sightRange: 720, mgRange: 440,
      len: 104, wid: 56, turretLen: 42, turretWid: 34, barrelLen: 38,
      hull: '#6b6b4b', hullDark: '#474833', track: '#39372e', trim: '#7e7e5a',
      blurb: 'Slow infantry tank with very heavy armour and an exceptional ability to climb rough ground.'
    },
    t34: {
      id: 't34', name: 'T-34/85', country: 'ussr',
      hp: 1000, armour: 0.36, speed: 92, turnSpeed: 1.30, turretSpeed: 1.35,
      reload: 3.7, shellDamage: 290, shellSplash: 114, shellSpeed: 930,
      sightRange: 780, mgRange: 460,
      len: 98, wid: 56, turretLen: 46, turretWid: 36, barrelLen: 50,
      hull: '#4e5739', hullDark: '#333a26', track: '#37352c', trim: '#5f6a45',
      blurb: 'Sloped armour, a wide track and a hard-hitting gun. Fast, rugged and built in enormous numbers.'
    },
    panzer4: {
      id: 'panzer4', name: 'PANZER IV Ausf. H', country: 'ger',
      hp: 880, armour: 0.34, speed: 80, turnSpeed: 1.20, turretSpeed: 1.45,
      reload: 3.4, shellDamage: 275, shellSplash: 110, shellSpeed: 940,
      sightRange: 800, mgRange: 470,
      len: 94, wid: 52, turretLen: 44, turretWid: 34, barrelLen: 52,
      hull: '#5c6355', hullDark: '#3d423a', track: '#36332c', trim: '#6d7466',
      blurb: 'The German workhorse. Up-gunned and up-armoured repeatedly, it served on every front from 1939 to 1945.'
    },
    tiger1: {
      id: 'tiger1', name: 'TIGER I', country: 'ger',
      hp: 1600, armour: 0.52, speed: 62, turnSpeed: 0.85, turretSpeed: 0.85,
      reload: 4.4, shellDamage: 380, shellSplash: 130, shellSpeed: 980,
      sightRange: 900, mgRange: 500,
      len: 112, wid: 66, turretLen: 54, turretWid: 42, barrelLen: 62,
      hull: '#6a6a56', hullDark: '#46463a', track: '#38352d', trim: '#7c7c66',
      blurb: 'Heavy, thickly armoured and expensive. Formidable in defence but mechanically demanding and never numerous.'
    },
    chiha: {
      id: 'chiha', name: 'TYPE 97 CHI-HA', country: 'jpn',
      hp: 560, armour: 0.16, speed: 86, turnSpeed: 1.35, turretSpeed: 1.5,
      reload: 3.2, shellDamage: 165, shellSplash: 90, shellSpeed: 820,
      sightRange: 700, mgRange: 430,
      len: 82, wid: 46, turretLen: 36, turretWid: 30, barrelLen: 30,
      hull: '#6a6440', hullDark: '#45412a', track: '#3a352a', trim: '#7d7650',
      blurb: 'Light medium tank designed for infantry support. Thinly armoured against the Allied armour it later met.'
    }
  };

  /* ------------------------------------------------------------- AIRCRAFT */
  TP.AIRCRAFT = {
    p51: {
      id: 'p51', name: 'P-51 MUSTANG', country: 'usa', role: 'fighter',
      speed: 620, wingspan: 84, length: 68,
      body: '#9aa3ab', bodyDark: '#6c757d', trim: '#2f4a72', glass: '#2c3d4f',
      strafeDamage: 34, passes: 2,
      blurb: 'Long-range escort fighter. Its range let Allied bombers be protected all the way to their targets.'
    },
    b17: {
      id: 'b17', name: 'B-17 FLYING FORTRESS', country: 'usa', role: 'bomber',
      speed: 300, wingspan: 150, length: 116,
      body: '#8d959c', bodyDark: '#606870', trim: '#3b4a5a', glass: '#2c3d4f',
      engines: 4, bombs: 8, bombDamage: 240, passes: 1,
      blurb: 'Four-engined heavy bomber flown in tight defensive formations on daylight raids over Europe.'
    },
    spitfire: {
      id: 'spitfire', name: 'SUPERMARINE SPITFIRE', country: 'uk', role: 'fighter',
      speed: 600, wingspan: 80, length: 62, ellipticalWing: true,
      body: '#6f7a63', bodyDark: '#4a5342', trim: '#8d6b3a', glass: '#2c3d4f',
      strafeDamage: 32, passes: 2,
      blurb: 'Elliptical-winged interceptor. With the Hurricane it carried the defence of Britain in 1940.'
    },
    il2: {
      id: 'il2', name: 'IL-2 SHTURMOVIK', country: 'ussr', role: 'attacker',
      speed: 470, wingspan: 96, length: 76,
      body: '#5c6647', bodyDark: '#3d452f', trim: '#8d3b32', glass: '#2c3d4f',
      strafeDamage: 42, rockets: 6, bombDamage: 200, passes: 2,
      blurb: 'Heavily armoured ground-attack aircraft, built in greater numbers than any other combat plane of the war.'
    },
    ju87: {
      id: 'ju87', name: 'JU 87 STUKA', country: 'ger', role: 'dive',
      speed: 400, wingspan: 90, length: 72, gullWing: true, fixedGear: true,
      body: '#5f6a5c', bodyDark: '#3f4740', trim: '#3d4a5c', glass: '#2c3d4f',
      bombDamage: 300, passes: 1,
      blurb: 'Dive bomber with fixed undercarriage, accurate against point targets but slow and vulnerable to fighters.'
    },
    zero: {
      id: 'zero', name: 'A6M ZERO', country: 'jpn', role: 'fighter',
      speed: 580, wingspan: 82, length: 64,
      body: '#9c9673', bodyDark: '#6e6950', trim: '#a83b32', glass: '#2c3d4f',
      strafeDamage: 30, passes: 2,
      blurb: 'Exceptionally light and manoeuvrable carrier fighter, achieved by leaving out armour and self-sealing tanks.'
    }
  };

  TP.getTank     = function (id) { return TP.TANKS[id]; };
  TP.getAircraft = function (id) { return TP.AIRCRAFT[id]; };

  TP.TANK_ORDER     = ['sherman', 'churchill', 't34', 'panzer4', 'tiger1', 'chiha'];
  TP.AIRCRAFT_ORDER = ['p51', 'b17', 'spitfire', 'il2', 'ju87', 'zero'];

})(window);
