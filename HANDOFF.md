# TURNING POINT — build handoff log

**Purpose of this file:** a running record of what is built, what is left, and every
convention needed to continue the work. If another agent (Codex or otherwise) picks
this up cold, reading this file plus `index.html` should be enough to continue
without re-deriving anything.

Last updated: see the bottom of the "PROGRESS LOG" section.

---

## 1. What this project is

**TURNING POINT — War For Your Country.** A browser-based WWII top-down arcade
shooter. The player picks one of five nations, plays a 3-mission campaign as a
single infantry soldier, and after each mission gets factual historical context
and a short quiz. Educational, but a real game first.

Full original specification: the user's master prompt (47 numbered sections).
Key rules from it that must not be broken:

- **No primitive shapes as final character art.** Soldiers must look like
  illustrated WWII soldiers, not circles or rectangles. This is explicitly called out.
- **Historical responsibility.** Real battles, real dates, no invented events.
  Do not glorify Nazi ideology, fascism, Japanese militarism, or atrocities.
  Where gameplay simplifies history, say so explicitly.
- **Scope limits.** No multiplayer, no backend, no 3D, no open world, no RPG
  systems, no aircraft piloting, no realistic ballistics, no procedural maps.
- **Priority order:** fun > visual quality > historical education > technical complexity.
- **Test each feature as it is added**, not at the end.

---

## 2. How to run it

The game uses **classic `<script>` tags and a global `TP` namespace**, deliberately
NOT ES modules. That means:

- `index.html` opens and runs directly from `file://` — no server required.
- There are **no import paths inside any .js file**. Only `index.html` lists them.

Optional dev server (for the browser-automation test loop):

```bash
node dev/server.js
```

Serves the project root on <http://localhost:8090/>.

---

## 3. Folder layout (deliberate)

**Everything needed to run is a flat file in the project root.** The user
specifically asked for this — nested folders get mangled by GitHub's web uploader,
and a previous version of this project was bitten by exactly that.

```
/  (upload ALL of this to GitHub)
   index.html        favicon.svg      style.css        main.js       touch.js
   util.js           countries.js     weapons.js      vehicles.js
   missions.js       history.js
   sprites.js        audio.js         effects.js      terrain.js
   projectiles.js    player.js        enemy.js        tanks.js
   aircraft.js       objectives.js    world.js
   hud.js            menu.js          quiz.js
   HANDOFF.md        README.md

/dev  (NOT needed to run the game — do not upload)
   server.js         package.json
   tools/art-preview.html      <- visual harness for sprite/terrain work
   tools/shots/                <- PNGs captured during development
```

**Filename collisions are the one real hazard of a flat layout.** Two source
files must never share a name. Note that mission *data* is `missions.js` while
the mission *runtime* is `objectives.js`, and weapon *data* is `weapons.js` while
the projectile runtime is `projectiles.js`. Keep it that way.

---

## 4. Architecture and conventions

### Namespace
Every file is an IIFE that hangs things off the global `TP` object:

```js
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});
  const U = TP.util;
  // ...
  TP.Thing = Thing;
})(window);
```

Load order matters only for `TP.util` (used at definition time in a few places),
so `util.js` must come first in `index.html`. Everything else resolves at runtime.

### Art is procedural, not raster asset files
There are **no external raster image files**. Every game sprite is drawn with Canvas 2D into an
offscreen canvas once, cached by key, then blitted. This is why the game is a
handful of text files with no binary assets.

- `sprites.js` — soldiers, weapons, tanks, aircraft, national insignia.
- `terrain.js` — environment props (trees, sandbags, buildings, rubble…).
- `objectives.js` — objective structures (artillery, flak, bunker, bridge…).

Bake resolution is **2x, blitted at half size** for clean edges (`SS = 2`).

### Soldier rendering — important layering rule
A soldier is composited from three layers at runtime, in this order:

