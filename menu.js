/* TURNING POINT - DOM menus, campaign screens and debrief flow. */
(function (global) {
  'use strict';
  const TP = (global.TP = global.TP || {});

  const COUNTRY_CODE = { usa: 'US', uk: 'GB', ussr: 'SU', ger: 'DE', jpn: 'JP' };
  const CONTROL_ROWS = [
    ['W A S D', 'MOVE'], ['MOUSE', 'AIM'], ['LEFT CLICK', 'FIRE'], ['R', 'RELOAD'],
    ['SHIFT', 'SPRINT'], ['G', 'FRAG GRENADE'], ['H', 'SMOKE GRENADE'],
    ['F', 'FLASH / CONCUSSION'], ['B', 'AIR SUPPORT / SPECIAL'], ['E', 'INTERACT / COLLECT / PLANT'],
    ['1 / 2', 'SWITCH WEAPON'], ['ESC', 'PAUSE']
  ];

  const Menu = {
    app: null,
    root: null,
    modal: null,
    backdropTime: 0,
    contextFromArchive: false,
    previousPanel: 'menu',

    init(app) {
      this.app = app;
      this.root = document.getElementById('ui');
      this.modal = document.getElementById('modal-root');
      this.root.addEventListener('click', (e) => this.handleClick(e));
      this.root.addEventListener('input', (e) => this.handleInput(e));
    },

    onStateChange(next, prev) {
      if (next === 'playing') {
        this.root.className = 'ui-root hidden';
        this.root.innerHTML = '';
        return;
      }
      this.root.className = 'ui-root';
      if (next !== 'context') this.contextFromArchive = false;
      const renderers = {
        menu: () => this.renderMain(),
        countries: () => this.renderCountries(),
        missions: () => this.renderMissions(),
        briefing: () => this.renderBriefing(),
        paused: () => this.renderPause(),
        debrief: () => this.renderDebrief(),
        failed: () => this.renderFailed(),
        context: () => this.renderContext(),
        quiz: () => this.renderQuiz(),
        'quiz-results': () => this.renderQuizResults(),
        howto: () => this.renderHowTo(),
        settings: () => this.renderSettings(),
        archive: () => this.renderArchive()
      };
      (renderers[next] || renderers.menu)();
    },

    update(dt) { this.backdropTime += dt; },

    renderBackdrop(ctx, W, H) {
      const t = this.backdropTime;
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#333b37'); g.addColorStop(0.52, '#202622'); g.addColorStop(1, '#0a0d0c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#7f8774';
      for (let i = 0; i < 34; i++) {
        const x = ((i * 191 + 37) % (W + 200)) - 100;
        const y = H * 0.46 + Math.sin(i * 2.4) * 40;
        ctx.beginPath(); ctx.moveTo(x - 70, H); ctx.lineTo(x - 22, y + 32);
        ctx.lineTo(x, y - (18 + (i % 5) * 8)); ctx.lineTo(x + 32, y + 34); ctx.lineTo(x + 88, H); ctx.fill();
      }
      ctx.restore();

      const horizon = H * 0.62;
      ctx.fillStyle = 'rgba(4,6,5,0.74)';
      ctx.fillRect(0, horizon, W, H - horizon);
      for (let i = 0; i < 8; i++) {
        const x = ((i * 263 - t * (3 + i * 0.15)) % (W + 300)) - 150;
        const y = H * (0.24 + (i % 3) * 0.09);
        const rg = ctx.createRadialGradient(x, y, 0, x, y, 120 + (i % 4) * 45);
        rg.addColorStop(0, 'rgba(170,176,155,0.09)'); rg.addColorStop(1, 'rgba(40,45,39,0)');
        ctx.fillStyle = rg; ctx.fillRect(x - 230, y - 180, 460, 360);
      }
      ctx.fillStyle = 'rgba(191,151,78,0.08)'; ctx.fillRect(0, horizon - 2, W, 2);
    },

    set(html, cls) {
      this.root.innerHTML = '<main class="screen ' + (cls || '') + '">' + html + '</main>';
    },

    renderMain() {
      const rank = TP.save.rank();
      this.set(
        '<div class="main-brand">' +
          '<div class="eyebrow">A WWII HISTORICAL ARCADE SHOOTER</div>' +
          '<h1>TURNING<br><span>POINT</span></h1>' +
          '<div class="title-rule"><i></i><b>WAR FOR YOUR COUNTRY</b><i></i></div>' +
          '<p class="title-copy">Five nations. Fifteen battles. One soldier in the turning points of history.</p>' +
        '</div>' +
        '<nav class="main-actions">' +
          button('PLAY', 'countries', 'primary-button jumbo') +
          button('HOW TO PLAY', 'howto', 'menu-button') +
          button('HISTORY', 'archive', 'menu-button') +
          button('SETTINGS', 'settings', 'menu-button') +
        '</nav>' +
        '<aside class="profile-strip"><small>FIELD RECORD</small><strong>' + rank.name + '</strong><span>' + rank.xp.toLocaleString() + ' HISTORY XP</span></aside>' +
        '<footer class="screen-footer">HISTORICAL EVENTS ARE COMPRESSED FOR GAMEPLAY · NO GRAPHIC VIOLENCE</footer>',
        'main-menu-screen'
      );
    },

    renderCountries() {
      const cards = TP.COUNTRY_ORDER.map((id) => {
        const c = TP.COUNTRIES[id], progress = TP.save.countryProgress(id);
        return '<button class="country-card" data-country="' + id + '">' +
          '<div class="country-art"><canvas data-portrait="' + id + '" width="280" height="210"></canvas>' +
            '<span class="country-code">' + COUNTRY_CODE[id] + '</span></div>' +
          '<div class="country-card-copy"><div class="eyebrow">CAMPAIGN ' + (TP.COUNTRY_ORDER.indexOf(id) + 1) + ' / 5</div>' +
          '<h2>' + esc(c.name) + '</h2><p>' + esc(c.desc) + '</p>' +
          '<dl><div><dt>STARTING WEAPON</dt><dd>' + esc(TP.WEAPONS[c.weapons.primary[0]].name) + '</dd></div>' +
          '<div><dt>COMBAT TRAIT</dt><dd>' + esc(c.trait.name) + '</dd></div></dl>' +
          '<div class="card-progress"><i style="width:' + (progress.done / progress.total * 100) + '%"></i></div>' +
          '<small>' + progress.done + ' / ' + progress.total + ' MISSIONS COMPLETE</small></div></button>';
      }).join('');
      this.set(header('CHOOSE YOUR COUNTRY', 'The uniform, weapons, enemies, campaign and battlefield all change with your choice.') +
        '<div class="country-grid">' + cards + '</div>' + backButton('menu'), 'wide-screen country-screen');
      requestAnimationFrame(() => this.drawCountryPortraits());
    },

    drawCountryPortraits() {
      const canvases = Array.from(this.root.querySelectorAll('[data-portrait]'));
      let index = 0;
      const drawNext = () => {
        const canvas = canvases[index++];
        if (!canvas || !canvas.isConnected || this.app.state !== 'countries') return;
        const id = canvas.dataset.portrait, c = TP.COUNTRIES[id], x = canvas.getContext('2d');
        const bg = x.createLinearGradient(0, 0, canvas.width, canvas.height);
        bg.addColorStop(0, c.palette.uniformDark); bg.addColorStop(1, '#111613');
        x.fillStyle = bg; x.fillRect(0, 0, canvas.width, canvas.height);
        x.fillStyle = 'rgba(230,220,185,0.045)';
        for (let i = 0; i < 18; i++) x.fillRect((i * 67) % 300, (i * 43) % 220, 90, 1);
        x.save(); x.translate(125, 106); x.rotate(-0.16); x.scale(3.55, 3.55);
        x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(-3, 3, 18, 12, 0, 0, Math.PI * 2); x.fill();
        TP.sprites.drawSoldierFull(x, { faction: id, variant: 'soldier', pose: 'idle', frame: 0,
          weaponId: c.weapons.primary[0], armMode: 'aim', armT: 0 });
        x.restore();
        // One detailed soldier per frame keeps the PLAY transition responsive
        // on lower-powered mobile devices.
        if (index < canvases.length) requestAnimationFrame(drawNext);
      };
      drawNext();
    },

    renderMissions() {
      const country = TP.COUNTRIES[this.app.countryId || TP.save.data.lastCountry || 'usa'];
      this.app.countryId = country.id;
      const list = TP.missionsFor(country.id);
      const cards = list.map((m) => {
        const rec = TP.save.mission(m.id), unlocked = TP.save.isUnlocked(m);
        const state = rec.completed ? 'complete' : unlocked ? 'available' : 'locked';
        return '<button class="mission-card ' + state + '" data-mission="' + m.id + '" ' + (unlocked ? '' : 'disabled') + '>' +
          '<div class="mission-number">0' + (m.index + 1) + '</div><div class="mission-copy">' +
          '<div class="eyebrow">' + esc(m.operation) + '</div><h2>' + esc(m.name) + '</h2>' +
          '<p>' + esc(m.location) + '</p><time>' + esc(m.date) + '</time></div>' +
          '<div class="mission-state">' + (rec.completed ? 'COMPLETE<br><b>' + rec.bestScore.toLocaleString() + '</b>' : unlocked ? 'BEGIN' : 'LOCKED') + '</div>' +
        '</button>';
      }).join('');
      this.set('<div class="campaign-heading"><span class="country-code large">' + COUNTRY_CODE[country.id] + '</span>' +
        '<div><div class="eyebrow">SELECT CAMPAIGN MISSION</div><h1>' + esc(country.name) + '</h1><p>' + esc(country.trait.text) + '</p></div></div>' +
        '<div class="mission-list">' + cards + '</div>' + backButton('countries'), 'campaign-screen');
    },

    renderBriefing() {
      const m = this.app.mission, country = TP.COUNTRIES[m.country];
      const objectives = stageObjectives(m).map((o) => '<li>' + esc(o.label) + '</li>').join('');
      this.set('<section class="briefing-card panel-card">' +
        '<div class="briefing-index"><span>MISSION</span><strong>0' + (m.index + 1) + '</strong></div>' +
        '<div class="eyebrow">' + esc(country.name) + ' CAMPAIGN</div><h1>' + esc(m.name) + '</h1>' +
        '<div class="briefing-meta"><span>' + esc(m.location) + '</span><b>' + esc(m.date) + '</b></div>' +
        '<p class="briefing-copy">' + esc(m.brief) + '</p>' +
        '<div class="objective-box"><small>MISSION OBJECTIVES</small><ol>' + objectives + '</ol></div>' +
        (country.note ? '<p class="responsibility-note">' + esc(country.note) + '</p>' : '') +
        '<div class="button-row">' + backButton('missions', true) + button('BEGIN MISSION', 'begin', 'primary-button') + '</div>' +
      '</section>', 'briefing-screen');
    },

    renderPause() {
      this.set('<section class="pause-card panel-card"><div class="eyebrow">COMBAT SUSPENDED</div><h1>PAUSED</h1>' +
        '<div class="pause-columns"><nav>' + button('RESUME', 'resume', 'primary-button') +
        button('RESTART MISSION', 'restart', 'menu-button') + button('QUIT TO CAMPAIGN', 'quit', 'menu-button danger') +
        '</nav><div><h3>CONTROLS</h3>' + controlsTable() + '</div></div></section>', 'overlay-screen');
    },

    renderDebrief() {
      const r = this.app.pendingResult, s = r.stats;
      this.set('<section class="debrief-card panel-card"><div class="completion-stamp">OBJECTIVE COMPLETE</div>' +
        '<div class="eyebrow">MISSION 0' + (r.mission.index + 1) + ' · ' + esc(r.mission.name) + '</div><h1>MISSION COMPLETE</h1>' +
        '<div class="stat-grid">' + stat('ACCURACY', Math.round(r.accuracy * 100) + '%') + stat('ENEMIES DEFEATED', s.kills) +
        stat('INTEL COLLECTED', s.intelFound + ' / ' + s.intelTotal) + stat('OBJECTIVES', s.objectivesDone + ' / ' + s.objectivesTotal) + '</div>' +
        '<div class="score-block"><div><small>MISSION SCORE</small><strong>' + r.score.toLocaleString() + '</strong></div>' +
        '<div><small>HISTORY XP</small><strong class="gold">+' + r.xpEarned.toLocaleString() + '</strong></div></div>' +
        button('WHAT ACTUALLY HAPPENED?', 'context', 'primary-button') + '</section>', 'overlay-screen');
    },

    renderFailed() {
      const r = this.app.pendingResult;
      this.set('<section class="failed-card panel-card"><div class="eyebrow">MISSION FAILED</div><h1>THE LINE DID NOT HOLD</h1>' +
        '<p>' + esc(r.reason || 'The mission objective could not be completed.') + '</p>' +
        '<div class="button-stack">' + button('RESTART MISSION', 'restart', 'primary-button') +
        button('RETURN TO CAMPAIGN', 'quit', 'menu-button') + '</div></section>', 'overlay-screen');
    },

    renderContext() {
      const m = this.app.mission, h = TP.getHistory(m.id);
      this.set('<section class="history-context panel-card"><div class="eyebrow">POST-MISSION INTELLIGENCE</div><h1>WHAT ACTUALLY HAPPENED?</h1>' +
        '<div class="history-heading"><div><strong>' + esc(h.title) + '</strong><span>' + esc(h.location) + '</span></div><time>' + esc(h.date) + '</time></div>' +
        historyRow('PARTICIPANTS', h.participants) + historyRow('WHAT HAPPENED', h.what) + historyRow('OUTCOME', h.outcome) +
        historyRow('WHY IT MATTERED', h.why) + '<div class="gameplay-note"><b>GAMEPLAY ABSTRACTION</b><p>' + esc(h.gameplayNote) + '</p></div>' +
        '<div class="button-row">' + (this.contextFromArchive ? button('BACK TO ARCHIVE', 'archive', 'menu-button') :
          button('BEGIN HISTORY QUIZ', 'quiz', 'primary-button')) + '</div></section>', 'history-screen');
    },

    renderQuiz() {
      this.set('<div id="quiz-mount" class="quiz-mount"></div>', 'quiz-screen');
      TP.quiz.start(this.app, this.app.mission.id, document.getElementById('quiz-mount'), (result) => {
        this.app.quizResult = result;
        this.app.setState('quiz-results');
      });
    },

    renderQuizResults() {
      const q = this.app.quizResult, r = this.app.pendingResult;
      this.set('<section class="quiz-result panel-card"><div class="eyebrow">HISTORY DEBRIEF COMPLETE</div>' +
        '<h1>' + (q.perfect ? 'PERFECT SCORE' : q.correct + ' / ' + q.total + ' CORRECT') + '</h1>' +
        '<div class="xp-medallion"><small>HISTORY XP</small><strong>+' + q.xp + '</strong></div>' +
        '<p>' + (q.xp === 0 ? 'Your best score for this briefing is already recorded.' :
          'Your field record has been updated. History XP unlocks higher service ranks.') + '</p>' +
        '<div class="final-score"><span>TOTAL MISSION SCORE</span><b>' + (r ? r.score.toLocaleString() : '—') + '</b></div>' +
        button('RETURN TO CAMPAIGN', 'missions', 'primary-button') + '</section>', 'overlay-screen');
    },

    renderHowTo() {
      this.set(header('HOW TO PLAY', 'Move fast, use cover, read the battlefield, and complete the objective—not just the kill count.') +
        '<div class="howto-grid"><section class="panel-card"><h2>CONTROLS</h2>' + controlsTable() + '</section>' +
        '<section class="panel-card tips"><h2>FIELD MANUAL</h2>' +
        '<article><b>USE COVER</b><p>Walls, sandbags, trees and wreckage break enemy sightlines. Smoke obscures vision for both sides.</p></article>' +
        '<article><b>CHANGE THE ANGLE</b><p>Enemies reposition, suppress and pursue. Sprint between safe positions and flank defended ground.</p></article>' +
        '<article><b>WATCH YOUR MAGAZINE</b><p>Reload before entering a position. Rifles, SMGs and pistols have distinct ranges and rhythms.</p></article>' +
        '<article><b>FOLLOW THE MARKER</b><p>Capture, sabotage, escort and survival objectives advance in stages. Press E when prompted.</p></article>' +
        '</section><section class="panel-card touch-manual"><h2>PHONE &amp; TABLET</h2>' +
        '<div class="touch-manual-grid"><article><b>LEFT STICK</b><p>Move in any direction. Hold RUN while moving to sprint.</p></article>' +
        '<article><b>RIGHT STICK</b><p>Drag to aim without firing. Your soldier keeps the last direction when you release it.</p></article>' +
        '<article><b>FIRE BUTTON</b><p>Tap for a single shot or hold for sustained fire. Aim and firing are fully independent.</p></article>' +
        '<article><b>YOUR LAYOUT</b><p>Settings can show or hide controls, switch handedness, and independently resize sticks and buttons.</p></article></div>' +
        '</section></div>' + backButton('menu'), 'wide-screen');
    },

    renderSettings() {
      const s = TP.save.data.settings;
      this.set(header('SETTINGS', 'Tune battlefield sound and challenge. Changes save automatically on this device.') +
        '<section class="settings-card panel-card"><div class="settings-section-title">AUDIO &amp; GAMEPLAY</div>' + slider('MASTER VOLUME', 'master', s.master) +
        slider('EFFECTS VOLUME', 'sfx', s.sfx) + slider('MUSIC VOLUME', 'music', s.music) +
        '<label class="setting-row"><span><b>DIFFICULTY</b><small>Enemy reaction, accuracy and damage</small></span>' +
          '<select data-setting="difficulty"><option value="recruit" ' + sel(s.difficulty, 'recruit') + '>RECRUIT</option>' +
          '<option value="regular" ' + sel(s.difficulty, 'regular') + '>REGULAR</option><option value="veteran" ' + sel(s.difficulty, 'veteran') + '>VETERAN</option></select></label>' +
        '<label class="setting-row toggle-row"><span><b>DAMAGE INDICATORS</b><small>Show the direction of incoming fire</small></span>' +
          '<input type="checkbox" data-setting="showDamage" ' + (s.showDamage ? 'checked' : '') + '></label>' +
        '<div class="settings-section-title touch-settings-title">PHONE &amp; TABLET CONTROLS</div>' +
        '<div class="touch-settings-preview ' + (s.touchLayout === 'southpaw' ? 'southpaw' : '') + '">' +
          '<div class="preview-stick preview-move"><i>MOVE</i></div><div class="preview-buttons"><i></i><i></i><i></i><i></i></div><i class="preview-fire">FIRE</i>' +
          '<div class="preview-stick preview-aim"><i>AIM</i></div><span>CONTROL PREVIEW</span></div>' +
        '<label class="setting-row"><span><b>VISIBLE TOUCH CONTROLS</b><small>Auto detects phones and tablets</small></span>' +
          '<select data-setting="touchControls"><option value="auto" ' + sel(s.touchControls, 'auto') + '>AUTO</option>' +
          '<option value="on" ' + sel(s.touchControls, 'on') + '>ALWAYS ON</option><option value="off" ' + sel(s.touchControls, 'off') + '>OFF</option></select></label>' +
        '<label class="setting-row"><span><b>CONTROL HANDEDNESS</b><small>Swap movement and aiming sides</small></span>' +
          '<select data-setting="touchLayout"><option value="standard" ' + sel(s.touchLayout, 'standard') + '>STANDARD</option>' +
          '<option value="southpaw" ' + sel(s.touchLayout, 'southpaw') + '>LEFT-HANDED</option></select></label>' +
        controlSlider('MOVEMENT STICK SIZE', 'touchMoveSize', s.touchMoveSize) +
        controlSlider('AIM STICK SIZE', 'touchAimSize', s.touchAimSize) +
        controlSlider('ACTION BUTTON SIZE', 'touchButtonSize', s.touchButtonSize) +
        '<label class="setting-row"><span><b>CONTROL OPACITY</b><small>Make the overlay quieter or clearer</small></span>' +
          '<input type="range" min="0.35" max="1" step="0.05" value="' + s.touchOpacity + '" data-setting="touchOpacity"><output>' + Math.round(s.touchOpacity * 100) + '%</output></label>' +
        '</section>' + backButton('menu'), 'settings-screen');
    },

    renderArchive() {
      const countries = TP.COUNTRY_ORDER.map((id) => {
        const c = TP.COUNTRIES[id], missions = TP.missionsFor(id);
        return '<section class="archive-country"><header><span class="country-code">' + COUNTRY_CODE[id] + '</span><div><h2>' + esc(c.name) + '</h2>' +
          '<small>' + TP.save.countryProgress(id).done + ' / 3 MISSIONS COMPLETE</small></div></header><div class="archive-list">' +
          missions.map((m) => { const rec = TP.save.mission(m.id), h = TP.getHistory(m.id);
            return '<button data-archive="' + m.id + '" class="archive-entry ' + (rec.completed ? 'read' : '') + '"><time>' + esc(h.date) + '</time>' +
              '<strong>' + esc(h.title) + '</strong><span>' + esc(h.location) + '</span><small>' + (rec.completed ? 'FIELD REPORT UNLOCKED' : 'HISTORICAL BRIEFING') + '</small></button>';
          }).join('') + '</div></section>';
      }).join('');
      const intel = TP.save.data.intel.length;
      this.set(header('HISTORY ARCHIVE', 'Explore the factual context behind every operation. Complete missions and find field intel to build your archive.') +
        '<div class="archive-summary"><b>' + TP.save.data.xp.toLocaleString() + '</b><span>HISTORY XP</span><i></i><b>' + intel + ' / ' + Object.keys(TP.INTEL).length + '</b><span>INTEL FOUND</span></div>' +
        '<div class="archive-grid">' + countries + '</div>' + backButton('menu'), 'wide-screen archive-screen');
    },

    showIntel(id) {
      const intel = TP.getIntel(id);
      if (!intel || !this.modal) return;
      if (this.app.world) this.app.world.paused = true;
      this.modal.className = 'modal-root visible';
      this.modal.innerHTML = '<section class="intel-modal panel-card"><div class="intel-icon">' + intelGlyph(intel.type) + '</div>' +
        '<div class="eyebrow">HISTORICAL INTEL FOUND · ' + esc(intel.type.toUpperCase()) + '</div><h2>' + esc(intel.title) + '</h2>' +
        '<p>' + esc(intel.text) + '</p><button class="primary-button" id="collect-intel">COLLECT</button></section>';
      document.getElementById('collect-intel').addEventListener('click', () => {
        TP.audio.ui('select');
        this.modal.className = 'modal-root'; this.modal.innerHTML = '';
        if (this.app.world && this.app.state === 'playing') this.app.world.paused = false;
      });
    },

    handleClick(e) {
      const actionEl = e.target.closest('[data-action]');
      const countryEl = e.target.closest('[data-country]');
      const missionEl = e.target.closest('[data-mission]');
      const archiveEl = e.target.closest('[data-archive]');
      if (countryEl) { TP.audio.ui('select'); return this.app.chooseCountry(countryEl.dataset.country); }
      if (missionEl && !missionEl.disabled) { TP.audio.ui('select'); return this.app.startMission(missionEl.dataset.mission); }
      if (archiveEl) {
        this.app.mission = TP.getMission(archiveEl.dataset.archive);
        this.app.countryId = this.app.mission.country;
        this.contextFromArchive = true;
        TP.audio.ui('select');
        return this.app.setState('context');
      }
      if (!actionEl) return;
      TP.audio.unlock(); TP.audio.ui('select');
      const action = actionEl.dataset.action;
      if (action === 'countries' || action === 'missions' || action === 'menu' || action === 'howto' || action === 'settings' || action === 'archive') this.app.setState(action);
      else if (action === 'begin') this.app.beginCombat();
      else if (action === 'resume') this.app.setState('playing');
      else if (action === 'restart') this.app.restartMission();
      else if (action === 'quit') this.app.quitToMenu();
      else if (action === 'context') this.app.setState('context');
      else if (action === 'quiz') this.app.setState('quiz');
    },

    handleInput(e) {
      const setting = e.target.dataset.setting;
      if (!setting) return;
      let value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      if (e.target.type === 'range') value = Number(value);
      TP.save.data.settings[setting] = value;
      if (setting === 'master' || setting === 'sfx' || setting === 'music') TP.audio.setVolume(setting, value);
      if (setting.indexOf('touch') === 0 && TP.touch) {
        TP.touch.applySettings();
        const preview = this.root.querySelector('.touch-settings-preview');
        if (preview) preview.classList.toggle('southpaw', TP.save.data.settings.touchLayout === 'southpaw');
      }
      TP.save.save();
      const output = e.target.parentElement.querySelector('output');
      if (output) output.textContent = Math.round(value * 100) + '%';
    }
  };

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function button(text, action, cls) { return '<button class="' + (cls || 'menu-button') + '" data-action="' + action + '"><span>' + text + '</span></button>'; }
  function backButton(action, inline) { return button('BACK', action, 'back-button' + (inline ? ' inline' : '')); }
  function header(title, sub) { return '<header class="screen-heading"><div class="eyebrow">TURNING POINT · WAR FOR YOUR COUNTRY</div><h1>' + title + '</h1><p>' + sub + '</p></header>'; }
  function controlsTable() { return '<div class="controls-table">' + CONTROL_ROWS.map((r) => '<div><kbd>' + r[0] + '</kbd><span>' + r[1] + '</span></div>').join('') + '</div>'; }
  function stageObjectives(m) { const seen = {}; return m.objectives.filter((o) => { if (seen[o.stage]) return false; seen[o.stage] = true; return true; }); }
  function stat(label, value) { return '<div><small>' + label + '</small><strong>' + value + '</strong></div>'; }
  function historyRow(label, text) { return '<article class="history-row"><h3>' + label + '</h3><p>' + esc(text) + '</p></article>'; }
  function slider(label, key, value) { return '<label class="setting-row"><span><b>' + label + '</b><small>Current level</small></span><input type="range" min="0" max="1" step="0.05" value="' + value + '" data-setting="' + key + '"><output>' + Math.round(value * 100) + '%</output></label>'; }
  function controlSlider(label, key, value) { return '<label class="setting-row"><span><b>' + label + '</b><small>Adjust independently from the other controls</small></span><input type="range" min="0.7" max="1.45" step="0.05" value="' + value + '" data-setting="' + key + '"><output>' + Math.round(value * 100) + '%</output></label>'; }
  function sel(a, b) { return a === b ? 'selected' : ''; }
  function intelGlyph(type) { return { document: 'DOC', map: 'MAP', radio: 'RADIO', equipment: 'GEAR', photograph: 'PHOTO' }[type] || 'INTEL'; }

  TP.menu = Menu;
})(window);
