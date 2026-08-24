/* =========================================================================
   TURNING POINT — campaigns
   Fifteen missions, three per nation. Environments are shared and re-dressed
   with different weather, time of day, objectives, forces and events rather
   than being fifteen bespoke maps.

   Every mission is built on a real operation. Gameplay is compressed and
   simplified — a single soldier stands in for a whole formation — and the
   post-mission history screen says so plainly.
   ========================================================================= */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  const W = 2600, H = 2000;

  /* Convenience: a squad of infantry defending a point. */
  function squad(x, y, count, types, extra) {
    return Object.assign({ x: x, y: y, count: count, types: types || ['rifleman'], spread: 90 }, extra || {});
  }

  TP.MISSIONS = [

    /* ================================================================== */
    /*  UNITED STATES                                                     */
    /* ================================================================== */
    {
      id: 'usa1', country: 'usa', index: 0,
      name: 'BLOODY OMAHA',
      location: 'Omaha Beach, Normandy, France',
      date: '6 JUNE 1944',
      operation: 'Operation Overlord',
      theme: 'normandy', beach: true, seed: 101,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 0.85,
      brief: 'The landing craft ramps are down. The beach is swept by machine-gun fire from ' +
             'the bluffs. Get off the sand, silence the strongpoints and open the draw.',
      spawn: { x: 210, y: 1000, angle: 0 },
      airSupport: { charges: 1, kind: 'bomb', plane: 'b17', delay: 4.2 },
      flyovers: [{ plane: 'p51', team: 'player', altitude: 1.5 }],
      objectives: [
        { stage: 0, type: 'reach', id: 'seawall', x: 880, y: 1000, radius: 120,
          label: 'Cross the beach and reach the seawall', score: 700,
          onComplete: { notify: 'Off the sand. Move on the strongpoints.' } },
        { stage: 1, type: 'intel', id: 'coastalintel', count: 1,
          label: 'Recover the coastal defence documents', score: 450,
          onActivate: { notify: 'Search the seawall for German defence plans.' } },
        { stage: 2, type: 'destroy', id: 'nest1', x: 1420, y: 640, structure: 'nest',
          label: 'Destroy the western machine-gun nest', plantTime: 2.4, chargeTimer: 9, score: 700 },
        { stage: 2, type: 'destroy', id: 'nest2', x: 1460, y: 1420, structure: 'nest',
          label: 'Destroy the eastern machine-gun nest', plantTime: 2.4, chargeTimer: 9, score: 700 },
        { stage: 3, type: 'capture', id: 'draw', x: 2150, y: 1010, radius: 150, captureTime: 8,
          label: 'Capture the exit draw', score: 900,
          onActivate: { notify: 'Push inland and take the draw.',
                        reinforce: { x: 2380, y: 1010, count: 5, types: ['rifleman', 'smg'] } } }
      ],
      squads: [
        squad(1180, 900, 4, ['rifleman']),
        squad(1180, 1140, 4, ['rifleman', 'smg']),
        squad(1420, 640, 3, ['mg', 'rifleman'], { guard: 'nest1', spread: 60 }),
        squad(1460, 1420, 3, ['mg', 'rifleman'], { guard: 'nest2', spread: 60 }),
        squad(1800, 780, 4, ['rifleman', 'grenadier']),
        squad(1820, 1260, 4, ['rifleman', 'smg']),
        squad(2150, 1010, 5, ['rifleman', 'officer', 'mg'], { guard: 'draw', spread: 120 })
      ],
      pickups: [
        { kind: 'intel', x: 900, y: 1300, intel: 'overlord' },
        { kind: 'intel', x: 1640, y: 560, intel: 'atlanticwall' },
        { kind: 'intel', x: 2260, y: 1360, intel: 'higgins' },
        { kind: 'ammo', x: 950, y: 860 },
        { kind: 'health', x: 1500, y: 1040 },
        { kind: 'ammo', x: 1900, y: 1010 }
      ],
      props: [
        { type: 'hedgehog', x: 420, y: 700 }, { type: 'hedgehog', x: 470, y: 1000 },
        { type: 'hedgehog', x: 430, y: 1320 }, { type: 'hedgehog', x: 560, y: 860 },
        { type: 'hedgehog', x: 600, y: 1180 },
        { type: 'sandbags', x: 860, y: 900, ang: 0, len: 100 },
        { type: 'sandbags', x: 860, y: 1120, ang: 0, len: 100 },
        { type: 'bunker', x: 1480, y: 1030 }
      ]
    },

    {
      id: 'usa2', country: 'usa', index: 1,
      name: 'BREAKING THE BOCAGE',
      location: 'Near Saint-Lô, Normandy, France',
      date: '25 JULY 1944',
      operation: 'Operation Cobra',
      theme: 'normandy', seed: 102,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 1.25,
      brief: 'Seven weeks of hedgerow fighting have cost more than the landings. The carpet ' +
             'bombing has gone in. Escort the armour through the bocage and break the line open.',
      spawn: { x: 300, y: 1600, angle: -0.6 },
      airSupport: { charges: 2, kind: 'strafe', plane: 'p51', delay: 3.2 },
      flyovers: [{ plane: 'p51', team: 'player' }, { plane: 'b17', team: 'player', altitude: 2.0 }],
      objectives: [
        { stage: 0, type: 'destroy', id: 'atgun', x: 1000, y: 1150, structure: 'artillery',
          label: 'Destroy the anti-tank gun covering the lane', plantTime: 2.6, chargeTimer: 10, score: 800 },
        { stage: 1, type: 'escort', id: 'escort', to: { x: 2180, y: 620, r: 150 },
          label: 'Escort the Sherman to the crossroads', score: 1100,
          onActivate: { notify: 'Armour moving up. Keep the anti-tank teams off it.' } },
        { stage: 2, type: 'capture', id: 'cross', x: 2180, y: 620, radius: 150, captureTime: 8,
          label: 'Capture the crossroads', score: 900,
          onActivate: { reinforce: { x: 2400, y: 480, count: 5, types: ['rifleman', 'smg', 'grenadier'] } } }
      ],
      tanks: [
        { tank: 'sherman', team: 'ally', x: 380, y: 1560, angle: -0.6, escort: true,
          objectiveId: 'escort', label: 'M4 SHERMAN',
          route: [{ x: 900, y: 1350 }, { x: 1250, y: 1050 }, { x: 1700, y: 820 }, { x: 2150, y: 640 }] },
        { tank: 'panzer4', team: 'enemy', x: 2260, y: 900, angle: 3.0,
          route: [{ x: 1900, y: 800 }, { x: 2300, y: 700 }] }
      ],
      squads: [
        squad(900, 1300, 4, ['rifleman']),
        squad(1000, 1150, 4, ['antitank', 'rifleman'], { guard: 'atgun', spread: 70 }),
        squad(1350, 980, 4, ['rifleman', 'mg']),
        squad(1700, 820, 5, ['rifleman', 'antitank', 'smg']),
        squad(2180, 620, 5, ['rifleman', 'officer', 'mg'], { guard: 'cross', spread: 120 }),
        squad(1500, 1500, 3, ['rifleman'], { patrol: [{ x: 1500, y: 1500 }, { x: 1800, y: 1250 }, { x: 1400, y: 1150 }] })
      ],
      pickups: [
        { kind: 'intel', x: 760, y: 1020, intel: 'cobra' },
        { kind: 'intel', x: 1560, y: 1420, intel: 'hedgerow' },
        { kind: 'intel', x: 2320, y: 900, intel: 'rhino' },
        { kind: 'ammo', x: 1100, y: 1250 }, { kind: 'health', x: 1650, y: 900 },
        { kind: 'ammo', x: 2000, y: 700 }
      ]
    },

    {
      id: 'usa3', country: 'usa', index: 2,
      name: 'THE BRIDGE AT REMAGEN',
      location: 'Remagen, Rhineland, Germany',
      date: '7 MARCH 1945',
      operation: 'Crossing the Rhine',
      theme: 'city', seed: 103,
      worldW: W, worldH: H,
      timeOfDay: 'dusk', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 1.0,
      brief: 'The Ludendorff bridge is still standing — the only one left across the Rhine. ' +
             'Demolition charges are already laid. Take the approaches and hold the span.',
      spawn: { x: 320, y: 1500, angle: -0.5 },
      airSupport: { charges: 2, kind: 'strafe', plane: 'p51', delay: 3.2 },
      flyovers: [{ plane: 'p51', team: 'player' }],
      objectives: [
        { stage: 0, type: 'capture', id: 'approach', x: 1050, y: 1080, radius: 140, captureTime: 7,
          label: 'Clear the eastern approach', score: 800 },
        { stage: 1, type: 'destroy', id: 'flak1', x: 1560, y: 620, structure: 'flak',
          label: 'Destroy the flak battery overlooking the bridge', plantTime: 2.6, chargeTimer: 10, score: 800 },
        { stage: 2, type: 'reach', id: 'span', x: 2050, y: 980, radius: 130,
          label: 'Reach the bridge span', score: 600,
          onComplete: { notify: 'On the bridge. Counter-attack expected.' } },
        { stage: 3, type: 'defend', id: 'hold', x: 2050, y: 980, radius: 220, duration: 70,
          label: 'Hold the bridge until the engineers arrive', score: 1400,
          waves: [
            { x: 2450, y: 700, count: 4, types: ['rifleman', 'smg'], gap: 16 },
            { x: 2450, y: 1250, count: 4, types: ['rifleman', 'grenadier'], gap: 18 },
            { x: 2400, y: 980, count: 5, types: ['smg', 'mg', 'rifleman'], gap: 20 }
          ]
        }
      ],
      tanks: [
        { tank: 'panzer4', team: 'enemy', x: 2400, y: 1150, angle: 3.1,
          route: [{ x: 2100, y: 1050 }, { x: 2400, y: 900 }] }
      ],
      squads: [
        squad(1050, 1080, 5, ['rifleman', 'mg'], { guard: 'approach' }),
        squad(1300, 900, 4, ['rifleman', 'smg']),
        squad(1560, 620, 4, ['rifleman', 'antitank'], { guard: 'flak1', spread: 70 }),
        squad(1800, 1200, 4, ['rifleman', 'grenadier']),
        squad(2050, 980, 4, ['rifleman', 'officer'], { guard: 'span' })
      ],
      pickups: [
        { kind: 'intel', x: 880, y: 1300, intel: 'remagen' },
        { kind: 'intel', x: 1700, y: 760, intel: 'volkssturm' },
        { kind: 'intel', x: 2200, y: 1300, intel: 'rhinecrossing' },
        { kind: 'ammo', x: 1200, y: 1000 }, { kind: 'health', x: 1900, y: 1000 },
        { kind: 'ammo', x: 2050, y: 1100 }, { kind: 'health', x: 2150, y: 880 }
      ]
    },

    /* ================================================================== */
    /*  UNITED KINGDOM                                                    */
    /* ================================================================== */
    {
      id: 'uk1', country: 'uk', index: 0,
      name: 'THE HARDEST DAY',
      location: 'RAF Kenley, Surrey, England',
      date: '18 AUGUST 1940',
      operation: 'The Battle of Britain',
      theme: 'normandy', seed: 201,
      worldW: 2200, worldH: 1700,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 0.7,
      groundOnly: false,
      brief: 'Fighter Command is being bombed on the ground. There is no enemy infantry on ' +
             'this soil — the danger is entirely from the air. Keep the airfield working.',
      note: 'No German troops landed in Britain. The threat in this mission is aircraft only.',
      spawn: { x: 300, y: 1300, angle: -0.7 },
      airAttacks: { plane: 'ju87', count: 2, interval: [8, 14], firstDelay: 5, bombChance: 0.55 },
      flyovers: [{ plane: 'spitfire', team: 'player', altitude: 1.3 }],
      objectives: [
        { stage: 0, type: 'reach', id: 'disp', x: 900, y: 900, radius: 120,
          label: 'Reach the dispersal pens', score: 500,
          onComplete: { notify: 'Raid inbound. Get to the gun pit.' } },
        { stage: 1, type: 'reach', id: 'aapit', x: 1500, y: 620, radius: 110,
          label: 'Reach the anti-aircraft position', score: 600 },
        { stage: 2, type: 'defend', id: 'airfield', x: 1500, y: 620, radius: 300, duration: 80,
          label: 'Hold the airfield through the raid', score: 1600, waves: [] },
        { stage: 3, type: 'reach', id: 'ops', x: 1900, y: 1250, radius: 120,
          label: 'Report to the operations hut', score: 500 }
      ],
      squads: [],
      pickups: [
        { kind: 'intel', x: 760, y: 1050, intel: 'chainhome' },
        { kind: 'intel', x: 1300, y: 800, intel: 'dowding' },
        { kind: 'intel', x: 1750, y: 500, intel: 'thefew' },
        { kind: 'health', x: 1200, y: 700 }, { kind: 'health', x: 1600, y: 900 }
      ],
      props: [
        { type: 'sandbags', x: 1500, y: 560, len: 120, ang: 0 },
        { type: 'sandbags', x: 1500, y: 690, len: 120, ang: 0 },
        { type: 'building', x: 1900, y: 1250, w: 150, h: 110 },
        { type: 'building', x: 880, y: 880, w: 120, h: 100 }
      ]
    },

    {
      id: 'uk2', country: 'uk', index: 1,
      name: 'THE DEVIL\'S GARDEN',
      location: 'El Alamein, Egypt',
      date: '23 OCTOBER 1942',
      operation: 'Operation Lightfoot',
      theme: 'africa', seed: 202,
      worldW: W, worldH: H,
      timeOfDay: 'night', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 0.9,
      brief: 'A thousand guns opened at 21:40. The minefields ahead are half a mile deep. ' +
             'Follow the taped lanes, take the forward positions and knock out the anti-tank screen.',
      spawn: { x: 300, y: 1000, angle: 0 },
      airSupport: { charges: 1, kind: 'strafe', plane: 'spitfire', delay: 3.6 },
      flyovers: [{ plane: 'spitfire', team: 'player', altitude: 1.6 }],
      tanks: [
        { tank: 'churchill', team: 'ally', x: 420, y: 1180, angle: -0.1,
          route: [{ x: 850, y: 1150 }, { x: 1200, y: 1080 }, { x: 1580, y: 1040 }] }
      ],
      objectives: [
        { stage: 0, type: 'capture', id: 'fwd', x: 950, y: 1000, radius: 140, captureTime: 7,
          label: 'Capture the forward trench line', score: 800 },
        { stage: 1, type: 'airstrike', id: 'bombardment', x: 1500, y: 1000, radius: 330,
          label: 'Call air support on the anti-tank screen', score: 650,
          onActivate: { notify: 'Press B and mark the anti-tank positions.' } },
        { stage: 2, type: 'destroy', id: 'at1', x: 1500, y: 640, structure: 'artillery',
          label: 'Destroy the northern anti-tank gun', plantTime: 2.6, chargeTimer: 10, score: 750 },
        { stage: 2, type: 'destroy', id: 'at2', x: 1520, y: 1400, structure: 'artillery',
          label: 'Destroy the southern anti-tank gun', plantTime: 2.6, chargeTimer: 10, score: 750 },
        { stage: 3, type: 'killTank', id: 'armour',
          label: 'Destroy the enemy armour', score: 1200,
          onActivate: { notify: 'Enemy armour counter-attacking.',
                        spawnTank: [
                          { tank: 'panzer4', x: 2350, y: 800, angle: 3.1, route: [{ x: 1900, y: 900 }, { x: 1500, y: 1000 }] },
                          { tank: 'panzer4', x: 2350, y: 1250, angle: 3.1, route: [{ x: 1900, y: 1150 }, { x: 1500, y: 1050 }] }
                        ] } }
      ],
      squads: [
        squad(950, 1000, 5, ['rifleman', 'mg'], { guard: 'fwd' }),
        squad(1300, 820, 4, ['rifleman']),
        squad(1500, 640, 4, ['rifleman', 'antitank'], { guard: 'at1', spread: 70 }),
        squad(1520, 1400, 4, ['rifleman', 'antitank'], { guard: 'at2', spread: 70 }),
        squad(1900, 1000, 5, ['rifleman', 'smg', 'officer'])
      ],
      pickups: [
        { kind: 'intel', x: 780, y: 780, intel: 'alamein' },
        { kind: 'intel', x: 1650, y: 1100, intel: 'desertrats' },
        { kind: 'intel', x: 2150, y: 700, intel: 'ultra' },
        { kind: 'ammo', x: 1100, y: 1000 }, { kind: 'health', x: 1500, y: 1020 },
        { kind: 'ammo', x: 1850, y: 1150 }
      ]
    },

    {
      id: 'uk3', country: 'uk', index: 2,
      name: 'A BRIDGE TOO FAR',
      location: 'Arnhem, the Netherlands',
      date: '19 SEPTEMBER 1944',
      operation: 'Operation Market Garden',
      theme: 'city', seed: 203,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'rain',
      enemyFaction: 'ger',
      propDensity: 1.15,
      brief: 'The 2nd Battalion holds the northern ramp of the Arnhem bridge. Relief is ' +
             'not coming on time. Ammunition is short. Hold as long as you can.',
      spawn: { x: 350, y: 1500, angle: -0.6 },
      flyovers: [{ plane: 'spitfire', team: 'player', altitude: 1.5 }],
      objectives: [
        { stage: 0, type: 'reach', id: 'ramp', x: 1250, y: 950, radius: 140,
          label: 'Reach the northern bridge ramp', score: 700 },
        { stage: 1, type: 'defend', id: 'holdramp', x: 1250, y: 950, radius: 260, duration: 90,
          label: 'Hold the ramp against counter-attack', score: 1800, loseIfBreached: false,
          waves: [
            { x: 2100, y: 800, count: 4, types: ['rifleman', 'smg'], gap: 15 },
            { x: 2100, y: 1200, count: 4, types: ['rifleman', 'mg'], gap: 16 },
            { x: 1900, y: 500, count: 4, types: ['smg', 'grenadier'], gap: 18 },
            { x: 2200, y: 1000, count: 5, types: ['rifleman', 'smg', 'officer'], gap: 20 }
          ],
          onActivate: { notify: 'Armour and infantry moving on the ramp.',
                        spawnTank: { tank: 'panzer4', x: 2400, y: 950, angle: 3.14,
                                     route: [{ x: 1800, y: 950 }, { x: 1400, y: 950 }] } }
        },
        { stage: 2, type: 'reach', id: 'withdraw', x: 500, y: 500, radius: 140,
          label: 'Withdraw to the battalion perimeter', score: 800,
          onActivate: { notify: 'Ammunition gone. Fall back to the perimeter.' } }
      ],
      squads: [
        squad(900, 1200, 4, ['rifleman', 'smg']),
        squad(1250, 950, 3, ['rifleman'], { guard: 'ramp' }),
        squad(1600, 780, 4, ['rifleman', 'mg'])
      ],
      pickups: [
        { kind: 'intel', x: 820, y: 1250, intel: 'marketgarden' },
        { kind: 'intel', x: 1450, y: 700, intel: 'frost' },
        { kind: 'intel', x: 700, y: 620, intel: 'arnhemcost' },
        { kind: 'ammo', x: 1150, y: 1000 }, { kind: 'ammo', x: 1350, y: 900 },
        { kind: 'health', x: 1250, y: 1080 }, { kind: 'health', x: 900, y: 800 }
      ]
    },

    /* ================================================================== */
    /*  SOVIET UNION                                                      */
    /* ================================================================== */
    {
      id: 'ussr1', country: 'ussr', index: 0,
      name: 'NOT ONE STEP BACK',
      location: 'Stalingrad, USSR',
      date: '27 SEPTEMBER 1942',
      operation: 'Defence of Stalingrad',
      theme: 'stalingrad', seed: 301,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 1.2,
      brief: 'The fighting is room by room. Every ruin changes hands more than once. ' +
             'Retake the factory floor and hold it.',
      spawn: { x: 350, y: 1400, angle: -0.4 },
      flyovers: [{ plane: 'ju87', team: 'enemy', altitude: 1.4 }],
      objectives: [
        { stage: 0, type: 'capture', id: 'yard', x: 950, y: 1050, radius: 140, captureTime: 7,
          label: 'Retake the rail yard', score: 800 },
        { stage: 1, type: 'destroy', id: 'mgnest', x: 1500, y: 700, structure: 'nest',
          label: 'Destroy the machine-gun position in the workshop', plantTime: 2.4, chargeTimer: 9, score: 800 },
        { stage: 2, type: 'capture', id: 'floor', x: 1950, y: 1150, radius: 160, captureTime: 9,
          label: 'Capture the factory floor', score: 1000,
          onActivate: { reinforce: { x: 2350, y: 1150, count: 5, types: ['rifleman', 'smg'] } } },
        { stage: 3, type: 'defend', id: 'holdfloor', x: 1950, y: 1150, radius: 240, duration: 60,
          label: 'Hold the factory floor', score: 1400,
          waves: [
            { x: 2400, y: 900, count: 4, types: ['smg', 'rifleman'], gap: 15 },
            { x: 2400, y: 1400, count: 4, types: ['rifleman', 'mg'], gap: 18 }
          ] }
      ],
      squads: [
        squad(950, 1050, 4, ['rifleman', 'smg'], { guard: 'yard' }),
        squad(1250, 850, 4, ['rifleman']),
        squad(1500, 700, 4, ['mg', 'rifleman'], { guard: 'mgnest', spread: 70 }),
        squad(1700, 1300, 4, ['smg', 'rifleman']),
        squad(1950, 1150, 5, ['rifleman', 'officer', 'mg'], { guard: 'floor', spread: 130 })
      ],
      pickups: [
        { kind: 'intel', x: 800, y: 1200, intel: 'order227' },
        { kind: 'intel', x: 1400, y: 1400, intel: 'pavlov' },
        { kind: 'intel', x: 2200, y: 800, intel: 'uranus' },
        { kind: 'ammo', x: 1100, y: 1000 }, { kind: 'health', x: 1600, y: 1100 },
        { kind: 'ammo', x: 1950, y: 1250 }
      ]
    },

    {
      id: 'ussr2', country: 'ussr', index: 1,
      name: 'THE STEEL FIELD',
      location: 'Near Prokhorovka, Kursk salient, USSR',
      date: '12 JULY 1943',
      operation: 'Battle of Kursk',
      theme: 'forest', seed: 302, snow: 0,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 0.7,
      brief: 'The German offensive has ground itself down against eight belts of defences. ' +
             'Now the counter-stroke goes in. Clear the anti-tank screen ahead of our armour.',
      spawn: { x: 320, y: 1050, angle: 0 },
      airSupport: { charges: 2, kind: 'strafe', plane: 'il2', delay: 3.4 },
      flyovers: [{ plane: 'il2', team: 'player', altitude: 1.2 }],
      objectives: [
        { stage: 0, type: 'destroy', id: 'battery', x: 1050, y: 750, structure: 'artillery',
          label: 'Destroy the forward gun battery', plantTime: 2.6, chargeTimer: 10, score: 800 },
        { stage: 1, type: 'killTank', id: 'armour',
          label: 'Destroy the German armour', score: 1600,
          onActivate: { notify: 'Enemy armour on the ridge.',
                        spawnTank: [
                          { tank: 'tiger1', x: 2300, y: 900, angle: 3.1, label: 'TIGER I',
                            route: [{ x: 1800, y: 950 }, { x: 1400, y: 1000 }] },
                          { tank: 'panzer4', x: 2300, y: 1300, angle: 3.1,
                            route: [{ x: 1800, y: 1200 }, { x: 1400, y: 1100 }] }
                        ] } },
        { stage: 2, type: 'capture', id: 'ridge', x: 2200, y: 1050, radius: 160, captureTime: 8,
          label: 'Take the ridge', score: 1000 }
      ],
      tanks: [
        { tank: 't34', team: 'ally', x: 420, y: 1150, angle: 0,
          route: [{ x: 1000, y: 1100 }, { x: 1500, y: 1050 }, { x: 2000, y: 1050 }], label: 'T-34/85' }
      ],
      squads: [
        squad(950, 950, 4, ['rifleman']),
        squad(1050, 750, 4, ['antitank', 'rifleman'], { guard: 'battery', spread: 70 }),
        squad(1450, 1200, 4, ['rifleman', 'mg']),
        squad(1800, 850, 4, ['rifleman', 'antitank']),
        squad(2200, 1050, 5, ['rifleman', 'officer', 'smg'], { guard: 'ridge', spread: 120 })
      ],
      pickups: [
        { kind: 'intel', x: 760, y: 1300, intel: 'kursk' },
        { kind: 'intel', x: 1500, y: 700, intel: 't34intel' },
        { kind: 'intel', x: 2100, y: 1400, intel: 'citadel' },
        { kind: 'ammo', x: 1200, y: 1050 }, { kind: 'health', x: 1700, y: 1100 },
        { kind: 'ammo', x: 2000, y: 950 }
      ]
    },

    {
      id: 'ussr3', country: 'ussr', index: 2,
      name: 'THE LAST STREET',
      location: 'Central Berlin, Germany',
      date: '30 APRIL 1945',
      operation: 'Battle of Berlin',
      theme: 'city', seed: 303,
      worldW: W, worldH: H,
      timeOfDay: 'dusk', weather: 'clear',
      enemyFaction: 'ger',
      propDensity: 1.25,
      brief: 'The city is being taken block by block. Assault groups clear each building ' +
             'with grenades and satchel charges. Push through to the government quarter.',
      spawn: { x: 330, y: 1550, angle: -0.6 },
      airSupport: { charges: 1, kind: 'bomb', plane: 'il2', delay: 3.6 },
      objectives: [
        { stage: 0, type: 'capture', id: 'block1', x: 950, y: 1150, radius: 140, captureTime: 7,
          label: 'Clear the first city block', score: 800 },
        { stage: 1, type: 'destroy', id: 'flak', x: 1500, y: 750, structure: 'flak',
          label: 'Destroy the flak gun firing over open sights', plantTime: 2.6, chargeTimer: 10, score: 850 },
        { stage: 2, type: 'capture', id: 'block2', x: 1900, y: 1200, radius: 150, captureTime: 8,
          label: 'Clear the approach to the government quarter', score: 1000,
          onActivate: { reinforce: { x: 2300, y: 1200, count: 5, types: ['rifleman', 'smg'] } } },
        { stage: 3, type: 'reach', id: 'objective', x: 2300, y: 700, radius: 130,
          label: 'Reach the government quarter', score: 1200 }
      ],
      tanks: [
        { tank: 't34', team: 'ally', x: 420, y: 1500, angle: -0.5,
          route: [{ x: 950, y: 1250 }, { x: 1500, y: 1100 }, { x: 1900, y: 1150 }] },
        { tank: 'panzer4', team: 'enemy', x: 2350, y: 1000, angle: 3.1,
          route: [{ x: 2000, y: 1050 }, { x: 2350, y: 900 }] }
      ],
      squads: [
        squad(950, 1150, 4, ['rifleman', 'smg'], { guard: 'block1' }),
        squad(1250, 950, 4, ['rifleman', 'grenadier']),
        squad(1500, 750, 4, ['rifleman', 'antitank'], { guard: 'flak', spread: 70 }),
        squad(1900, 1200, 5, ['rifleman', 'mg'], { guard: 'block2', spread: 120 }),
        squad(2300, 700, 4, ['rifleman', 'officer'])
      ],
      pickups: [
        { kind: 'intel', x: 800, y: 1300, intel: 'berlinop' },
        { kind: 'intel', x: 1400, y: 1350, intel: 'seelow' },
        { kind: 'intel', x: 2150, y: 850, intel: 'reichstag' },
        { kind: 'ammo', x: 1100, y: 1100 }, { kind: 'health', x: 1600, y: 1000 },
        { kind: 'ammo', x: 2000, y: 1000 }
      ]
    },

    /* ================================================================== */
    /*  GERMANY                                                           */
    /* ================================================================== */
    {
      id: 'ger1', country: 'ger', index: 0,
      name: 'THE BZURA',
      location: 'Bzura river, central Poland',
      date: '13 SEPTEMBER 1939',
      operation: 'Invasion of Poland',
      theme: 'normandy', seed: 401,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'ussr',
      enemyFactions: ['ussr'],
      propDensity: 1.0,
      brief: 'Polish forces have counter-attacked across the Bzura and caught the flank of ' +
             'the advance. Hold the village and restore the line.',
      note: 'Polish uniforms are represented using the game\'s Eastern European soldier art.',
      spawn: { x: 330, y: 1000, angle: 0 },
      flyovers: [{ plane: 'ju87', team: 'player', altitude: 1.3 }],
      objectives: [
        { stage: 0, type: 'capture', id: 'village', x: 1000, y: 1000, radius: 150, captureTime: 7,
          label: 'Secure the village crossroads', score: 800 },
        { stage: 1, type: 'destroy', id: 'guns', x: 1550, y: 700, structure: 'artillery',
          label: 'Destroy the field battery across the river', plantTime: 2.6, chargeTimer: 10, score: 800 },
        { stage: 2, type: 'defend', id: 'hold', x: 1000, y: 1000, radius: 250, duration: 65,
          label: 'Hold the village against the counter-attack', score: 1400,
          waves: [
            { x: 1900, y: 800, count: 4, types: ['rifleman'], gap: 15 },
            { x: 1900, y: 1250, count: 4, types: ['rifleman', 'smg'], gap: 18 },
            { x: 2100, y: 1000, count: 5, types: ['rifleman', 'mg'], gap: 20 }
          ] }
      ],
      squads: [
        squad(1000, 1000, 5, ['rifleman'], { guard: 'village' }),
        squad(1300, 830, 4, ['rifleman']),
        squad(1550, 700, 4, ['rifleman', 'antitank'], { guard: 'guns', spread: 70 }),
        squad(1500, 1300, 4, ['rifleman', 'smg'])
      ],
      pickups: [
        { kind: 'intel', x: 780, y: 1200, intel: 'poland39' },
        { kind: 'intel', x: 1400, y: 1150, intel: 'bzura' },
        { kind: 'intel', x: 1750, y: 850, intel: 'blitzkrieg' },
        { kind: 'ammo', x: 1150, y: 1000 }, { kind: 'health', x: 1500, y: 950 }
      ]
    },

    {
      id: 'ger2', country: 'ger', index: 1,
      name: 'THE MEAT GRINDER',
      location: 'Rzhev salient, USSR',
      date: '2 DECEMBER 1942',
      operation: 'Operation Mars',
      theme: 'forest', seed: 402, snow: 0.85,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'snowfall',
      enemyFaction: 'ussr',
      propDensity: 1.15,
      brief: 'Winter in the Rzhev salient. The Soviet offensive has begun and the forward ' +
             'positions are being overrun. There is nowhere to go but the trench line.',
      spawn: { x: 1300, y: 1500, angle: -1.4 },
      objectives: [
        { stage: 0, type: 'reach', id: 'line', x: 1300, y: 1050, radius: 130,
          label: 'Reach the forward trench line', score: 600 },
        { stage: 1, type: 'defend', id: 'trench', x: 1300, y: 1050, radius: 280, duration: 95,
          label: 'Hold the trench line', score: 2000, loseIfBreached: false,
          waves: [
            { x: 900, y: 500, count: 4, types: ['rifleman', 'smg'], gap: 13 },
            { x: 1700, y: 500, count: 4, types: ['rifleman'], gap: 14 },
            { x: 1300, y: 400, count: 5, types: ['smg', 'rifleman'], gap: 15 },
            { x: 800, y: 700, count: 5, types: ['rifleman', 'mg'], gap: 16 },
            { x: 1800, y: 700, count: 5, types: ['smg', 'officer', 'rifleman'], gap: 18 }
          ],
          onActivate: { notify: 'Soviet infantry advancing in strength.' } },
        { stage: 2, type: 'reach', id: 'fallback', x: 1300, y: 1850, radius: 140,
          label: 'Withdraw to the second line', score: 900,
          onActivate: { notify: 'Position untenable. Fall back.' } }
      ],
      squads: [
        squad(1300, 1050, 3, ['rifleman'], { team: 'ally', faction: 'ger', guard: 'line', spread: 140 }),
        squad(1000, 700, 4, ['rifleman']),
        squad(1600, 650, 4, ['rifleman', 'smg'])
      ],
      pickups: [
        { kind: 'intel', x: 1000, y: 1300, intel: 'rzhev' },
        { kind: 'intel', x: 1600, y: 1250, intel: 'winterwar' },
        { kind: 'intel', x: 1300, y: 1750, intel: 'marsop' },
        { kind: 'ammo', x: 1200, y: 1100 }, { kind: 'ammo', x: 1420, y: 1100 },
        { kind: 'health', x: 1300, y: 1150 }, { kind: 'health', x: 1300, y: 1600 }
      ],
      props: [
        { type: 'sandbags', x: 1150, y: 1000, len: 130, ang: 0 },
        { type: 'sandbags', x: 1450, y: 1000, len: 130, ang: 0 },
        { type: 'sandbags', x: 1300, y: 960, len: 110, ang: 0 },
        { type: 'log', x: 1050, y: 1080, len: 90 },
        { type: 'log', x: 1550, y: 1080, len: 90 }
      ]
    },

    {
      id: 'ger3', country: 'ger', index: 2,
      name: 'THE LAST DEFENCE',
      location: 'Berlin, Germany',
      date: '27 APRIL 1945',
      operation: 'Battle of Berlin',
      theme: 'city', seed: 403,
      worldW: W, worldH: H,
      timeOfDay: 'dusk', weather: 'clear',
      enemyFaction: 'ussr',
      propDensity: 1.3,
      brief: 'The city is encircled. The units defending it are made up of exhausted ' +
             'veterans, boys and old men. This battle is already lost.',
      spawn: { x: 1300, y: 1600, angle: -1.5 },
      objectives: [
        { stage: 0, type: 'capture', id: 'barricade', x: 1300, y: 1150, radius: 150, captureTime: 6,
          label: 'Man the street barricade', score: 700 },
        { stage: 1, type: 'survive', id: 'holdout', duration: 90, waveGap: 12, waveCount: 4,
          types: ['rifleman', 'smg'], label: 'Hold the barricade', score: 1800,
          onActivate: { notify: 'Soviet assault groups entering the street.',
                        spawnTank: { tank: 't34', x: 1300, y: 300, angle: 1.57,
                                     route: [{ x: 1300, y: 800 }, { x: 1300, y: 1050 }] } } },
        { stage: 2, type: 'reach', id: 'cellar', x: 600, y: 1700, radius: 140,
          label: 'Withdraw to the cellars', score: 900,
          onActivate: { notify: 'Nothing more can be held here. Fall back.' } }
      ],
      squads: [
        squad(1300, 1150, 3, ['rifleman'], { team: 'ally', faction: 'ger', guard: 'barricade', spread: 120 }),
        squad(1000, 800, 3, ['rifleman']),
        squad(1600, 800, 3, ['smg', 'rifleman'])
      ],
      pickups: [
        { kind: 'intel', x: 1000, y: 1350, intel: 'volkssturm2' },
        { kind: 'intel', x: 1600, y: 1300, intel: 'berlinfall' },
        { kind: 'intel', x: 700, y: 1600, intel: 'surrender' },
        { kind: 'ammo', x: 1200, y: 1200 }, { kind: 'ammo', x: 1400, y: 1200 },
        { kind: 'health', x: 1300, y: 1250 }
      ],
      props: [
        { type: 'barricade', x: 1300, y: 1080, len: 150, ang: 0 },
        { type: 'barricade', x: 1150, y: 1100, len: 90, ang: 0.3 },
        { type: 'barricade', x: 1450, y: 1100, len: 90, ang: -0.3 },
        { type: 'wreck', x: 1300, y: 950 }
      ]
    },

    /* ================================================================== */
    /*  JAPAN                                                             */
    /* ================================================================== */
    {
      id: 'jpn1', country: 'jpn', index: 0,
      name: 'WAKE ISLAND',
      location: 'Wake Island, central Pacific',
      date: '23 DECEMBER 1941',
      operation: 'Capture of Wake',
      theme: 'pacific', beach: true, seed: 501,
      worldW: 2400, worldH: 1900,
      timeOfDay: 'dawn', weather: 'clear',
      enemyFaction: 'usa',
      propDensity: 1.1,
      brief: 'The first landing attempt was thrown back with losses. This is the second. ' +
             'Get off the reef, clear the beach defences and take the airstrip.',
      spawn: { x: 220, y: 950, angle: 0 },
      flyovers: [{ plane: 'zero', team: 'player', altitude: 1.3 }],
      objectives: [
        { stage: 0, type: 'reach', id: 'shore', x: 750, y: 950, radius: 120,
          label: 'Get off the reef and reach the treeline', score: 600 },
        { stage: 1, type: 'destroy', id: 'gun1', x: 1250, y: 620, structure: 'nest',
          label: 'Destroy the beach defence position', plantTime: 2.4, chargeTimer: 9, score: 800 },
        { stage: 2, type: 'capture', id: 'strip', x: 1950, y: 1000, radius: 160, captureTime: 9,
          label: 'Capture the airstrip', score: 1200,
          onActivate: { reinforce: { x: 2250, y: 1000, count: 4, types: ['rifleman', 'smg'] } } }
      ],
      squads: [
        squad(900, 900, 4, ['rifleman']),
        squad(1250, 620, 4, ['mg', 'rifleman'], { guard: 'gun1', spread: 70 }),
        squad(1500, 1200, 4, ['rifleman', 'smg']),
        squad(1950, 1000, 5, ['rifleman', 'mg', 'officer'], { guard: 'strip', spread: 130 })
      ],
      pickups: [
        { kind: 'intel', x: 820, y: 1200, intel: 'wake' },
        { kind: 'intel', x: 1450, y: 700, intel: 'pacificwar' },
        { kind: 'intel', x: 2100, y: 1300, intel: 'wakepows' },
        { kind: 'ammo', x: 1000, y: 950 }, { kind: 'health', x: 1600, y: 1000 }
      ]
    },

    {
      id: 'jpn2', country: 'jpn', index: 1,
      name: 'THE ISLAND OF DEATH',
      location: 'Guadalcanal, Solomon Islands',
      date: '24 OCTOBER 1942',
      operation: 'Battle for Henderson Field',
      theme: 'pacific', seed: 502,
      worldW: W, worldH: H,
      timeOfDay: 'night', weather: 'clear',
      enemyFaction: 'usa',
      propDensity: 1.35,
      brief: 'A night attack through the jungle against the ridge south of the airfield. ' +
             'The approach march has already cost days. Visibility is almost nothing.',
      spawn: { x: 400, y: 1600, angle: -0.8 },
      tanks: [
        { tank: 'chiha', team: 'ally', x: 520, y: 1500, angle: -0.75,
          route: [{ x: 950, y: 1200 }, { x: 1350, y: 950 }, { x: 1750, y: 780 }] }
      ],
      objectives: [
        { stage: 0, type: 'reach', id: 'assembly', x: 1000, y: 1200, radius: 130,
          label: 'Reach the assembly point below the ridge', score: 600 },
        { stage: 1, type: 'capture', id: 'ridge1', x: 1500, y: 850, radius: 150, captureTime: 8,
          label: 'Take the forward slope', score: 900 },
        { stage: 2, type: 'eliminate', id: 'clear', zone: { x: 2050, y: 700, r: 480 },
          label: 'Clear the ridge line', score: 1300,
          onActivate: { notify: 'Enemy dug in along the crest.' } }
      ],
      squads: [
        squad(1000, 1200, 3, ['rifleman']),
        squad(1500, 850, 4, ['rifleman', 'mg'], { guard: 'ridge1' }),
        squad(1900, 750, 4, ['rifleman', 'smg']),
        squad(2150, 620, 4, ['mg', 'rifleman']),
        squad(2100, 900, 4, ['rifleman', 'officer'])
      ],
      pickups: [
        { kind: 'intel', x: 800, y: 1400, intel: 'guadalcanal' },
        { kind: 'intel', x: 1300, y: 1000, intel: 'hendersonfield' },
        { kind: 'intel', x: 2200, y: 950, intel: 'tokyoexpress' },
        { kind: 'ammo', x: 1150, y: 1100 }, { kind: 'health', x: 1600, y: 900 },
        { kind: 'ammo', x: 1950, y: 800 }
      ]
    },

    {
      id: 'jpn3', country: 'jpn', index: 2,
      name: 'THE CAVES OF PELELIU',
      location: 'Peleliu, Palau Islands',
      date: '15 SEPTEMBER 1944',
      operation: 'Defence of Peleliu',
      theme: 'pacific', seed: 503,
      worldW: W, worldH: H,
      timeOfDay: 'day', weather: 'clear',
      enemyFaction: 'usa',
      propDensity: 1.2,
      brief: 'The doctrine has changed: no more banzai charges on the beach. Fight from ' +
             'the ridges, make every yard cost, and hold as long as possible.',
      spawn: { x: 2200, y: 1000, angle: 3.14 },
      airAttacks: { plane: 'p51', count: 2, interval: [14, 22], firstDelay: 22, bombChance: 0.4 },
      objectives: [
        { stage: 0, type: 'capture', id: 'ridgepos', x: 1700, y: 1000, radius: 150, captureTime: 6,
          label: 'Man the ridge position', score: 700 },
        { stage: 1, type: 'defend', id: 'holdridge', x: 1700, y: 1000, radius: 280, duration: 90,
          label: 'Hold the ridge', score: 2000, loseIfBreached: false,
          waves: [
            { x: 700, y: 800, count: 4, types: ['rifleman', 'smg'], gap: 14 },
            { x: 700, y: 1250, count: 4, types: ['rifleman', 'mg'], gap: 15 },
            { x: 900, y: 500, count: 4, types: ['smg', 'rifleman'], gap: 16 },
            { x: 800, y: 1000, count: 5, types: ['rifleman', 'officer', 'smg'], gap: 18 }
          ],
          onActivate: { notify: 'Marines advancing on the ridge.',
                        spawnTank: { tank: 'sherman', team: 'enemy', x: 400, y: 1000, angle: 0,
                                     route: [{ x: 1000, y: 1000 }, { x: 1500, y: 1000 }] } } },
        { stage: 2, type: 'reach', id: 'caves', x: 2350, y: 500, radius: 140,
          label: 'Fall back into the cave system', score: 900,
          onActivate: { notify: 'Withdraw into the caves.' } }
      ],
      squads: [
        squad(1700, 1000, 3, ['rifleman'], { team: 'ally', faction: 'jpn', guard: 'ridgepos', spread: 130 }),
        squad(1400, 700, 3, ['rifleman']),
        squad(1400, 1300, 3, ['rifleman', 'mg'])
      ],
      pickups: [
        { kind: 'intel', x: 1500, y: 1250, intel: 'peleliu' },
        { kind: 'intel', x: 1900, y: 800, intel: 'cavewarfare' },
        { kind: 'intel', x: 2300, y: 650, intel: 'peleliucost' },
        { kind: 'ammo', x: 1600, y: 1050 }, { kind: 'ammo', x: 1800, y: 1050 },
        { kind: 'health', x: 1700, y: 1120 }, { kind: 'health', x: 2200, y: 700 }
      ]
    }
  ];

  /* ---------------------------------------------------------- lookups */
  TP.MISSIONS_BY_ID = {};
  TP.MISSIONS.forEach((m) => { TP.MISSIONS_BY_ID[m.id] = m; });

  TP.missionsFor = function (countryId) {
    return TP.MISSIONS.filter((m) => m.country === countryId)
      .sort((a, b) => a.index - b.index);
  };

  TP.getMission = function (id) { return TP.MISSIONS_BY_ID[id]; };

})(window);
