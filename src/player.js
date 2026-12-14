/* ============================================================
   Player: movement, shooting, reload, kick, herbs, death
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const TAU = Math.PI * 2;
  const P = (G.P = {});

  P.create = function (charId) {
    const ch = G.CHARACTERS[charId] || G.CHARACTERS.leon;
    const weapons = {};
    const up = {};
    for (const id of G.WEAPON_ORDER) {
      const def = G.WEAPONS[id];
      weapons[id] = {
        owned: id === 'handgun',
        mag: id === 'handgun' ? def.mag : 0,
        magSize: def.mag,
        reserve: id === 'handgun' ? def.startReserve : 0,
        reloadTime: def.reload,
      };
      up[id] = 0;
    }
    up.health = 0;
    up.stam = 0;

    return {
      x: 1300, y: 1180, r: 14,
      charId: ch.id, charName: ch.name, charRole: ch.role,
      pal: ch.pal, perks: ch.perks || {},
      aim: 0, walk: 0, walking: false,
      hp: ch.hp, maxHp: ch.hp,
      stamina: ch.stamina, maxStamina: ch.stamina,
      speed: ch.speed, runSpeed: ch.runSpeed,
      running: false, aiming: false,
      weapons,
      current: 'handgun',
      herbs: 3,
      reloading: 0, fireCd: 0, kickCd: 0, invuln: 0, flash: 0, muzzle: 0,
      money: 0, moneyEarned: 0,
      kills: 0, headshots: 0, shotsFired: 0, shotsHit: 0, damageTaken: 0,
      up,
    };
  };

  P.muzzlePos = function () {
    const p = G.St.player;
    const w = G.WEAPONS[p.current];
    const off = (w && w.muzzle) || 41;
    return {
      x: p.x + Math.cos(p.aim) * off,
      y: p.y + Math.sin(p.aim) * off,
    };
  };

  /* ---------------- update ---------------- */
  P.update = function (dt) {
    const S = G.St;
    const p = S.player;
    const gs = S.gs;
    const inp = S.input;

    p.invuln = Math.max(0, p.invuln - dt);
    p.fireCd = Math.max(0, p.fireCd - dt);
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.muzzle = Math.max(0, p.muzzle - dt * 10);

    const mw = G.mouseWorld();
    p.aim = Math.atan2(mw.y - p.y, mw.x - p.x);
    p.aiming = inp.mouse.right;

    let ix = 0;
    let iy = 0;
    const k = inp.keys;
    if (k['KeyW'] || k['ArrowUp']) iy -= 1;
    if (k['KeyS'] || k['ArrowDown']) iy += 1;
    if (k['KeyA'] || k['ArrowLeft']) ix -= 1;
    if (k['KeyD'] || k['ArrowRight']) ix += 1;
    const len = Math.hypot(ix, iy);
    if (len > 0) { ix /= len; iy /= len; }

    const wantRun = !!(k['ShiftLeft'] || k['ShiftRight']) && len > 0 && !p.aiming;
    p.running = wantRun && p.stamina > 1;
    let spd = p.running ? p.runSpeed : p.speed;
    if (p.aiming) spd *= 0.56;
    if (p.reloading > 0) spd *= 0.85;

    p.walking = len > 0;
    if (p.walking) p.walk += dt * (p.running ? 15 : 9);

    G.moveEntity(p, ix * spd * dt, iy * spd * dt, S.world.solids, S.world.W, S.world.H);

    if (p.running) p.stamina = Math.max(0, p.stamina - 27 * dt);
    else p.stamina = Math.min(p.maxStamina, p.stamina + 17 * dt);

    if (p.reloading > 0) {
      p.reloading -= dt;
      if (p.reloading <= 0) {
        p.reloading = 0;
        P.finishReload();
      }
    }

    if (inp.mouse.down) P.tryFire();

    if (p.hp > 0 && p.hp / p.maxHp < 0.3) {
      gs.lowHpTick -= dt;
      if (gs.lowHpTick <= 0) {
        gs.lowHpTick = 1.05;
        G.audio.heartbeat();
      }
    } else {
      gs.lowHpTick = 0;
    }
  };

  /* ---------------- shooting ---------------- */
  P.tryFire = function () {
    const S = G.St;
    const p = S.player;
    const gs = S.gs;
    if (gs.mode !== 'playing' || !p || p.hp <= 0) return;

    const w = G.WEAPONS[p.current];
    const st = p.weapons[p.current];
    if (!st.owned || p.reloading > 0 || p.fireCd > 0) return;

    if (st.mag <= 0) {
      if (st.reserve > 0) P.startReload();
      else {
        G.audio.dryFire();
        p.fireCd = 0.32;
      }
      return;
    }

    st.mag -= 1;
    p.fireCd = w.fireDelay;
    p.shotsFired += 1;
    p.muzzle = 1;

    const aim = p.aim;
    const m = P.muzzlePos();
    const spread = w.spread
      * (p.aiming ? 0.3 : 1)
      * (p.running ? 1.6 : 1)
      * (p.perks.spread || 1);

    let anyHit = false;
    for (let i = 0; i < w.pellets; i++) {
      const ang = aim + G.rand(-spread, spread);
      const res = P.castRay(m.x, m.y, ang, w);
      if (w.splash) {
        if (P.explode(res.x, res.y, w, ang) > 0) anyHit = true;
      } else if (res.hit) anyHit = true;
      S.particles.push({
        type: 'tracer', x: m.x, y: m.y, x2: res.x, y2: res.y,
        life: 0.055, max: 0.055,
      });
    }
    if (anyHit) {
      p.shotsHit += 1;
      gs.hitmark = 0.14;
    }

    G.audio.shot(w.sound);
    G.fx.spawnMuzzle(m.x, m.y, aim, w);
    G.fx.shake(0.16 + w.shake * 0.008, w.shake);
    gs.muzzle = { x: m.x, y: m.y, t: 1 };

    if (st.mag === 0 && st.reserve > 0) P.startReload();
  };

  P.castRay = function (ox, oy, ang, w) {
    const S = G.St;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let wallT = w.range;
    let wallObj = null;

    for (const o of S.world.solids) {
      if (o.pass) continue;
      const t = G.rayRect(ox, oy, dx, dy, o.x, o.y, o.w, o.h);
      if (t < wallT) { wallT = t; wallObj = o; }
    }

    const hits = [];
    for (const e of S.enemies) {
      if (e.dead) continue;
      const hf = e.r * 0.53;
      const hs = -e.r * 0.23;
      const hx = e.x + Math.cos(e.facing) * hf + Math.cos(e.facing + Math.PI / 2) * hs;
      const hy = e.y + Math.sin(e.facing) * hf + Math.sin(e.facing + Math.PI / 2) * hs;
      const tHead = G.rayCircle(ox, oy, dx, dy, hx, hy, e.r * 0.32);
      const tBody = G.rayCircle(ox, oy, dx, dy, e.x, e.y, e.r);
      let best = null;
      if (tBody < wallT) best = { e, t: tBody, head: false };
      if (tHead < wallT) best = { e, t: tHead, head: true };
      if (best) hits.push(best);
    }
    hits.sort((a, b) => a.t - b.t);

    const p = S.player;

    // explosive weapons don't deal direct damage: the shell explodes at impact
    if (w.splash) {
      let t = Math.min(wallT, w.range);
      const direct = hits.length && hits[0].t <= wallT && hits[0].t <= w.range ? hits[0] : null;
      if (direct && direct.t < t) t = direct.t;
      return { hit: !!direct, x: ox + dx * t, y: oy + dy * t };
    }

    const upgrade = p.up[w.id] || 0;
    const base = (w.dmg + (w.dmgUp || 0) * upgrade) * (p.perks.dmg || 1);
    const maxTargets = 1 + (w.pierce || 0);

    let endT = Math.min(wallT, w.range);
    let hit = false;
    let count = 0;

    for (const h of hits) {
      if (count >= maxTargets) break;
      if (h.t > wallT) continue;
      const fall = w.falloff ? G.clamp(1 - (h.t / w.range) * 0.62, 0.42, 1) : 1;
      const crit = h.head ? w.crit + (p.perks.crit || 0) : 1;
      const dmg = base * fall * crit;
      G.enemies.damage(h.e, dmg, { head: h.head, angle: ang, knock: w.knock });
      hit = true;
      count += 1;
      if (h.t < endT) endT = h.t;
      const ix = ox + dx * h.t;
      const iy = oy + dy * h.t;
      G.fx.spawnBlood(ix, iy, ang, h.head ? 15 : 7, h.head);
    }

    if (!hit && wallT < w.range) {
      const ix = ox + dx * wallT;
      const iy = oy + dy * wallT;
      G.fx.spawnImpact(ix, iy, ang);
      if (wallObj && wallObj.kind === 'crate' && wallObj.hp > 0) {
        G.damageCrate(wallObj, base * 0.85);
      }
    }

    return { hit, x: ox + dx * endT, y: oy + dy * endT };
  };

  P.explode = function (x, y, w, ang) {
    const S = G.St;
    const p = S.player;
    const up = p.up[w.id] || 0;
    const base = (w.dmg + (w.dmgUp || 0) * up) * (p.perks.dmg || 1);
    const radius = (w.splash && w.splash.radius) || 120;
    let hits = 0;

    for (const e of S.enemies) {
      if (e.dead) continue;
      const d = Math.max(0, G.dist(e.x, e.y, x, y) - e.r * 0.6);
      if (d > radius) continue;
      const fall = G.clamp(1 - (d / radius) * 0.58, 0.35, 1);
      const a = Math.atan2(e.y - y, e.x - x);
      G.enemies.damage(e, base * fall, {
        head: false, angle: a, knock: (w.splash.knock || 600) * fall,
      });
      hits += 1;
    }

    const solids = S.world.solids;
    for (let i = solids.length - 1; i >= 0; i--) {
      const o = solids[i];
      if (o.kind !== 'crate' || !(o.hp > 0)) continue;
      const d = G.dist(o.x + o.w / 2, o.y + o.h / 2, x, y);
      const reach = radius + o.w * 0.4;
      if (d > reach) continue;
      G.damageCrate(o, base * G.clamp(1 - d / reach, 0.3, 1));
    }

    G.fx.spawnExplosion(x, y, radius);
    G.audio.explosion();
    G.fx.shake(0.34, 13);
    G.fx.addFloater(x, y - 26, 'БУМ', '#ffb56b', 16);
    return hits;
  };

  /* ---------------- reload / weapons ---------------- */
  P.startReload = function () {
    const p = G.St.player;
    const w = G.WEAPONS[p.current];
    const st = p.weapons[p.current];
    if (!st.owned || p.reloading > 0 || st.mag >= st.magSize || st.reserve <= 0) return;
    p.reloading = w.reload * (p.perks.reload || 1);
    st.reloadTime = p.reloading;
    G.audio.reload();
  };

  P.finishReload = function () {
    const p = G.St.player;
    const st = p.weapons[p.current];
    const need = st.magSize - st.mag;
    const take = Math.min(need, st.reserve);
    st.mag += take;
    st.reserve -= take;
  };

  P.switchWeapon = function (id) {
    const p = G.St.player;
    if (!p.weapons[id].owned) {
      G.audio.deny();
      G.ui.log('Оружие не куплено', true);
      return;
    }
    if (p.current === id) return;
    p.current = id;
    p.reloading = 0;
    p.fireCd = Math.max(p.fireCd, 0.15);
    G.audio.uiClick();
  };

  /* ---------------- herbs / kick ---------------- */
  P.useHerb = function () {
    const p = G.St.player;
    if (p.herbs <= 0) {
      G.audio.deny();
      G.ui.log('Нет трав', true);
      return;
    }
    if (p.hp >= p.maxHp) {
      G.ui.log('Здоровье и так полное');
      return;
    }
    p.herbs -= 1;
    const heal = G.HERB_HEAL + (p.perks.herb || 0);
    p.hp = Math.min(p.maxHp, p.hp + heal);
    G.audio.pickup();
    G.fx.addFloater(p.x, p.y - 32, `+${heal} HP`, '#9be07a', 15);
  };

  P.kick = function () {
    const p = G.St.player;
    if (p.kickCd > 0) return;
    if (p.stamina < 20) {
      G.audio.deny();
      return;
    }
    p.stamina -= 20;
    p.kickCd = 0.95;
    G.audio.kick();
    G.fx.shake(0.18, 6);
    G.fx.spawnRing(p.x + Math.cos(p.aim) * 26, p.y + Math.sin(p.aim) * 26, 24);

    const kickReach = 102 * (p.perks.kickRadius || 1);
    const kickDmg = 28 * (p.perks.kick || 1);

    for (const e of G.St.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > kickReach + e.r) continue;
      const a = Math.atan2(dy, dx);
      let diff = Math.abs((((a - p.aim + Math.PI) % TAU) + TAU) % TAU - Math.PI);
      if (diff > 1.15) continue;
      G.enemies.damage(e, kickDmg, { head: false, angle: a, knock: 560 });
      e.stagger = Math.max(e.stagger, 0.75);
      if (e.mode === 'windup') {
        e.mode = 'chase';
        e.timer = 0;
      }
    }
  };

  /* ---------------- damage / death ---------------- */
  P.damage = function (amount) {
    const S = G.St;
    const p = S.player;
    const gs = S.gs;
    if (gs.mode !== 'playing' || !p || p.invuln > 0 || p.hp <= 0) return;
    p.hp -= amount;
    p.damageTaken += amount;
    p.invuln = 0.85;
    p.flash = 0.25;
    gs.hurtFlash = 1;
    G.fx.shake(0.35, 11);
    G.audio.hurt();
    G.fx.spawnBlood(p.x, p.y, Math.random() * TAU, 10, false);
    if (p.hp <= 0) {
      p.hp = 0;
      P.die();
    }
  };

  P.die = function () {
    const S = G.St;
    const gs = S.gs;
    gs.mode = 'gameover';
    G.audio.death();
    G.audio.chainsawOff();
    P.saveRecord(false);
    const sawAlive = S.enemies.some((e) => e.cfg.boss && !e.dead);
    const lines = sawAlive || gs.waveIndex >= G.TOTAL_WAVES - 1
      ? [
        'Ты слышал цепную пилу до самого конца.',
        'Доктор Сальвадор остался доволен.',
        'Колокол так и не прозвучал.',
      ]
      : [
        'Деревня забрала ещё одного чужака.',
        'Патроны закончились раньше, чем люди.',
        'Они не остановятся. И ты тоже не смог.',
        'Фонарь погас в самой чаще.',
      ];
    gs.deathLine = lines[Math.floor(Math.random() * lines.length)];
    G.ui.showGameOver(S.player, gs);
    G.ui.setHudVisible(false);
  };

  P.saveRecord = function (win) {
    const S = G.St;
    const gs = S.gs;
    const p = S.player;
    const cand = {
      win: !!win,
      wave: win ? G.TOTAL_WAVES : gs.reachedWave,
      kills: p.kills,
      time: Math.round(gs.elapsed),
    };
    let best = null;
    try {
      best = JSON.parse(localStorage.getItem('re4like_best') || 'null');
    } catch (e) {
      best = null;
    }
    let better = !best;
    if (best && !better) {
      if (cand.win && !best.win) better = true;
      else if (cand.win && best.win) {
        if (cand.time < (best.time || Infinity)) better = true;
      } else if (!cand.win && !best.win) {
        if (cand.wave > (best.wave || 0) ||
          (cand.wave === (best.wave || 0) && cand.kills > (best.kills || 0))) {
          better = true;
        }
      }
    }
    if (better) {
      try {
        localStorage.setItem('re4like_best', JSON.stringify(cand));
      } catch (e) { /* noop */ }
      G.ui.updateRecord();
    }
  };

  /* ---------------- aiming helpers ---------------- */
  P.laser = function () {
    const S = G.St;
    const p = S.player;
    if (!p) return null;
    const w = G.WEAPONS[p.current];
    const m = P.muzzlePos();
    const dx = Math.cos(p.aim);
    const dy = Math.sin(p.aim);
    let best = w.range;
    for (const o of S.world.solids) {
      if (o.pass) continue;
      const t = G.rayRect(m.x, m.y, dx, dy, o.x, o.y, o.w, o.h);
      if (t < best) best = t;
    }
    for (const e of S.enemies) {
      if (e.dead) continue;
      const t = G.rayCircle(m.x, m.y, dx, dy, e.x, e.y, e.r);
      if (t < best) best = t;
    }
    return { x: m.x + dx * best, y: m.y + dy * best };
  };
})();