1. **body** (baked, headless: legs, pack, torso, webbing) — per pose/frame
2. **arms + weapon** (drawn live so they react to reload/throw)
3. **head** (baked helmet or officer cap) — **always last**

The head must be on top. In a top-down view the helmet is the highest point of
the figure; drawing arms over it makes the soldier read as a pile of limbs. This
was a real bug that was found and fixed by rendering to PNG and looking at it.

Use `TP.sprites.drawSoldierFull(ctx, opts)` — one entry point used by the player,
every enemy, and the menus, so previews always match the battlefield.

### Coordinate conventions
- Soldiers are drawn in local space **facing +X (to the right)**, centred at (0,0).
- Shoulders are the widest part of the figure (~±13px); the helmet is roughly
  half the shoulder width and sits forward at x≈7.4. Do not enlarge the helmet —
  an oversized helmet makes every soldier read as a ball with a backpack.
- World space is pixels. Default world is 2600×2000.

### Testing loop used during development
The Browser pane could not display, so verification is done by:
1. `node dev/server.js`
2. Open `http://localhost:8090/dev/tools/art-preview.html`
3. Run JS in the page that composites what you want to inspect onto a canvas,
   then `fetch('/__shot?name=foo', {method:'POST', body: canvas.toDataURL()})`
4. The dev server writes `dev/tools/shots/foo.png`, which can then be read/viewed.

`/__shot` is a **dev-server-only** endpoint. The game never calls it.

---

## 5. Data model quick reference

| File | Exports | Notes |
|---|---|---|
| `countries.js` | `TP.COUNTRIES`, `TP.COUNTRY_ORDER` | 5 nations: palette, helmet style, weapons, tanks, aircraft, and a gameplay `trait` |
| `weapons.js` | `TP.WEAPONS`, `TP.PLAYER_WEAPON_IDS` | 15 player guns + 5 faction MGs. `art` block drives the sprite baker |
| `vehicles.js` | `TP.TANKS`, `TP.AIRCRAFT` | 6 tanks, 6 aircraft |
| `missions.js` | `TP.MISSIONS`, `TP.missionsFor(country)` | 15 missions, 3 per nation |
| `history.js` | `TP.HISTORY`, `TP.INTEL`, `TP.XP` | Post-mission context + 2–3 question quiz + collectable intel |

Country traits actually change play (not just a flag):
USA extra air strike & faster arrival · UK less spread/recoil + extra smoke ·
USSR more health + extra frag · Germany faster reload/swap · Japan more stamina + faster sprint.

### Mission schema (see `missions.js` for live examples)
Objectives are grouped into **stages**. All non-optional objectives sharing a
`stage` number must complete before the runner advances. Types implemented:
`reach`, `capture`, `destroy`, `eliminate`, `killTank`, `defend`, `survive`,
`escort`, `intel`, `airstrike`.

`onActivate` / `onComplete` take a small declarative script blob (not code):
`{ notify, reinforce, spawnTank, airSupport }`.

---

## 6. PROGRESS LOG

### ✅ DONE

**Project setup**
- Flat-file layout, `TP` namespace, classic scripts (runs from `file://`).
- Dev server `dev/server.js` on port 8090 with a `/__shot` PNG capture endpoint.
- `dev/tools/art-preview.html` visual harness.

**`util.js`** — clamp/lerp/damp, angle helpers (`rotateToward`, `angleDiff`),
geometry (`pointSegDist`, `circleRect`, `segRect`), seeded mulberry32 RNG,
colour helpers (`shade`, `mixHex`, `rgba`), `makeCanvas`.

**`countries.js`** — 5 nations with full palettes, helmet styles, loadouts,
vehicles, gameplay traits, and responsible framing notes for Germany and Japan.

**`weapons.js`** — 15 player firearms + 5 support MGs, tuned for arcade feel
(bolt rifles hit hard/slow, SMGs spray with heavy range falloff). Includes
`TP.weaponInterval` and `TP.weaponDamageAt` (range falloff).

