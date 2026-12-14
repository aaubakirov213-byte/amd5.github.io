/* ============================================================
   Game: state, input, waves, shop, loop, boot
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});

  const S = (G.St = {
    world: null,
    player: null,
    enemies: [],
    particles: [],
    decals: [],
    pickups: [],
    floaters: [],
    cam: { x: 1300, y: 1180 },
    view: { w: 1280, h: 720, dpr: 1, zoom: 1 },
    charId: 'leon',
    companionId: 'ada',
    companion: null,
    input: {
      keys: Object.create(null),
      mouse: { x: 640, y: 360, down: false, right: false },
    },
    gs: {
      mode: 'menu',
      time: 0,
      elapsed: 0,
      waveIndex: 0,
      waveLabel: '',
      objective: '',
      spawnQueue: [],
      spawnTimer: 0,
      waveTotal: 0,
      waveDone: false,
      roundEndTimer: 0,
      victoryTimer: 0,
      reachedWave: 1,
      shake: { t: 0, mag: 0 },
      hurtFlash: 0,
      muzzle: null,
      hitmark: 0,
      lowHpTick: 0,
      deathLine: '',
    },
  });

  G.mouseWorld = function () {
    const V = S.view;
    return {
      x: (S.input.mouse.x - V.w / 2) / V.zoom + S.cam.x,
      y: (S.input.mouse.y - V.h / 2) / V.zoom + S.cam.y,
    };
  };

  /* ---------------- layout ---------------- */
  function resize() {
    const V = S.view;
    V.w = Math.max(320, window.innerWidth);
    V.h = Math.max(240, window.innerHeight);
    V.dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.canvas.width = Math.floor(V.w * V.dpr);
    G.canvas.height = Math.floor(V.h * V.dpr);
    G.canvas.style.width = V.w + 'px';
    G.canvas.style.height = V.h + 'px';
    G.lightCanvas.width = G.canvas.width;
    G.lightCanvas.height = G.canvas.height;
    V.zoom = G.clamp(V.h / 620, 0.9, 1.85);
    if (V.w / V.zoom < 900) V.zoom = Math.max(0.6, V.w / 900);
    S.input.mouse.x = G.clamp(S.input.mouse.x, 0, V.w);
    S.input.mouse.y = G.clamp(S.input.mouse.y, 0, V.h);
  }

  function updateCamera(dt) {
    const p = S.player;
    if (!p) return;
    const mw = G.mouseWorld();
    const tx = p.x + G.clamp((mw.x - p.x) * 0.18, -210, 210);
    const ty = p.y + G.clamp((mw.y - p.y) * 0.18, -170, 170);
    const k = 1 - Math.pow(0.0008, dt);
    S.cam.x = G.lerp(S.cam.x, tx, k);
    S.cam.y = G.lerp(S.cam.y, ty, k);
    const V = S.view;
    const vw = V.w / V.zoom;
    const vh = V.h / V.zoom;
    if (vw >= S.world.W) S.cam.x = S.world.W / 2;
    else S.cam.x = G.clamp(S.cam.x, vw / 2, S.world.W - vw / 2);
    if (vh >= S.world.H) S.cam.y = S.world.H / 2;
    else S.cam.y = G.clamp(S.cam.y, vh / 2, S.world.H - vh / 2);
  }

  /* ---------------- flow ---------------- */
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function startWave(i) {
    const g = S.gs;
    g.waveIndex = i;
    g.reachedWave = Math.max(g.reachedWave, i + 1);
    g.waveDone = false;
    g.roundEndTimer = 0;
    g.victoryTimer = 0;

    const def = G.WAVES[i];
    g.waveLabel = `РАУНД ${i + 1} / ${G.TOTAL_WAVES}`;
    const q = [];
    let boss = false;
    for (const pair of def.queue) {
      const type = pair[0];
      const n = pair[1];
      if (type === 'boss') { boss = true; continue; }
      for (let k = 0; k < n; k++) q.push(type);
    }
    shuffle(q);
    if (boss) q.push('boss');

    g.spawnQueue = q;
    g.waveTotal = q.length;
    g.spawnTimer = 2.2;
    g.objective = `Осталось: ${q.length}`;
    G.ui.banner(def.name, def.sub, 2400);
  }

  function startGame() {
    G.audio.init();
    G.audio.resume();
    G.audio.startAmbient();

    S.enemies.length = 0;
    S.particles.length = 0;
    S.decals.length = 0;
    S.pickups.length = 0;
    S.floaters.length = 0;
    S.player = G.P.create(S.charId);
    S.companion = S.companionId && S.companionId !== 'none'
      ? G.companion.create(S.companionId)
      : null;

    const g = S.gs;
    g.mode = 'playing';
    g.time = 0;
    g.elapsed = 0;
    g.waveIndex = 0;
    g.waveLabel = '';
    g.objective = '';
    g.spawnQueue = [];
    g.spawnTimer = 0;
    g.waveTotal = 0;
    g.waveDone = false;
    g.roundEndTimer = 0;
    g.victoryTimer = 0;
    g.reachedWave = 1;
    g.shake = { t: 0, mag: 0 };
    g.hurtFlash = 0;
    g.muzzle = null;
    g.hitmark = 0;
    g.lowHpTick = 0;
    g.deathLine = '';

    S.cam.x = S.player.x;
    S.cam.y = S.player.y;
    S.input.mouse.down = false;
    S.input.mouse.right = false;

    G.ui.cache = {};
    G.ui.setHudVisible(true);
    if (G.ui.el.compHud) G.ui.el.compHud.classList.toggle('hidden', !S.companion);
    G.ui.showScreen(null);
    G.ui.log('Глава 1: деревня');
    G.ui.setCharacter(S.charId);
    startWave(0);
  }

  function selectCharacter(id) {
    if (!G.CHARACTERS[id]) return;
    S.charId = id;
    try {
      localStorage.setItem('re4like_char', id);
    } catch (e) { /* noop */ }
    G.audio.init();
    G.audio.resume();
    G.audio.uiClick();
    G.ui.setCharacter(id);
    normalizeCompanion();
  }

  function normalizeCompanion() {
    const pool = G.CHAR_ORDER.filter((id) => id !== S.charId);
    if (S.companionId !== 'none' && pool.indexOf(S.companionId) === -1) {
      S.companionId = pool[0] || 'none';
      try {
        localStorage.setItem('re4like_comp', S.companionId);
      } catch (e) { /* noop */ }
    }
    G.ui.setCompanion(S.companionId);
  }

  function selectCompanion(id) {
    if (id !== 'none' && !G.CHARACTERS[id]) return;
    if (id === S.charId) return;
    S.companionId = id;
    try {
      localStorage.setItem('re4like_comp', id);
    } catch (e) { /* noop */ }
    G.audio.init();
    G.audio.resume();
    G.audio.uiClick();
    G.ui.setCompanion(id);
  }

  function restart() {
    startGame();
  }

  function toMenu() {
    G.audio.chainsawOff();
    const g = S.gs;
    g.mode = 'menu';
    S.enemies.length = 0;
    S.particles.length = 0;
    S.decals.length = 0;
    S.pickups.length = 0;
    S.floaters.length = 0;
    S.player = G.P.create(S.charId);
    S.companion = null;
    S.cam.x = S.player.x;
    S.cam.y = S.player.y;
    G.ui.setHudVisible(false);
    G.ui.showScreen('menu');
    G.ui.setCharacter(S.charId);
    G.ui.updateRecord();
    G.ui.cache = {};
  }

  function togglePause() {
    const g = S.gs;
    if (g.mode === 'playing') {
      g.mode = 'paused';
      S.input.mouse.down = false;
      G.audio.chainsawOff();
      G.ui.setHudVisible(false);
      G.ui.showScreen('pause');
    } else if (g.mode === 'paused') {
      resume();
    }
  }

  function resume() {
    const g = S.gs;
    if (g.mode !== 'paused') return;
    g.mode = 'playing';
    G.ui.showScreen(null);
    G.ui.setHudVisible(true);
  }

  function renderInventory() {
    G.ui.renderInventory(S.player, (id) => {
      G.P.switchWeapon(id);
      renderInventory();
    });
  }

  function toggleInventory() {
    const g = S.gs;
    if (g.mode === 'playing') {
      g.mode = 'inventory';
      S.input.mouse.down = false;
      G.ui.setHudVisible(false);
      G.ui.showScreen('inventory');
      renderInventory();
    } else if (g.mode === 'inventory') {
      closeInventory();
    }
  }

  function closeInventory() {
    const g = S.gs;
    if (g.mode !== 'inventory') return;
    g.mode = 'playing';
    G.ui.showScreen(null);
    G.ui.setHudVisible(true);
  }

  /* ---------------- shop ---------------- */
  function renderShop() {
    G.ui.renderShop(G.getShopItems(S.player), S.player.money, buyShopItem);
  }

  function buyShopItem(i) {
    const items = G.getShopItems(S.player);
    const it = items[i];
    if (!it) return;
    if (!it.can() || S.player.money < it.price) {
      G.audio.deny();
      return;
    }
    S.player.money -= it.price;
    it.buy();
    G.audio.buy();
    renderShop();
    G.ui.sync(S.player, S.gs);
  }

  function openShop() {
    const g = S.gs;
    g.mode = 'shop';
    S.input.mouse.down = false;
    G.audio.chainsawOff();
    G.ui.setHudVisible(false);
    G.ui.showScreen('shop');
    renderShop();
  }

  function leaveShop() {
    const g = S.gs;
    G.ui.showScreen(null);
    G.ui.setHudVisible(true);
    g.mode = 'playing';
    startWave(g.waveIndex + 1);
  }

  function showVictory() {
    const g = S.gs;
    g.mode = 'victory';
    G.audio.chainsawOff();
    G.P.saveRecord(true);
    G.ui.setHudVisible(false);
    G.ui.showVictory(S.player, g);
  }

  /* ---------------- waves ---------------- */
  function pickSpawn() {
    const p = S.player;
    const cands = [];
    for (const pt of S.world.spawnPoints) {
      if (G.dist(pt.x, pt.y, p.x, p.y) < 620) continue;
      if (!G.isFree(pt.x, pt.y, 30, S.world.solids)) continue;
      cands.push(pt);
    }
    if (cands.length) return cands[Math.floor(Math.random() * cands.length)];

    let best = S.world.spawnPoints[0];
    let bd = -1;
    for (const pt of S.world.spawnPoints) {
      const d = G.dist(pt.x, pt.y, p.x, p.y);
      if (d > bd && G.isFree(pt.x, pt.y, 30, S.world.solids)) {
        bd = d;
        best = pt;
      }
    }
    return best;
  }

  function updateSpawns(dt) {
    const g = S.gs;
    if (!g.spawnQueue.length) return;
    let alive = 0;
    for (const e of S.enemies) if (!e.dead) alive++;
    if (alive >= 8) return;
    g.spawnTimer -= dt;
    if (g.spawnTimer > 0) return;
    g.spawnTimer = 1.1 + Math.random() * 0.8;
    const type = g.spawnQueue.shift();
    const pt = pickSpawn();
    if (!pt) return;
    G.enemies.spawn(type, pt.x + G.rand(-18, 18), pt.y + G.rand(-18, 18));
  }

  function updateObjectives(dt) {
    const g = S.gs;
    let alive = 0;
    for (const e of S.enemies) if (!e.dead) alive++;
    const remaining = alive + g.spawnQueue.length;

    if (g.roundEndTimer > 0) g.objective = 'Деревня затихла...';
    else if (g.victoryTimer > 0) g.objective = '...';
    else g.objective = `Осталось: ${remaining}`;

    if (g.waveDone || remaining > 0) return;
    g.waveDone = true;
    const bonus = 250 + g.waveIndex * 130;
    S.player.money += bonus;
    S.player.moneyEarned += bonus;
    G.ui.log(`Зачищено: +${bonus} ₧`);
    G.audio.buy();

    if (g.waveIndex >= G.TOTAL_WAVES - 1) g.victoryTimer = 2.4;
    else g.roundEndTimer = 2.0;
  }

  /* ---------------- update ---------------- */
  function update(dt) {
    const g = S.gs;
    if (g.mode !== 'playing') return;
    g.time += dt;
    g.elapsed += dt;

    G.P.update(dt);
    if (g.mode !== 'playing') return;

    G.companion.update(dt);
    if (g.mode !== 'playing') return;

    G.enemies.update(dt);
    if (g.mode !== 'playing') return;

    updateSpawns(dt);
    G.fx.updatePickups(dt);
    G.fx.update(dt);
    updateCamera(dt);
    updateObjectives(dt);
    G.ui.sync(S.player, g);

    if (G.enemies.bossAlive()) G.audio.chainsawOn();
    else G.audio.chainsawOff();

    if (g.roundEndTimer > 0) {
      g.roundEndTimer -= dt;
      if (g.roundEndTimer <= 0) { openShop(); return; }
    }
    if (g.victoryTimer > 0) {
      g.victoryTimer -= dt;
      if (g.victoryTimer <= 0) { showVictory(); }
    }
  }

  /* ---------------- input ---------------- */
  function bindInput() {
    const inp = S.input;
    const blocked = ['Space', 'Tab', 'KeyR', 'KeyQ', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'KeyM', 'Escape', 'KeyP'];

    window.addEventListener('keydown', (e) => {
      if (blocked.indexOf(e.code) !== -1) e.preventDefault();
      inp.keys[e.code] = true;
      if (e.repeat) return;

      const g = S.gs;
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (g.mode === 'playing' || g.mode === 'paused') togglePause();
        else if (g.mode === 'inventory') closeInventory();
        else if (g.mode === 'gameover' || g.mode === 'victory') toMenu();
        return;
      }
      if (e.code === 'Tab') {
        if (g.mode === 'playing' || g.mode === 'inventory') toggleInventory();
        return;
      }
      if (e.code === 'KeyM') {
        const muted = G.audio.toggleMute();
        G.ui.log(muted ? 'Звук выключен' : 'Звук включён');
        return;
      }
      if (g.mode !== 'playing') return;
      if (e.code === 'KeyR') G.P.startReload();
      else if (e.code === 'KeyQ') G.P.useHerb();
      else if (e.code === 'KeyF') G.companion.toggleStance();
      else if (e.code === 'Space') G.P.kick();
      else {
        const dm = /^Digit([1-9])$/.exec(e.code);
        if (dm) {
          const id = G.WEAPON_ORDER[+dm[1] - 1];
          if (id) G.P.switchWeapon(id);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      inp.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      inp.mouse.x = e.clientX;
      inp.mouse.y = e.clientY;
    });

    const pointerDown = (e) => {
      const t = e.target;
      if (t && t.closest && t.closest('button, a, input, select, textarea, .screen.active')) return;
      G.audio.init();
      G.audio.resume();
      if (G.audio.ctx && G.audio.ctx.state === 'running') G.audio.startAmbient();
      if (e.button === 0) inp.mouse.down = true;
      if (e.button === 2) inp.mouse.right = true;
    };

    // слушаем окно, а не только canvas: клик не должен теряться из-за оверлеев
    window.addEventListener('mousedown', pointerDown);

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) inp.mouse.down = false;
      if (e.button === 2) inp.mouse.right = false;
    });

    window.addEventListener('contextmenu', (e) => {
      if (!document.querySelector('.screen.active')) e.preventDefault();
    });

    // если окно потеряло фокус (Alt+Tab, отпустили кнопку вне окна) — не «залипаем»
    window.addEventListener('blur', () => {
      inp.keys = Object.create(null);
      inp.mouse.down = false;
      inp.mouse.right = false;
      if (document.hidden && S.gs.mode === 'playing') togglePause();
    });

    // свернули вкладку — ставим игру на паузу
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && S.gs.mode === 'playing') togglePause();
    });
  }

  /* ---------------- loop ---------------- */
  let last = 0;

  function loop(now) {
    requestAnimationFrame(loop);
    if (!last) last = now;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;

    if (S.gs.mode === 'playing') update(dt);
    else {
      S.input.mouse.down = false;
      S.input.mouse.right = false;
      G.fx.update(Math.min(dt, 0.033));
    }

    G.render(now);
  }

  /* ---------------- boot ---------------- */
  function boot() {
    G.canvas = document.getElementById('game');
    G.ctx = G.canvas.getContext('2d');
    G.lightCanvas = document.createElement('canvas');
    G.lightCtx = G.lightCanvas.getContext('2d');

    try {
      const saved = localStorage.getItem('re4like_char');
      if (saved && G.CHARACTERS[saved]) S.charId = saved;
      const savedComp = localStorage.getItem('re4like_comp');
      if (savedComp === 'none' || (savedComp && G.CHARACTERS[savedComp])) {
        S.companionId = savedComp;
      }
    } catch (e) { /* noop */ }

    S.world = G.buildWorld();
    S.player = G.P.create(S.charId);
    S.cam.x = S.player.x;
    S.cam.y = S.player.y;

    resize();
    window.addEventListener('resize', resize);

    G.ui.init({
      startGame,
      restart,
      resume,
      toMenu,
      leaveShop,
      closeInventory,
      selectCharacter,
      selectCompanion,
    });
    G.ui.setCharacter(S.charId);
    normalizeCompanion();

    bindInput();
    G.ui.setHudVisible(false);
    G.ui.showScreen('menu');
    G.ui.updateRecord();

    G.game = {
      startGame,
      restart,
      toMenu,
      leaveShop,
      resume,
      togglePause,
      toggleInventory,
      startWave,
      openShop,
      selectCharacter,
      selectCompanion,
      state: S,
    };

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
