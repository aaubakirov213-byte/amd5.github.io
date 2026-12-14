/* ============================================================
   FX: particles, blood decals, pickups, floating text, shake
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const TAU = Math.PI * 2;
  const fx = (G.fx = {});

  fx.shake = function (time, mag) {
    const s = G.St.gs.shake;
    s.t = Math.max(s.t, time);
    s.mag = Math.max(s.mag, mag);
  };

  fx.spawnBlood = function (x, y, ang, count, big) {
    const arr = G.St.particles;
    for (let i = 0; i < count; i++) {
      const a = ang + G.rand(-1.25, 1.25);
      const sp = G.rand(40, big ? 300 : 175);
      arr.push({
        type: 'blood', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.3, 0.7), max: 0.7,
        size: G.rand(1.4, big ? 4.6 : 3.2),
        color: '118,15,18',
      });
    }
  };

  fx.spawnMuzzle = function (x, y, ang, w) {
    const S = G.St;
    S.particles.push({
      type: 'flash', x, y, vx: 0, vy: 0,
      life: 0.075, max: 0.075, size: w.pellets > 1 ? 32 : 22,
    });
    for (let i = 0; i < 3; i++) {
      const a = ang + G.rand(-0.35, 0.35);
      const sp = G.rand(20, 70);
      S.particles.push({
        type: 'smoke', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.5, 1.0), max: 1.0,
        size: G.rand(4, 9),
      });
    }
    const pa = ang + Math.PI / 2;
    const sp = G.rand(80, 160);
    S.particles.push({
      type: 'shell', x, y,
      vx: Math.cos(pa) * sp, vy: Math.sin(pa) * sp,
      rot: G.rand(0, TAU), vr: G.rand(-16, 16),
      life: 1.8, max: 1.8, size: 2,
    });
  };

  fx.spawnImpact = function (x, y, ang) {
    const S = G.St;
    for (let i = 0; i < 5; i++) {
      const a = ang + Math.PI + G.rand(-1.1, 1.1);
      const sp = G.rand(30, 150);
      S.particles.push({
        type: 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.1, 0.3), max: 0.3, size: 2,
      });
    }
    for (let i = 0; i < 2; i++) {
      S.particles.push({
        type: 'dust', x, y,
        vx: G.rand(-20, 20), vy: G.rand(-20, 20),
        life: 0.5, max: 0.5, size: G.rand(3, 7),
      });
    }
  };

  fx.spawnDust = function (x, y, n, color) {
    const S = G.St;
    for (let i = 0; i < n; i++) {
      const a = G.rand(0, TAU);
      const sp = G.rand(10, 60);
      S.particles.push({
        type: 'dust', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.35, 0.7), max: 0.7,
        size: G.rand(3, 8), color: color || '120,110,92',
      });
    }
  };

  fx.spawnExplosion = function (x, y, radius) {
    const S = G.St;
    const R = radius || 120;

    S.particles.push({
      type: 'flash', x, y, vx: 0, vy: 0,
      life: 0.14, max: 0.14, size: R * 0.95,
    });
    for (let i = 0; i < 16; i++) {
      const a = G.rand(0, TAU);
      const sp = G.rand(80, 330);
      S.particles.push({
        type: 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.12, 0.4), max: 0.4, size: 2,
      });
    }
    for (let i = 0; i < 14; i++) {
      const a = G.rand(0, TAU);
      const sp = G.rand(20, 105);
      S.particles.push({
        type: 'smoke', x: x + G.rand(-8, 8), y: y + G.rand(-8, 8),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: G.rand(0.7, 1.5), max: 1.5,
        size: G.rand(8, 16),
      });
    }
    fx.spawnDust(x, y, 14, '96,74,52');
    fx.spawnRing(x, y, R * 0.6);
    fx.addDecal(x, y, R * 0.42, '20,16,12');
    fx.spawnBlood(x, y, 0, 6, true);
  };

  fx.spawnRing = function (x, y, size) {
    G.St.particles.push({
      type: 'ring', x, y, vx: 0, vy: 0,
      life: 0.35, max: 0.35, size: size || 10,
    });
  };

  fx.addDecal = function (x, y, r, color) {
    const d = G.St.decals;
    d.push({
      x: x + G.rand(-4, 4), y: y + G.rand(-4, 4),
      r: r * G.rand(0.8, 1.4), rot: G.rand(0, TAU),
      a: 0.5, color: color || '84,10,13',
    });
    if (d.length > 240) d.splice(0, d.length - 240);
  };

  fx.addFloater = function (x, y, text, color, size) {
    G.St.floaters.push({
      x, y, text, color: color || '#f0e6d2', size: size || 12,
      life: 0.9, max: 0.9,
    });
  };

  /* ---------------- pickups ---------------- */
  fx.dropPickup = function (x, y, type) {
    const S = G.St;
    if (!G.isFree(x, y, 12, S.world.solids)) return;
    S.pickups.push({
      x, y, type, bob: G.rand(0, TAU), spin: G.rand(0, TAU), born: 0,
    });
  };

  fx.updatePickups = function (dt) {
    const S = G.St;
    const p = S.player;
    if (!p) return;
    for (let i = S.pickups.length - 1; i >= 0; i--) {
      const pk = S.pickups[i];
      pk.bob += dt * 2.6;
      pk.born += dt;
      if (G.dist(pk.x, pk.y, p.x, p.y) < 38) {
        this.collect(pk);
        S.pickups.splice(i, 1);
      }
    }
  };

  fx.collect = function (pk) {
    const p = G.St.player;
    if (pk.type === 'ammo') {
      const owned = G.WEAPON_ORDER.filter((id) => p.weapons[id].owned);
      const id = owned[Math.floor(Math.random() * owned.length)];
      const amounts = { handgun: 15, shotgun: 5, rifle: 3, smg: 24, magnum: 3, mine: 2 };
      const names = {
        handgun: '9 мм', shotgun: '12 кал.', rifle: '.30-06',
        smg: 'TMP', magnum: '.45', mine: 'мины',
      };
      const n = amounts[id] || 6;
      p.weapons[id].reserve += n;
      G.ui.log(`+${n} патронов (${names[id]})`);
      G.fx.addFloater(p.x, p.y - 30, `+${n} патр.`, '#e8c07a', 13);
    } else if (pk.type === 'herb') {
      p.herbs += 1;
      G.ui.log('+1 лечебная трава');
      G.fx.addFloater(p.x, p.y - 30, '+1 трава', '#9be07a', 13);
    } else if (pk.type === 'treasure') {
      const n = 200 + Math.floor(Math.random() * 4) * 100;
      p.money += n;
      p.moneyEarned += n;
      G.ui.log(`Сокровище: +${n} ₧`);
      G.fx.addFloater(p.x, p.y - 30, `+${n} ₧`, '#ffd479', 14);
    }
    G.audio.pickup();
  };

  /* ---------------- update ---------------- */
  fx.update = function (dt) {
    const S = G.St;
    const gs = S.gs;

    const arr = S.particles;
    for (let i = arr.length - 1; i >= 0; i--) {
      const q = arr[i];
      q.life -= dt;
      if (q.life <= 0) { arr.splice(i, 1); continue; }
      if (q.vx !== undefined && q.vx !== 0) {
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        const drag = Math.pow(0.03, dt);
        q.vx *= drag;
        q.vy *= drag;
      }
      if (q.vr) q.rot = (q.rot || 0) + q.vr * dt;
    }
    if (arr.length > 700) arr.splice(0, arr.length - 700);

    const dec = S.decals;
    for (let i = dec.length - 1; i >= 0; i--) {
      dec[i].a -= dt * 0.008;
      if (dec[i].a <= 0) dec.splice(i, 1);
    }

    const fl = S.floaters;
    for (let i = fl.length - 1; i >= 0; i--) {
      const f = fl[i];
      f.life -= dt;
      f.y -= dt * 26;
      if (f.life <= 0) fl.splice(i, 1);
    }

    if (gs.shake.t > 0) {
      gs.shake.t = Math.max(0, gs.shake.t - dt);
      if (gs.shake.t === 0) gs.shake.mag = 0;
    }
    gs.hurtFlash = Math.max(0, gs.hurtFlash - dt * 1.5);
    gs.hitmark = Math.max(0, gs.hitmark - dt);
    if (gs.muzzle) {
      gs.muzzle.t -= dt * 11;
      if (gs.muzzle.t <= 0) gs.muzzle = null;
    }
  };

  /* ---------------- drawing (world space) ---------------- */
  fx.drawDecals = function (ctx) {
    const dec = G.St.decals;
    for (const d of dec) {
      ctx.fillStyle = `rgba(${d.color},${d.a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.7, d.rot, 0, TAU);
      ctx.fill();
    }
  };

  fx.drawPickups = function (ctx, time) {
    for (const pk of G.St.pickups) {
      const bob = Math.sin(pk.bob) * 2.4;
      const x = pk.x;
      const y = pk.y + bob;
      const col = pk.type === 'herb' ? '120,220,110'
        : pk.type === 'ammo' ? '240,200,120' : '255,210,90';
      const g = ctx.createRadialGradient(x, y, 0, x, y, 26);
      g.addColorStop(0, `rgba(${col},.32)`);
      g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, TAU);
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      if (pk.type === 'herb') {
        ctx.rotate(-0.5);
        ctx.fillStyle = '#7ed065';
        ctx.beginPath();
        ctx.ellipse(-3, 0, 4, 7, -0.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#a9e88f';
        ctx.beginPath();
        ctx.ellipse(4, -1, 3.5, 6, 0.5, 0, TAU);
        ctx.fill();
      } else if (pk.type === 'ammo') {
        ctx.fillStyle = '#d9a94e';
        for (let i = -1; i <= 1; i++) {
          ctx.fillRect(i * 5 - 1.5, -5, 3, 9);
          ctx.fillStyle = '#e8cf8a';
          ctx.fillRect(i * 5 - 1.5, -5, 3, 2.5);
          ctx.fillStyle = '#d9a94e';
        }
      } else {
        ctx.rotate(Math.sin(time * 2 + pk.spin) * 0.25);
        ctx.fillStyle = '#ffd479';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(6, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,220,.7)';
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(3, -1);
        ctx.lineTo(0, 1);
        ctx.lineTo(-3, -1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  };

  fx.drawParticles = function (ctx) {
    for (const q of G.St.particles) {
      const a = Math.max(0, q.life / q.max);
      if (q.type === 'tracer') {
        ctx.strokeStyle = `rgba(255,232,180,${(a * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(q.x2, q.y2);
        ctx.stroke();
      } else if (q.type === 'blood') {
        ctx.fillStyle = `rgba(${q.color},${(a * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * a + 0.4, 0, TAU);
        ctx.fill();
      } else if (q.type === 'flash') {
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.size);
        g.addColorStop(0, `rgba(255,245,200,${a})`);
        g.addColorStop(0.35, `rgba(255,180,70,${a * 0.7})`);
        g.addColorStop(1, 'rgba(255,120,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size, 0, TAU);
        ctx.fill();
      } else if (q.type === 'smoke') {
        ctx.fillStyle = `rgba(150,143,128,${(a * 0.16).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * (2.1 - a), 0, TAU);
        ctx.fill();
      } else if (q.type === 'spark') {
        ctx.fillStyle = `rgba(255,196,110,${a.toFixed(3)})`;
        ctx.fillRect(q.x - 1, q.y - 1, 2.4, 2.4);
      } else if (q.type === 'shell') {
        ctx.save();
        ctx.translate(q.x, q.y);
        ctx.rotate(q.rot || 0);
        ctx.fillStyle = `rgba(214,176,90,${a.toFixed(3)})`;
        ctx.fillRect(-2, -1, 4, 2);
        ctx.restore();
      } else if (q.type === 'ring') {
        ctx.strokeStyle = `rgba(255,236,190,${(a * 0.55).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size + (1 - a) * q.size * 2.4, 0, TAU);
        ctx.stroke();
      } else if (q.type === 'dust') {
        ctx.fillStyle = `rgba(${q.color || '120,110,92'},${(a * 0.3).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(q.x, q.y, q.size * (1.6 - a * 0.5), 0, TAU);
        ctx.fill();
      }
    }
  };

  fx.drawFloaters = function (ctx) {
    ctx.textAlign = 'center';
    for (const f of G.St.floaters) {
      const a = Math.max(0, f.life / f.max);
      ctx.globalAlpha = a;
      ctx.font = `700 ${f.size}px "Consolas", monospace`;
      ctx.fillStyle = f.color;
      ctx.shadowColor = 'rgba(0,0,0,.85)';
      ctx.shadowBlur = 5;
      ctx.fillText(f.text, f.x, f.y);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  };
})();