**`vehicles.js`** — 6 tanks and 6 aircraft with stats and blurbs.

**`sprites.js`** — the procedural art baker. Soldiers (5 nations × 2 variants ×
poses idle/walk8/sprint8/hit/dead), 5 distinct helmet silhouettes (M1, Brodie,
Stahlhelm, SSh-40, Type 90), packs/webbing/pouches/puttees, weapons with wood
grain and correct magazine types (box/drum/pan/side/top/belt/cylinder), tanks
(hull + separately rotating turret, tracks, cupola, stowage), aircraft (elliptical
and gull wings, engine nacelles, prop discs) and plain national insignia.
**Verified by rendering to PNG and inspecting** — proportions were fixed twice.

**`effects.js`** — 1400-particle fixed pool (no per-frame allocation), muzzle
flashes, shell casings, surface-aware impacts, explosions, non-graphic hit puffs,
layered volumetric smoke clouds that **actually block AI line of sight**
(`TP.fx.smokeBlocks`), a persistent decal layer for craters/scorch, screen shake
and screen flash.

**`audio.js`** — everything synthesised with Web Audio (no audio files, no
copyright issue). Per-weapon-class gunshots (rifle/smg/pistol/mg + a distinct
high-cyclic MG42), explosions, tank fire, reloads, footsteps, aircraft engines,
sirens, distant battle, UI stings, plus an ambient bed and a sparse minor-key
music drone. Distance attenuation and stereo panning from world position.

**`terrain.js`** — 6 themes (normandy, stalingrad, forest, africa, pacific, city).
Seeded generation paints a layered ground canvas (tonal variation, worn earth,
roads, speckle, irregular craters, subtle snow, optional beach) then scatters
props with collision, opacity (line of sight), cover and concealment flags.
Spatial hash grid, circle/rotated-box collision, wall sliding, `blocksSight`,
`findCover`, `findOpen`. **Verified by PNG** — density, snow, craters, hedgerows
and buildings were all fixed after visual inspection.

**`projectiles.js`** — swept-segment bullets (no tunnelling), grenades with a
real ballistic arc and bounce (frag/smoke/flash), tank shells, planted demolition
charges with an accelerating beep, and all their rendering.

**`player.js`** — movement, sprint + stamina, mouse aim with weighted body turn,
firing (semi/auto/bolt), dynamic spread from movement/heat/flash, recoil, reload,
two weapon slots, three throwable types with a throw animation, health with
delayed regeneration, flash-blindness, footsteps, accuracy stat tracking.

**`enemy.js`** — one AI class, 6 archetypes (rifleman, smg, mg, grenadier,
antitank, officer), state machine PATROL → ALERT → ATTACK → SEARCH → REPOSITION → DEAD.
Vision cone with rear-arc penalty, smoke/terrain occlusion, concealment and
weather effects. Deliberately imperfect shooting: reaction delay, burst fire with
gaps, accuracy degraded by range/suppression/target movement, imperfect target
leading. Suppression, stun (flashbangs), cover-seeking, grenade throwing.

**`tanks.js`** — 6 arcade tanks: route driving, independent turret traverse, main
gun + hull MG, armour that makes small arms useless (with a visible ricochet so
the player learns why), destruction with a burning-wreck state.

**`aircraft.js`** — flyovers, strafing runs, bombing runs with falling bombs, and
the `AirSupport` controller (arm → select area → marker + warning → aircraft run
in → ordnance → damage). Limited charges, not spammable.

**`world.js`** — the simulation core. Entity lists, camera with cursor look-ahead
and shake, full update order, bullet resolution, explosion and flash area effects,
soldier separation, difficulty presets (recruit/regular/veteran), day/dusk/night
tinting with a night visibility pool, fog, rain and snowfall, atmosphere
(random flyovers + distant battle noise), and the layered render pipeline
(ground → decals → low props → entities painter-sorted → projectiles → tall props
→ effects → aircraft → lighting → world-space UI).

