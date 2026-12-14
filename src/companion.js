/* ============================================================
   Companion: friendly AI, follows the player, shoots enemies,
   can be downed, revived (hold E), or ordered to hold (F).
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const TAU = Math.PI * 2;
  const C = (G.companion = {});

  C.create = function (id) {
    const ch = G.CHARACTERS[id] || G.CHARACTERS.ada;
    const cfg = G.COMPANION_CFG[ch.id] || G.COMPANION_CFG.ada;
    const S = G.St;
    const p = S.player;
    const x = (p ? p.x : 1300) - 66;
    const y = (p ? p.y : 1180) + 36;

    return {
      isCompanion: true,
      charId: ch.id, charName: ch.name, charRole: ch.role,
      pal: ch.pal, accent: ch.accent,
      x, y, r: 13,
      hp: cfg.hp, maxHp: cfg.hp, upArmor: 0,
      speed: cfg.speed, followDist: cfg.follow,
      weapon: cfg.weapon, cfg,
      aim: 0, walking: false, walk: 0,
      fireCd: G.rand(0.5, 1.1), reloading: 0,
      mag: cfg.mag, magSize: cfg.mag,
      muzzle: 0, flash: 0, invuln: 1.2,
      down: false, downTimer: 0, revive: 0,
      stance: 'follow', anchor: { x, y },
      target: null,
      regenDelay: 0,
      strafe: Math.random() < 0.5 ? -1 : 1,
      strafeT: G.rand(1.4, 3.2),
      shots: 0, hits: 0,
    };
  };

  C.angleDiff = function (a, b) {
    return Math.abs((((a - b + Math.PI) % TAU) + TAU) % TAU - Math.PI);
  };

  C.clear = function (sx, sy, tx, ty) {
    const len = Math.hypot(tx - sx, ty - sy);
    if (len < 1) return true;
    const dx = (tx - sx) / len;
    const dy = (ty - sy) / len;
    for (const o of G.St.world.solids) {
      if (o.pass) continue;
      if (G.rayRect(sx, sy, dx, dy, o.x, o.y, o.w, o.h) < len - 4) return false;
    }
    return true;
  };

  C.findTarget = function (c) {
    const S = G.St;
    let best = null;
    let bestScore = Infinity;
    for (const e of S.enemies) {
      if (e.dead) continue;
      const d = G.dist(c.x, c.y, e.x, e.y);
      if (d > 560) continue;
      if (!C.clear(c.x, c.y, e.x, e.y)) continue;
      const score = d - (e === c.target ? 60 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = e;
      }
    }
    return best;
  };

  C.update = function (dt) {
    const S = G.St;
    const c = S.companion;
    const p = S.player;
    if (!c || !p || S.gs.mode !== 'playing') return;

    c.flash = Math.max(0, c.flash - dt);
    c.muzzle = Math.max(0, c.muzzle - dt * 12);
    c.invuln = Math.max(0, c.invuln - dt);
    c.regenDelay = Math.max(0, c.regenDelay - dt);

    if (c.down) {
      C.updateDown(c, p, dt);
      return;
    }

    c.strafeT -= dt;
    if (c.strafeT <= 0) {
      c.strafe = -c.strafe;
      c.strafeT = G.rand(1.4, 3.2);
    }

    c.target = C.findTarget(c);

    let want = c.aim;
    if (c.target) {
      want = Math.atan2(c.target.y - c.y, c.target.x - c.x);
    } else if (p.walking) {
      want = p.aim;
    }
    c.aim = G.angleLerp(c.aim, want, Math.min(1, dt * 8));

    C.move(c, p, dt);

    // don't stand inside the player
    const pdx = p.x - c.x;
    const pdy = p.y - c.y;
    const pd = Math.hypot(pdx, pdy) || 1;
    const minD = c.r + p.r + 2;
    if (pd < minD) {
      c.x -= (pdx / pd) * (minD - pd) * 0.5;
      c.y -= (pdy / pd) * (minD - pd) * 0.5;
    }

    C.combat(c, dt);

    // slow out-of-combat regeneration
    if (c.regenDelay <= 0 && c.hp < c.maxHp) {
      c.hp = Math.min(c.maxHp, c.hp + 2.2 * dt);
    }
  };

  C.move = function (c, p, dt) {
    const S = G.St;
    const solids = S.world.solids;
    const W = S.world.W;
    const H = S.world.H;

    let mx = 0;
    let my = 0;

    const pdx = p.x - c.x;
    const pdy = p.y - c.y;
    const pd = Math.hypot(pdx, pdy) || 1;

    if (c.stance === 'hold') {
      const adx = c.anchor.x - c.x;
      const ady = c.anchor.y - c.y;
      const ad = Math.hypot(adx, ady);
      if (ad > 54) {
        mx += adx / ad;
        my += ady / ad;
      }
    } else if (pd > 170) {
      mx += (pdx / pd) * 1.25;
      my += (pdy / pd) * 1.25;
    } else if (pd < 68) {
      mx -= pdx / pd;
      my -= pdy / pd;
    }

    if (c.target) {
      const tdx = c.target.x - c.x;
      const tdy = c.target.y - c.y;
      const td = Math.hypot(tdx, tdy) || 1;

      if (td < 145) {
        mx += (c.x - c.target.x) / td * 1.5;
        my += (c.y - c.target.y) / td * 1.5;
      } else if (td > 360 && pd < 260) {
        mx += (tdx / td) * 0.75;
        my += (tdy / td) * 0.75;
      } else {
        mx += (-tdy / td) * 0.42 * c.strafe;
        my += (tdx / td) * 0.42 * c.strafe;
      }
    }

    // avoid walking into enemies
    for (const e of S.enemies) {
      if (e.dead) continue;
      const dx = c.x - e.x;
      const dy = c.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const rr = c.r + e.r + 12;
      if (d < rr) {
        mx += (dx / d) * 1.6;
        my += (dy / d) * 1.6;
      }
    }

    const len = Math.hypot(mx, my);
    if (len > 0.01) {
      const sp = c.speed * (c.target ? 0.92 : 1);
      G.moveEntity(c, (mx / len) * sp * dt, (my / len) * sp * dt, solids, W, H);
      c.walking = true;
      c.walk += dt * 9;
    } else {
      c.walking = false;
    }
  };

  C.combat = function (c, dt) {
    c.fireCd = Math.max(0, c.fireCd - dt);

    if (c.reloading > 0) {
      c.reloading -= dt;
      if (c.reloading <= 0) {
        c.reloading = 0;
        c.mag = c.magSize;
      }
      return;
    }

    if (!c.target || c.target.dead) return;
    const cfg = c.cfg;
    const d = G.dist(c.x, c.y, c.target.x, c.target.y);
    if (d > cfg.range) return;

    const want = Math.atan2(c.target.y - c.y, c.target.x - c.x);
    if (C.angleDiff(c.aim, want) > 0.18) return;
    if (c.fireCd > 0) return;
    if (!C.clear(c.x, c.y, c.target.x, c.target.y)) return;

    C.fire(c);
  };

  C.fire = function (c) {
    const S = G.St;
    const cfg = c.cfg;
    const n = cfg.pellets || 1;
    const mx = c.x + Math.cos(c.aim) * 34;
    const my = c.y + Math.sin(c.aim) * 34;

    for (let i = 0; i < n; i++) {
      const ang = c.aim + G.rand(-cfg.spread, cfg.spread);
      const res = C.ray(c, mx, my, ang);
      if (res.enemy) {
        const head = res.head;
        const dmg = cfg.dmg * (head ? cfg.crit : 1);
        G.enemies.damage(res.enemy, dmg, {
          head, angle: ang, knock: cfg.knock,
        });
        G.fx.spawnBlood(res.x, res.y, ang, head ? 10 : 5, head);
        c.hits += 1;
      } else if (res.wall) {
        G.fx.spawnImpact(res.x, res.y, ang);
      }
      S.particles.push({
        type: 'tracer', x: mx, y: my, x2: res.x, y2: res.y,
        life: 0.05, max: 0.05,
      });
    }

    c.mag -= 1;
    c.shots += 1;
    c.muzzle = 1;
    c.fireCd = cfg.fireDelay * G.rand(0.9, 1.15);

    S.particles.push({
      type: 'flash', x: mx, y: my, vx: 0, vy: 0,
      life: 0.06, max: 0.06, size: n > 1 ? 20 : 12,
    });

    G.audio.shot(cfg.sound || 'handgun');

    if (c.mag <= 0) {
      c.reloading = 1.45;
      c.mag = 0;
      G.audio.reload();
    }
  };

  C.ray = function (c, ox, oy, ang) {
    const S = G.St;
    const cfg = c.cfg;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let wallT = cfg.range;
    let wall = false;

    for (const o of S.world.solids) {
      if (o.pass) continue;
      const t = G.rayRect(ox, oy, dx, dy, o.x, o.y, o.w, o.h);
      if (t < wallT) {
        wallT = t;
        wall = true;
      }
    }

    let best = null;
    for (const e of S.enemies) {
      if (e.dead) continue;
      const hf = e.r * 0.53;
      const hs = -e.r * 0.23;
      const hx = e.x + Math.cos(e.facing) * hf + Math.cos(e.facing + Math.PI / 2) * hs;
      const hy = e.y + Math.sin(e.facing) * hf + Math.sin(e.facing + Math.PI / 2) * hs;
      const tHead = G.rayCircle(ox, oy, dx, dy, hx, hy, e.r * 0.32);
      const tBody = G.rayCircle(ox, oy, dx, dy, e.x, e.y, e.r);

      let cand = null;
      if (tBody < wallT) cand = { e, t: tBody, head: false };
      if (tHead < wallT && (!cand || tHead < cand.t)) cand = { e, t: tHead, head: true };
      if (cand && (!best || cand.t < best.t)) best = cand;
    }

    if (best) {
      return {
        enemy: best.e, head: best.head,
        x: ox + dx * best.t, y: oy + dy * best.t,
      };
    }
    return {
      enemy: null, x: ox + dx * wallT, y: oy + dy * wallT, wall,
    };
  };

  C.damage = function (c, amount) {
    if (!c || c.down) return;
    const S = G.St;
    if (S.gs.mode !== 'playing' || c.invuln > 0) return;

    const dmg = Math.max(1, Math.round(amount * 0.85));
    c.hp -= dmg;
    c.invuln = 0.5;
    c.flash = 0.25;
    c.regenDelay = 9;

    G.fx.spawnBlood(c.x, c.y, Math.random() * TAU, 8, false);
    G.fx.shake(0.12, 3);
    G.audio.hurt();

    if (c.hp <= 0) C.down(c);
  };

  C.down = function (c) {
    c.hp = 0;
    c.down = true;
    c.downTimer = 0;
    c.revive = 0;
    c.target = null;
    c.walking = false;
    c.muzzle = 0;

    G.fx.spawnBlood(c.x, c.y, Math.random() * TAU, 22, true);
    G.fx.spawnRing(c.x, c.y, 22);
    G.fx.addFloater(c.x, c.y - 30, 'НАПАРНИК РАНЕН', '#ff9c8c', 14);
    G.ui.log(`${c.charName} ранен! Зажми E рядом`, true);
    G.audio.hurt();
  };

  C.updateDown = function (c, p, dt) {
    c.downTimer += dt;
    const near = G.dist(p.x, p.y, c.x, c.y) < 62;
    const keys = G.St.input.keys;
    const holding = near && !!keys['KeyE'] && p.hp > 0;

    if (holding) {
      c.revive += dt;
      if (c.revive >= 1.15) {
        C.revive(c, 0.5);
        return;
      }
    } else {
      c.revive = Math.max(0, c.revive - dt * 1.8);
    }

    // don't leave the player without a partner forever
    if (c.downTimer > 40) C.revive(c, 0.35);
  };

  C.revive = function (c, frac) {
    c.down = false;
    c.downTimer = 0;
    c.revive = 0;
    c.hp = Math.max(18, Math.round(c.maxHp * (frac || 0.5)));
    c.invuln = 2.2;
    c.regenDelay = 4;

    G.ui.log(`${c.charName} снова в строю`);
    G.fx.addFloater(c.x, c.y - 28, 'НАПАРНИК В СТРОЮ', '#9be07a', 13);
    G.fx.spawnRing(c.x, c.y, 18);
    G.audio.pickup();
  };

  C.toggleStance = function () {
    const c = G.St.companion;
    if (!c) return;
    if (c.down) {
      G.ui.log('Напарник ранен — сначала подними его', true);
      G.audio.deny();
      return;
    }
    c.stance = c.stance === 'follow' ? 'hold' : 'follow';
    c.anchor = { x: c.x, y: c.y };
    G.audio.uiClick();
    G.ui.log(c.stance === 'hold'
      ? `${c.charName}: держу позицию`
      : `${c.charName}: иду за тобой`);
  };
})();
