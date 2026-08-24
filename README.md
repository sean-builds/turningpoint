# TURNING POINT

## WAR FOR YOUR COUNTRY

TURNING POINT is a complete single-player WWII top-down arcade shooter for modern
desktop, tablet, and phone browsers. Choose the United States, United Kingdom, Soviet Union, Germany,
or Japan and fight a three-mission campaign with country-specific soldiers,
weapons, vehicles, aircraft, history, and progression.

The game is built with HTML, CSS, Canvas 2D, and vanilla JavaScript. It has no
backend, accounts, dependencies, licensed asset files, or build step.

## Play

Open `index.html` in a modern browser. The game is deliberately built with
classic scripts, so it also works directly from `file://`.

Controls:

- W A S D — move
- Mouse — aim
- Left click — fire / place air-support target
- R — reload
- Shift — sprint
- G — frag grenade
- H — smoke grenade
- F — flash/concussion grenade
- B — air support / special
- E — interact, collect intel, plant explosives
- 1 / 2 — switch weapon
- Esc — pause

Phone and tablet controls appear automatically during combat:

- Left stick — move
- Right stick — aim
- FIRE — fire / confirm an air-support target
- RUN — sprint
- R — reload
- E — interact / collect / plant explosives
- SWAP — switch weapon
- FRAG / SMOKE / FLASH / AIR — combat equipment
- II — pause
- FULL — enter or leave fullscreen when the browser supports it

In **Settings → Phone & Tablet Controls**, players can set the controls to Auto,
Always On, or Off; switch to a left-handed layout; resize the movement stick,
aim stick, and action buttons independently; and adjust overlay opacity. Safe-area
padding supports notches and rounded screen corners. Portrait and landscape are
both fully supported with their own fitted menu, HUD, and combat-control layouts.

Progress, scores, collected intel, quiz results, History XP, settings, and mission
unlocks are saved locally in the browser with `localStorage`.

## Publish on GitHub Pages

Upload every root file together. Keep the filenames unchanged. In repository
Settings, enable Pages from the branch containing `index.html`.

The `dev/` folder and `HANDOFF.md` are development aids and are not required to run
the game. They may be omitted from an upload. Everything the game needs is flat in
the root folder, including `index.html`, `favicon.svg`, `style.css`, `touch.js`,
and the other JavaScript files.

## Development checks

Node is optional and only used for local verification:

```text
node dev/server.js
node dev/check.js
```

The server opens the project at `http://localhost:8090/`. The checker validates all
five countries, 15 missions, 15 firearms, six tanks, six aircraft, all historical
briefings and quizzes, every intel reference, and every objective type.

`dev/test-runner.html` is a browser-only flow harness for rapidly checking combat,
completion, failure, intel popups, progression, and all 15 mission constructors.

## Historical responsibility

The campaigns use real locations, dates, equipment, operations, and outcomes.
Gameplay compresses large battles into readable single-soldier arcade missions;
every post-mission briefing explicitly distinguishes that abstraction from the
historical event.

German and Japanese campaigns are presented as military history. The game does
not depict or endorse Nazi ideology, fascism, Japanese militarism, war crimes, or
atrocities.