**`objectives.js`** — the `MissionRunner` stage machine, all 10 objective types,
declarative mission scripts, scripted hostile air attacks, objective structure
artwork (artillery, flak, radio, depot, bridge, MG nest), ground zone rendering
with capture progress rings, floating markers and interaction prompts.

**`missions.js`** — all 15 missions written and wired:
USA (Omaha Beach 1944, Operation Cobra 1944, Remagen 1945) ·
UK (Battle of Britain 1940, El Alamein 1942, Arnhem 1944) ·
USSR (Stalingrad 1942, Kursk 1943, Berlin 1945) ·
Germany (Poland/Bzura 1939, Rzhev 1942, Berlin 1945) ·
Japan (Wake 1941, Guadalcanal 1942, Peleliu 1944).

> Note on the UK mission 1: no German ground troops ever landed in Britain, so
> inventing an infantry battle there would have broken the "do not invent history"
> rule. That mission therefore has **no enemy infantry at all** — the threat is
> entirely Stuka strafing and bombing runs against an RAF airfield. This is
> deliberate; do not "fix" it by adding enemy soldiers.

**`history.js`** — post-mission context for all 15 missions (date, location,
participants, what happened, outcome, why it mattered), each with an explicit
**gameplay note** distinguishing the game's compression from the real event, plus
2–3 question quizzes with explanations, and 45 collectable intel entries.

### ✅ REMAINING WORK

None. The root game is feature-complete. Optional future work should be treated
as expansion or tuning, not as missing implementation.

### Verified integration contracts
- `world.js` calls `TP.hud.drawPickup(ctx, p, time)` — implemented in `hud.js`.
- `world.js` calls `this.onEvent(...)` with `'hitmarker'`, `'kill'`, `'intel'`,
  `'mission-complete'`, `'mission-failed'` — `main.js` supplies this callback.
- `world.js` expects an `input` object with `isDown(action)`, `pressed(action)`,
  `mouseX`, `mouseY` (mouse coords are **screen-space**, camera is added inside).
- Input action names already referenced: `up down left right fire sprint reload
  slot1 slot2 frag smoke flash special interact cancel`.
- `TP.MissionRunner` is constructed inside `World`, before `spawnFromMission()`,
  because squads resolve `guard` markers via `mrunner.markerById`.

### CONTINUATION UPDATE - 24 August 2026

- **DONE `quiz.js`** - complete 2-3 question post-mission quiz flow, four choices,
  immediate explanation, correct/perfect XP, and replay-safe best-score logic.
- `hud.js` and `main.js` were already present despite the older remaining-work
  list above. Both are now being treated as implemented pending integration tests.
- **DONE `menu.js`** - main/country/mission/briefing/pause/debrief/failure/history/
  quiz/settings/archive screens, illustrated faction canvases, intel modal, and all
  controller actions. Syntax checked with Node.
- **DONE `index.html` + `style.css`** - flat upload-ready classic-script shell and
  responsive polished WWII menu/debrief/archive/settings styling. No external assets.
- **DONE integration repair** - debrief uses `objectivesDone/objectivesTotal`, the
  damage-indicator setting gates HUD indicators, and all 21 root scripts pass
  `node --check` with zero syntax failures.
- **DONE browser flow verification** - main/country/mission/briefing/combat/pause/
  restart/quit/settings/failure/completion/history/quiz/intel/progression were driven
  end-to-end. Firing, reload, grenades, smoke, flash and air support were visually
  verified. No game-authored console errors were found.
- **DONE `dev/test-runner.html`** - dev-only terminal-state controls plus a validator
  that constructs, updates and renders all 15 missions. Current result: 15/15 valid.
- **DONE `dev/check.js`** - zero-dependency integrity checks for 5 countries,
  15 missions, 15 firearms, 6 tanks, 6 aircraft, 45 intel entries, 15 historical
  briefings/quizzes, every data reference, all vehicle appearances, and all ten
  objective types.
