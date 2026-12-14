/* ============================================================
   Enemies: AI, attacks, boss lunge, damage, drops
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const TAU = Math.PI * 2;
  const E = (G.enemies = {});

  E.create = function (type, x, y) {
    const cfg = Object.assign({}, G.ENEMY_CFG[type]);
    return {
      type, cfg,
      x, y, r: cfg.r,
      facing: G.rand(0, TAU),
      hp: cfg.hp, maxHp: cfg.hp,
      mode: 'chase', timer: 0,
      atkCd: G.rand(0.4, 1.2),
      stagger: 0, flash: 0,
      kx: 0, ky: 0,
      dead: false, deathT: 0, deadRot: 0,
      walk: G.rand(0, 10),
      lungeCd: G.rand(2, 4), lungeAngle: 0, contactCd: 0,
      hpShown: 0,
    };
  };

  E.spawn = function (type, x, y) {
    const S = G.St;
    const e = E.create(type, x, y);
    S.enemies.push(e);
    G.fx.spawnDust(x, y, 6);
    if (type === 'boss') {
      G.ui.banner('ДОКТОР САЛЬВАДОР', 'Цепная пила уже ревёт', 2600);
      G.audio.roar();
      G.fx.shake(0.6, 8);
    }
    return e;
  };

  // Enemies prefer the player, but will switch to a companion that is
  // clearly closer. 1.3 is the aggro bias in favour of the player.
  E.targetOf = function (e, p) {
    const comp = G.St.companion;
    let tgt = p;
    let best = Math.hypot(p.x - e.x, p.y - e.y);
    if (comp && !comp.down && comp.hp > 0) {
      const d = Math.hypot(comp.x - e.x, comp.y - e.y) * 1.3;
      if (d < best) tgt = comp;
    }
    return tgt || p;
  };

  E.hurt = function (tgt, amount) {
    if (!tgt) return;
    if (tgt.isCompanion) G.companion.damage(tgt, amount);
    else G.P.damage(amount);
  };

  E.pickDir = function (e, base) {
    const S = G.St;
    const offsets = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3];
    for (const o of offsets) {
      const a = base + o;
      const tx = e.x + Math.cos(a) * 36;
      const ty = e.y + Math.sin(a) * 36;
      if (G.isFree(tx, ty, e.r + 2, S.world.solids)) return a;
    }
    return base;
  };

  E.separation = function (e) {
    const S = G.St;
    let sx = 0;
    let sy = 0;
    for (const o of S.enemies) {
      if (o === e || o.dead) continue;
      const dx = e.x - o.x;
      const dy = e.y - o.y;
      const d2 = dx * dx + dy * dy;
      const rr = e.r + o.r + 6;
      if (d2 < rr * rr && d2 > 0.01) {
        const d = Math.sqrt(d2);
        const k = (rr - d) * 2.4;
        sx += (dx / d) * k;
        sy += (dy / d) * k;
      }
    }
    return { x: sx, y: sy };
  };

  E.update = function (dt) {
    const S = G.St;
    const p = S.player;
    if (!p) return;
    const solids = S.world.solids;
    const W = S.world.W;
    const H = S.world.H;

    for (const e of S.enemies) {
      if (e.dead) {
        e.deathT += dt;
        continue;
      }

      e.flash = Math.max(0, e.flash - dt);
      e.atkCd = Math.max(0, e.atkCd - dt);
      e.stagger = Math.max(0, e.stagger - dt);
      e.lungeCd = Math.max(0, e.lungeCd - dt);
      e.contactCd = Math.max(0, e.contactCd - dt);
      e.walk += dt * (e.mode === 'lunge' ? 20 : 7);

      const tgt = E.targetOf(e, p);
      const dx = tgt.x - e.x;
      const dy = tgt.y - e.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const angTo = Math.atan2(dy, dx);

      if (e.stagger <= 0 && (e.mode === 'chase' || e.mode === 'windup' || e.mode === 'lungeWind')) {
        e.facing = G.angleLerp(e.facing, angTo, Math.min(1, dt * (e.cfg.boss ? 7 : 10)));
      }

      // knockback
      if (Math.abs(e.kx) + Math.abs(e.ky) > 6) {
        G.moveEntity(e, e.kx * dt, e.ky * dt, solids, W, H);
        const damp = Math.pow(0.0002, dt);
        e.kx *= damp;
        e.ky *= damp;
      }

      if (e.stagger > 0) continue;

      switch (e.mode) {
        case 'chase': {
          if (e.cfg.boss && e.lungeCd <= 0 && dist > 175 && dist < 460 && e.atkCd <= 0) {
            e.mode = 'lungeWind';
            e.timer = 0.65;
            e.lungeAngle = angTo;
            e.lungeCd = 8.5;
            G.audio.growl();
            break;
          }
          if (dist > e.cfg.reach * 0.85) {
            const dir = E.pickDir(e, angTo);
            const sep = E.separation(e);
            let mx = Math.cos(dir) * e.cfg.speed + sep.x;
            let my = Math.sin(dir) * e.cfg.speed + sep.y;
            G.moveEntity(e, mx * dt, my * dt, solids, W, H);
          }
          if (dist <= e.cfg.reach && e.atkCd <= 0) {
            e.mode = 'windup';
            e.timer = e.cfg.windup;
          }
          break;
        }
        case 'windup': {
          e.timer -= dt;
          if (e.timer <= 0) {
            e.mode = 'recover';
            e.timer = e.cfg.recover;
            e.atkCd = e.cfg.cd;
            if (dist <= e.cfg.reach + 12) {
              E.hurt(tgt, e.cfg.dmg);
              G.fx.spawnRing(tgt.x, tgt.y, 18);
            } else {
              G.fx.spawnDust(
                e.x + Math.cos(e.facing) * e.cfg.reach,
                e.y + Math.sin(e.facing) * e.cfg.reach,
                3
              );
            }
          }
          break;
        }
        case 'recover': {
          e.timer -= dt;
          if (e.timer <= 0) e.mode = 'chase';
          break;
        }
        case 'lungeWind': {
          e.timer -= dt;
          if (e.timer <= 0) {
            e.mode = 'lunge';
            e.timer = 0.45;
          }
          break;
        }
        case 'lunge': {
          e.timer -= dt;
          const sp = e.cfg.speed * 4.5;
          G.moveEntity(
            e,
            Math.cos(e.lungeAngle) * sp * dt,
            Math.sin(e.lungeAngle) * sp * dt,
            solids, W, H
          );
          if (e.timer < 0.3 && dist < e.r + tgt.r + 16 && e.contactCd <= 0) {
            E.hurt(tgt, 32);
            e.contactCd = 0.8;
            G.audio.growl();
          }
          G.fx.spawnDust(e.x, e.y + e.r * 0.5, 1, '110,95,75');
          if (e.timer <= 0) {
            e.mode = 'chase';
            e.stagger = 0.3;
          }
          break;
        }
        default:
          e.mode = 'chase';
      }

      // don't stand inside the player or the companion
      for (const body of [p, S.companion]) {
        if (!body || body === e) continue;
        const pdx = body.x - e.x;
        const pdy = body.y - e.y;
        const pd = Math.hypot(pdx, pdy) || 1;
        const minD = e.r + body.r - 3;
        if (pd < minD && e.mode !== 'lunge') {
          const push = minD - pd;
          e.x -= (pdx / pd) * push * 0.45;
          e.y -= (pdy / pd) * push * 0.45;
        }
      }
    }

    for (let i = S.enemies.length - 1; i >= 0; i--) {
      const e = S.enemies[i];
      if (e.dead && e.deathT > 14) S.enemies.splice(i, 1);
    }
  };

  /* ---------------- damage / death ---------------- */
  E.damage = function (e, dmg, opts) {
    if (!e || e.dead) return;
    const p = G.St.player;
    const head = !!(opts && opts.head);
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    e.flash = 0.15;

    if (head) {
      p.headshots += 1;
      G.fx.addFloater(e.x, e.y - e.r - 10, dmg + ' КРИТ', '#ffd166', 15);
      G.fx.shake(0.12, 4.5);
    }

    if (e.hp <= 0) {
      E.kill(e, head);
      return;
    }

    if (!e.cfg.boss) {
      e.stagger = Math.max(e.stagger, head ? 0.45 : 0.16);
    }

    const kn = (opts && opts.knock) || 0;
    if (kn) {
      let mul = e.cfg.boss ? 0.06 : e.cfg.big ? 0.4 : 1;
      const a = (opts && opts.angle) || 0;
      e.kx += Math.cos(a) * kn * mul;
      e.ky += Math.sin(a) * kn * mul;
    }

    G.audio.hit(head);
  };

  E.kill = function (e, head) {
    const S = G.St;
    const p = S.player;
    e.dead = true;
    e.deathT = 0;
    e.hp = 0;
    e.deadRot = G.rand(-0.7, 0.7);
    p.kills += 1;

    const money = e.cfg.money;
    p.money += money;
    p.moneyEarned += money;
    G.fx.addFloater(e.x, e.y - 26, `+${money} ₧`, '#e8c07a', 13);
    G.fx.spawnBlood(e.x, e.y, Math.random() * TAU, 28, true);
    G.fx.addDecal(e.x, e.y, e.r * 1.7);
    G.fx.spawnRing(e.x, e.y, e.r);
    G.audio.hit(head);

    if (e.cfg.boss) {
      G.audio.chainsawOff();
      G.audio.death();
      G.fx.shake(1.1, 16);
      G.fx.dropPickup(e.x - 18, e.y + 10, 'treasure');
      G.fx.dropPickup(e.x + 18, e.y - 6, 'ammo');
    } else {
      const roll = Math.random();
      if (roll < 0.17) G.fx.dropPickup(e.x + G.rand(-12, 12), e.y + G.rand(-12, 12), 'ammo');
      else if (roll < 0.27) G.fx.dropPickup(e.x + G.rand(-12, 12), e.y + G.rand(-12, 12), 'herb');
      else if (roll < 0.33) G.fx.dropPickup(e.x + G.rand(-12, 12), e.y + G.rand(-12, 12), 'treasure');
    }
  };

  E.bossAlive = function () {
    return G.St.enemies.some((e) => !e.dead && e.cfg.boss);
  };
})();