- **DONE objective/content gaps** - Omaha uses an intel-recovery objective; El
  Alamein uses an air-strike objective; Churchill and Chi-Ha now appear in missions
  with historically responsible abstraction notes.
- **DONE `README.md`** - run, controls, GitHub Pages upload, testing, and historical
  responsibility notes.
- **DONE audio integration polish** - menu `move/select/back` names map to the
  synthesized `uiMove/uiSelect/uiBack` cues; UI clicks are no longer silent.
- **DONE phone/tablet controls** - `touch.js` adds independent movement and aim
  sticks, a dedicated FIRE control, sprint/reload/interact/swap,
  frag/smoke/flash/air controls,
  fullscreen and pause. Settings support Auto/Always On/Off visibility,
  standard/left-handed layout, independent stick/action sizing, and opacity.
- **DONE mobile responsive pass** - phone and tablet interfaces now use genuine
  device-specific compositions instead of a scaled desktop layout: a cinematic
  phone menu, swipeable country cards, compact campaign rows, fitted briefings,
  mobile pause/settings screens, safe-area support, and dedicated canvas HUDs.
  Portrait and landscape each have their own control map and short-landscape
  menu composition. Verified at 390x844, 844x390, 768x1024, and 1024x768 with
  no viewport overflow.
- **DONE independent mobile aim/fire verification** - dragging the aim stick
  changes facing without consuming ammunition; holding the separate FIRE button
  fires and also confirms an air-strike target. Standard and left-handed layouts,
  including 115% control scaling, remain separated and usable.
- **DONE page lifecycle audio safety** - hiding, closing, or unfocusing the game
  pauses combat and immediately suspends Web Audio. Sound resumes only after the
  player deliberately returns.
- **DONE custom favicon** - flat `favicon.svg` brass-and-steel shield insignia,
  linked from `index.html` and included in the upload root.
- **DONE urgent mobile freeze/black-screen repair** - PLAY now lazily creates
  the synthesized-noise buffer and renders one detailed country portrait per
  frame. Mobile battlefield/decal layers use a conservative GPU-memory budget;
  joystick gestures no longer reallocate the main canvas during transient
  visual-viewport changes; canvas contexts restore cleanly; and a one-frame
  canvas error can no longer permanently terminate the game loop. All 22 root
  scripts and the complete content audit pass after the repair.
- **DONE movement ghosting repair** - live published-build diagnostics found
  `hud.renderBanner()` reading `mobile` before its `const` initialization,
  throwing on every active-banner frame after the battlefield had rendered.
  The declaration now precedes its use. `main.render()` also begins every frame
  from a reset opaque canvas state, preventing any aborted frame from leaving
  camera-position trails behind. Browser verification of the corrected local
  build covered mission start, repeated keyboard camera movement, a phone-size
  viewport, and repeated touch-joystick drags with zero console errors and no
  visual trails. The GitHub Pages URL was still serving the older broken files
  at verification time; this folder is not a Git checkout, so deployment must
  replace the hosted root `hud.js` and `main.js` with these local versions.

### CURRENT STATUS

The game is feature-complete on desktop, tablet, and phone and passes syntax,
data-integrity, responsive live browser-flow, and 15/15 mission
construction/update/render checks. Root files are the uploadable game; `dev/` is
optional and `HANDOFF.md` is the continuation record.

---

## 7. Decisions already made (do not relitigate)

- **Classic scripts, not ES modules** — so the game runs from `file://`.
- **Flat root folder** — the user asked for it; protects GitHub uploads.
- **Procedural art, no image files** — keeps the project text-only and
  self-contained, and avoids any asset licensing question.
- **Synthesised audio** — same reason.
- **Canvas HUD, DOM menus** — HUD needs per-frame dynamic drawing; menus benefit
  from CSS layout.
- **Enemy accuracy is deliberately imperfect** and includes a reaction delay, so
  the player is never instantly punished for entering line of sight.
