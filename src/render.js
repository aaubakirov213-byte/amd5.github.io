/* ============================================================
   Render: world, characters, darkness + lights, HUD extras
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const TAU = Math.PI * 2;

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  /* ================= characters ================= */
  function drawGunShape(c, id, x, s) {
    c.fillStyle = '#15171a';
    if (id === 'shotgun') {
      c.fillRect(x, -2 * s, 22 * s, 4 * s);
      c.fillRect(x + 2 * s, -4 * s, 12 * s, 8 * s);
      c.fillStyle = '#3b2c1c';
      c.fillRect(x + 1 * s, -4 * s, 6 * s, 8 * s);
    } else if (id === 'rifle') {
      c.fillRect(x, -1.5 * s, 30 * s, 3 * s);
      c.fillStyle = '#3b2c1c';
      c.fillRect(x + 5 * s, 1 * s, 9 * s, 4 * s);
    } else if (id === 'smg') {
      c.fillRect(x - 1 * s, -2.2 * s, 18 * s, 4.4 * s);
      c.fillRect(x + 3 * s, 1.5 * s, 4 * s, 7 * s);
      c.fillStyle = '#3b2c1c';
      c.fillRect(x - 4 * s, -1.8 * s, 4 * s, 3.6 * s);
      c.fillStyle = '#2a2e33';
      c.fillRect(x + 9 * s, -3 * s, 2 * s, 6 * s);
    } else if (id === 'magnum') {
      c.fillRect(x, -2 * s, 19 * s, 4 * s);
      c.beginPath();
      c.arc(x + 5 * s, 0, 3.6 * s, 0, TAU);
      c.fill();
      c.fillStyle = '#3b2c1c';
      c.fillRect(x - 1 * s, 2 * s, 4 * s, 6 * s);
      c.fillStyle = '#6b6f75';
      c.fillRect(x + 15 * s, -1.4 * s, 4 * s, 2.8 * s);
    } else if (id === 'mine') {
      c.fillStyle = '#2b2f33';
      c.fillRect(x - 2 * s, -4 * s, 16 * s, 8 * s);
      c.fillStyle = '#4a3a2a';
      c.fillRect(x + 2 * s, -3 * s, 6 * s, 6 * s);
      c.fillStyle = '#8d939a';
      c.fillRect(x + 13 * s, -1.6 * s, 5 * s, 3.2 * s);
      c.fillStyle = '#c9b06a';
      c.fillRect(x + 16 * s, -2.6 * s, 2.4 * s, 5.2 * s);
    } else {
      c.fillRect(x, -2 * s, 14 * s, 4 * s);
      c.fillRect(x + 2 * s, 1 * s, 4 * s, 5 * s);
    }
  }

  function drawHero(c, h, isPlayer) {
    if (h.down) { drawDownedHero(c, h); return; }

    const hurt = h.flash > 0;
    const pal = h.pal || {
      skin: '#d8b089', shade: '#b58a60', hair: '#6b4726', hairStyle: 'short',
      cloth: '#6f4a2c', panel: '#8a5c36', shoulder: '#7a5130',
      sleeve: '#6f4a2c', arm: '#4f3320', glove: '#2f2a24',
      collar: '#a83026', belt: '#2c2118', leg: '#252b34', boot: '#141820',
      strap: '#3a2b1d', metal: '#b9a06a', build: 1, style: 'leon',
    };
    const build = pal.build || 1;
    const weapon = h.current || h.weapon || 'handgun';
    const aim = h.aim || 0;

    c.save();
    c.translate(h.x, h.y);

    // shadow
    c.fillStyle = 'rgba(0,0,0,.48)';
    c.beginPath();
    c.ellipse(0, 7, 20 * build, 8.5, 0, 0, TAU);
    c.fill();

    // companion ring
    if (!isPlayer) {
      c.save();
      c.globalAlpha = 0.5;
      c.strokeStyle = h.accent || '#c9a24a';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 21 * build, 0, TAU);
      c.stroke();
      c.restore();
    }

    c.scale(1.5 * build, 1.5 * build);

    // legs + boots
    const sw = Math.sin(h.walk || 0) * 4.8 * (h.walking ? 1 : 0);
    const perp = aim + Math.PI / 2;
    for (const s of [-1, 1]) {
      const fx = Math.cos(perp) * 5.6 * s + Math.cos(aim) * sw * s;
      const fy = Math.sin(perp) * 5.6 * s + Math.sin(aim) * sw * s;
      c.strokeStyle = hurt ? '#fff' : pal.leg;
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(fx * 0.34, fy * 0.34);
      c.lineTo(fx, fy + 1.4);
      c.stroke();
      c.fillStyle = hurt ? '#fff' : pal.boot;
      c.beginPath();
      c.ellipse(
        fx + Math.cos(aim) * 1.8,
        fy + Math.sin(aim) * 1.8 + 1.6,
        4.4, 3.1, aim, 0, TAU
      );
      c.fill();
    }

    c.rotate(aim);

    // torso
    c.fillStyle = hurt ? '#ffdede' : pal.cloth;
    c.beginPath();
    c.ellipse(-2.2, 0, 12, 10.2, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(14,9,6,.8)';
    c.lineWidth = 1.8;
    c.stroke();

    // back panel
    c.fillStyle = hurt ? '#fff' : pal.panel;
    c.beginPath();
    c.ellipse(-5.4, 0, 8.4, 8.1, 0, 0, TAU);
    c.fill();

    // jacket seams
    c.strokeStyle = 'rgba(0,0,0,.22)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(1.5, -6.2);
    c.lineTo(-7.5, -1.4);
    c.moveTo(1.5, 6.2);
    c.lineTo(-7.5, 1.4);
    c.stroke();

    // belt + buckle
    c.strokeStyle = hurt ? '#fff' : (pal.belt || '#2a2119');
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(-4.2, -8.2);
    c.lineTo(-4.2, 8.2);
    c.stroke();
    c.fillStyle = hurt ? '#fff' : (pal.metal || '#b9a06a');
    c.fillRect(-5.6, -1.5, 2.8, 3);

    // character-specific silhouettes
    if (pal.style === 'leon') {
      c.strokeStyle = hurt ? '#fff' : (pal.strap || '#3a2b1d');
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(3.6, 7.4);
      c.lineTo(-7.4, -4.6);
      c.stroke();
      c.fillStyle = hurt ? '#fff' : (pal.metal || '#b9a06a');
      c.beginPath();
      c.arc(-2, 1.2, 1.4, 0, TAU);
      c.fill();
    } else if (pal.style === 'ada') {
      c.fillStyle = hurt ? '#fff' : 'rgba(0,0,0,.18)';
      c.beginPath();
      c.ellipse(-8.6, 0, 4.4, 7.4, 0, 0, TAU);
      c.fill();
      c.strokeStyle = hurt ? '#fff' : (pal.strap || '#d9b25c');
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-10.6, -7.6);
      c.lineTo(-10.6, 7.6);
      c.stroke();
    } else if (pal.style === 'chris') {
      c.fillStyle = hurt ? '#fff' : (pal.strap || '#2a3022');
      c.fillRect(-7.6, -8.4, 6.4, 4.2);
      c.fillRect(-7.6, 4.2, 6.4, 4.2);
      c.fillStyle = hurt ? '#fff' : (pal.metal || '#8fa35a');
      c.fillRect(-6.6, -7.2, 1.8, 1.8);
      c.fillRect(-6.6, 5.4, 1.8, 1.8);
    } else if (pal.style === 'ethan') {
      c.strokeStyle = hurt ? '#fff' : (pal.collar || '#2b343a');
      c.lineWidth = 3.6;
      c.beginPath();
      c.arc(2.2, 0, 7.4, -1.2, 1.2);
      c.stroke();
    }

    // shoulders
    c.fillStyle = hurt ? '#fff' : pal.shoulder;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(1.8, 6.6 * s, 4.6, 3.7, 0, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(12,8,5,.5)';
      c.lineWidth = 1;
      c.stroke();
    }

    // collar / scarf
    if (pal.collar) {
      c.strokeStyle = hurt ? '#fff' : pal.collar;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(2.2, -5.8);
      c.lineTo(2.2, 5.8);
      c.stroke();
    }

    // arms to the gun
    c.strokeStyle = hurt ? '#fff' : (pal.sleeve || pal.arm);
    c.lineWidth = 5.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(0.8, -6);
    c.lineTo(13.6, -2.6);
    c.stroke();
    c.beginPath();
    c.moveTo(0.8, 6);
    c.lineTo(13.6, 2.6);
    c.stroke();

    // hands / gloves
    c.fillStyle = hurt ? '#fff' : (pal.glove || pal.arm);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(13.8, 2.6 * s, 2.6, 0, TAU);
      c.fill();
    }

    drawGunShape(c, weapon, 13, 0.98 * build);

    // neck
    c.fillStyle = hurt ? '#fff' : (pal.shade || pal.skin);
    c.fillRect(3.8, -2.4, 3.2, 4.8);

    // head: hair base behind, face in front
    c.fillStyle = hurt ? '#fff' : pal.hair;
    c.beginPath();
    c.arc(6.4, 0, 7.5, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(10,6,4,.55)';
    c.lineWidth = 1.2;
    c.stroke();

    // hair sheen
    c.fillStyle = 'rgba(255,255,255,.1)';
    c.beginPath();
    c.ellipse(4, 0, 3.4, 5.6, 0, 0, TAU);
    c.fill();

    c.fillStyle = hurt ? '#fff' : pal.skin;
    c.beginPath();
    c.ellipse(9.4, 0, 4.3, 4.9, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(40,24,14,.35)';
    c.lineWidth = 1;
    c.stroke();

    // ears
    c.fillStyle = hurt ? '#fff' : (pal.shade || pal.skin);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(7.2, 5.6 * s, 1.5, 2.0, 0, 0, TAU);
      c.fill();
    }

    // hair styles
    const hair = hurt ? '#fff' : pal.hair;
    if (pal.hairStyle === 'bun') {
      c.fillStyle = hair;
      c.beginPath();
      c.arc(0, 0, 4.1, 0, TAU);
      c.fill();
      c.strokeStyle = hurt ? '#fff' : 'rgba(0,0,0,.5)';
      c.lineWidth = 1;
      c.beginPath();
      c.arc(0, 0, 4.1, 0, TAU);
      c.stroke();
      // loose strand
      c.strokeStyle = hair;
      c.lineWidth = 2.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(0.2, 2.8);
      c.quadraticCurveTo(-3.6, 4.6, -6, 2.8);
      c.stroke();
    } else if (pal.hairStyle === 'messy') {
      c.fillStyle = hair;
      for (const [dx, dy, r] of [[-4.6, 3.4, 2.1], [-4.2, -3.8, 2.3], [-2.4, 5.2, 1.7], [-3.1, -5.4, 1.7]]) {
        c.beginPath();
        c.arc(6.4 + dx, dy, r, 0, TAU);
        c.fill();
      }
    } else {
      c.fillStyle = hair;
      c.beginPath();
      c.ellipse(3.6, 0, 3.2, 5.1, 0, 0, TAU);
      c.fill();
      // short sideburns
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(11.4, 4.6 * s, 1.2, 2.1, 0.4, 0, TAU);
        c.fill();
      }
    }

    // nose / face hint
    c.fillStyle = 'rgba(255,226,192,.5)';
    c.beginPath();
    c.arc(13.2, 0, 1.5, 0, TAU);
    c.fill();

    c.restore();

    // muzzle flash
    if (h.muzzle > 0) {
      const wep = G.WEAPONS[weapon];
      const off = (wep && wep.muzzle) || 41;
      const mx = h.x + Math.cos(aim) * off;
      const my = h.y + Math.sin(aim) * off;
      const r = 14 + Math.random() * 8;
      const g = c.createRadialGradient(mx, my, 0, mx, my, r);
      g.addColorStop(0, 'rgba(255,248,200,.95)');
      g.addColorStop(0.4, 'rgba(255,180,70,.75)');
      g.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(mx, my, r, 0, TAU);
      c.fill();
    }

    // companion chevron
    if (!isPlayer) {
      c.save();
      c.globalAlpha = 0.75;
      c.fillStyle = h.accent || '#c9a24a';
      c.beginPath();
      c.moveTo(h.x, h.y - 34);
      c.lineTo(h.x - 4.5, h.y - 41);
      c.lineTo(h.x + 4.5, h.y - 41);
      c.closePath();
      c.fill();
      c.restore();
    }
  }

  function drawDownedHero(c, h) {
    const pal = h.pal || {};
    c.save();
    c.translate(h.x, h.y);

    c.fillStyle = 'rgba(0,0,0,.45)';
    c.beginPath();
    c.ellipse(0, 6, 24, 10, 0, 0, TAU);
    c.fill();

    c.save();
    c.rotate(0.5);
    c.fillStyle = pal.cloth || '#5a3a2a';
    c.beginPath();
    c.ellipse(0, 0, 18, 9, 0, 0, TAU);
    c.fill();
    c.fillStyle = pal.shade || '#b58a60';
    c.beginPath();
    c.arc(14, -2, 6, 0, TAU);
    c.fill();
    c.fillStyle = pal.hair || '#33241a';
    c.beginPath();
    c.arc(13, -2, 5.2, Math.PI * 0.5, Math.PI * 1.5);
    c.fill();
    c.strokeStyle = pal.leg || '#20242b';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-10, -3);
    c.lineTo(-24, -8);
    c.stroke();
    c.beginPath();
    c.moveTo(-10, 3);
    c.lineTo(-24, 9);
    c.stroke();
    c.restore();

    c.fillStyle = 'rgba(84,10,13,.35)';
    c.beginPath();
    c.ellipse(2, 8, 20, 7, 0.2, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(255,90,80,.45)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(0, 0, 25, 0, TAU);
    c.stroke();

    if (h.revive > 0) {
      c.strokeStyle = '#9be07a';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, h.revive / 1.15));
      c.stroke();
    }

    c.font = '700 11px "Segoe UI", sans-serif';
    c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,.75)';
    c.fillText('E — ПОДНЯТЬ', 1, -33);
    c.fillStyle = '#ffd3cd';
    c.fillText('E — ПОДНЯТЬ', 0, -34);
    c.restore();
  }

  function drawPlayer(c, p) {
    drawHero(c, p, true);
  }

  function drawEnemy(c, e, time) {
    if (e.dead) { drawCorpse(c, e); return; }
    const cfg = e.cfg;
    const s = e.r / 15;

    // shadow
    c.fillStyle = 'rgba(0,0,0,.45)';
    c.beginPath();
    c.ellipse(e.x + 2, e.y + 6, e.r * 1.05, e.r * 0.62, 0, 0, TAU);
    c.fill();

    // boss aura
    if (cfg.boss) {
      const g = c.createRadialGradient(e.x, e.y, e.r * 0.5, e.x, e.y, e.r * 2.4);
      g.addColorStop(0, 'rgba(160,20,18,.24)');
      g.addColorStop(1, 'rgba(160,20,18,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(e.x, e.y, e.r * 2.4, 0, TAU);
      c.fill();
    }

    // attack tell
    if (e.mode === 'windup' || e.mode === 'lungeWind') {
      const total = e.mode === 'windup' ? cfg.windup : 0.65;
      const k = 1 - Math.max(0, e.timer) / total;
      c.strokeStyle = `rgba(255,58,46,${(0.3 + 0.55 * k).toFixed(3)})`;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(e.x, e.y, e.r + 9 + 9 * k, 0, TAU);
      c.stroke();
    }

    // legs
    const perp = e.facing + Math.PI / 2;
    const sw = Math.sin(e.walk) * 4 * s;
    c.strokeStyle = '#221d16';
    c.lineWidth = 6 * s;
    c.lineCap = 'round';
    for (const sd of [-1, 1]) {
      const bx = Math.cos(perp) * 6 * s * sd + Math.cos(e.facing) * sw * sd;
      const by = Math.sin(perp) * 6 * s * sd + Math.sin(e.facing) * sw * sd;
      c.beginPath();
      c.moveTo(e.x + bx * 0.4, e.y + by * 0.4);
      c.lineTo(e.x + bx, e.y + by + 2);
      c.stroke();
    }

    c.save();
    c.translate(e.x, e.y);
    c.rotate(e.facing);

    const cloth = e.flash > 0 ? '#ffffff' : cfg.cloth;
    const skin = e.flash > 0 ? '#ffffff' : cfg.skin;

    c.fillStyle = cloth;
    c.beginPath();
    c.ellipse(-2 * s, 0, 11 * s, 10 * s, 0, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(10,6,4,.6)';
    c.lineWidth = 1.6 * s;
    c.stroke();

    // arms
    c.strokeStyle = cloth;
    c.lineWidth = 4.5 * s;
    const reach = (e.mode === 'windup' || e.mode === 'windup' || e.mode === 'lungeWind') ? 17 * s : (cfg.boss ? 13 * s : 9 * s);
    const armSwing = Math.sin(e.walk * 1.3) * 2 * s;
    c.beginPath();
    c.moveTo(1 * s, -7 * s);
    c.lineTo(reach, -4 * s + armSwing);
    c.stroke();
    c.beginPath();
    c.moveTo(1 * s, 7 * s);
    c.lineTo(reach, 4 * s - armSwing);
    c.stroke();

    // weapons
    if (e.type === 'torch') {
      c.fillStyle = '#3a2a18';
      c.fillRect(reach, 3 * s, 12 * s, 2.2 * s);
      const fx2 = reach + 13 * s;
      const fy2 = 4 * s;
      const fg = c.createRadialGradient(fx2, fy2, 1, fx2, fy2, 13 * s);
      fg.addColorStop(0, 'rgba(255,245,195,.95)');
      fg.addColorStop(0.45, 'rgba(255,160,60,.6)');
      fg.addColorStop(1, 'rgba(255,100,20,0)');
      c.fillStyle = fg;
      c.beginPath();
      c.arc(fx2, fy2, 13 * s, 0, TAU);
      c.fill();
    } else if (e.type === 'brute') {
      c.strokeStyle = '#5a4630';
      c.lineWidth = 3 * s;
      c.beginPath();
      c.moveTo(reach, -4 * s);
      c.lineTo(reach + 17 * s, -8 * s);
      c.stroke();
      c.fillStyle = '#8d939b';
      c.beginPath();
      c.moveTo(reach + 14 * s, -11 * s);
      c.lineTo(reach + 23 * s, -15 * s);
      c.lineTo(reach + 25 * s, -2 * s);
      c.lineTo(reach + 15 * s, -2 * s);
      c.closePath();
      c.fill();
    } else if (cfg.boss) {
      c.fillStyle = '#2f2a24';
      c.fillRect(reach, -4 * s, 18 * s, 6 * s);
      c.fillStyle = '#9aa1a9';
      c.fillRect(reach + 16 * s, -6 * s, 18 * s, 9 * s);
      c.fillStyle = '#d9dfe6';
      for (let i = 0; i < 5; i++) c.fillRect(reach + 18 * s + i * 3.2 * s, -8 * s, 1.6 * s, 2.6 * s);
      c.fillStyle = '#6b1b1b';
      c.fillRect(reach - 2 * s, -2 * s, 8 * s, 4 * s);
    }

    // head (offset slightly to the side so aim matters)
    const hdx = 7.4 * s;
    const hdy = -3.2 * s;
    const hr = (cfg.boss ? 6.2 : 5.8) * s * (cfg.big ? 1.1 : 1);
    c.fillStyle = skin;
    c.beginPath();
    c.arc(hdx, hdy, hr, 0, TAU);
    c.fill();
    c.strokeStyle = 'rgba(20,12,8,.35)';
    c.lineWidth = 1;
    c.stroke();
    c.fillStyle = e.flash > 0 ? '#fff' : (cfg.boss ? '#241a14' : '#2b2119');
    c.beginPath();
    c.arc(hdx - hr * 0.45, hdy, hr * 0.92, Math.PI / 2, Math.PI * 1.5);
    c.closePath();
    c.fill();
    c.fillStyle = e.flash > 0 ? '#fff' : 'rgba(190,60,48,.55)';
    c.beginPath();
    c.arc(hdx + hr * 0.55, hdy - hr * 0.14, 0.9 * s, 0, TAU);
    c.fill();
    if (cfg.boss) {
      c.fillStyle = '#a18c69';
      c.beginPath();
      c.arc(hdx + 0.6 * s, hdy, 4.3 * s, 0, TAU);
      c.fill();
      c.fillStyle = '#3a2c1e';
      c.fillRect(hdx + 0.2 * s, hdy - 4.2 * s, 1.3 * s, 8.4 * s);
    }
    c.restore();

    // hp bar
    if (e.hp < e.maxHp && !cfg.boss) {
      const bw = Math.max(30, e.r * 2.4);
      const bh = 4;
      const bx = e.x - bw / 2;
      const by = e.y - e.r - 18;
      c.fillStyle = 'rgba(0,0,0,.62)';
      c.fillRect(bx, by, bw, bh);
      c.fillStyle = '#b83b3b';
      c.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    }
  }

  function drawCorpse(c, e) {
    const cfg = e.cfg;
    const fade = Math.max(0, 1 - Math.max(0, e.deathT - 8) / 4);
    if (fade <= 0) return;
    c.save();
    c.globalAlpha = fade;
    c.translate(e.x, e.y);
    c.rotate(e.deadRot + e.facing * 0.2);
    c.fillStyle = 'rgba(58,8,10,.5)';
    c.beginPath();
    c.ellipse(0, 4, e.r * 1.7, e.r * 1.1, 0, 0, TAU);
    c.fill();
    c.fillStyle = cfg.cloth;
    c.beginPath();
    c.ellipse(0, 0, e.r * 1.3, e.r * 0.85, 0.3, 0, TAU);
    c.fill();
    c.fillStyle = cfg.skin;
    c.beginPath();
    c.arc(e.r * 0.9, -e.r * 0.3, e.r * 0.45, 0, TAU);
    c.fill();
    c.restore();
  }

  /* ================= lighting ================= */
  function drawLights(t, camX, camY) {
    const S = G.St;
    const V = S.view;
    const gs = S.gs;
    const p = S.player;
    const z = V.zoom;
    const dpr = V.dpr;

    const lc = G.lightCanvas;
    const l = G.lightCtx;
    l.setTransform(dpr, 0, 0, dpr, 0, 0);
    l.clearRect(0, 0, V.w, V.h);
    l.fillStyle = 'rgba(5,8,13,.9)';
    l.fillRect(0, 0, V.w, V.h);

    l.save();
    l.globalCompositeOperation = 'destination-out';
    l.translate(V.w / 2, V.h / 2);
    l.scale(z, z);
    l.translate(-camX, -camY);

    const addLight = (x, y, r, a) => {
      const g = l.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(0.5, `rgba(255,255,255,${a * 0.55})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      l.fillStyle = g;
      l.beginPath();
      l.arc(x, y, r, 0, TAU);
      l.fill();
    };

    if (p) {
      addLight(p.x, p.y, 200, 0.78);
      const a = p.aim;
      const r = 720;
      const cone = (half, a0, a1) => {
        l.save();
        l.beginPath();
        l.moveTo(p.x, p.y);
        l.arc(p.x, p.y, r, a - half, a + half);
        l.closePath();
        l.clip();
        const cg = l.createRadialGradient(p.x, p.y, 26, p.x, p.y, r);
        cg.addColorStop(0, `rgba(255,255,255,${a0})`);
        cg.addColorStop(0.5, `rgba(255,255,255,${a1})`);
        cg.addColorStop(1, 'rgba(255,255,255,0)');
        l.fillStyle = cg;
        l.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        l.restore();
      };
      cone(0.64, 0.3, 0.16);
      cone(0.47, 0.52, 0.3);
      cone(0.3, 0.82, 0.5);
    }

    const comp = S.companion;
    if (comp && !comp.down) {
      addLight(comp.x, comp.y, 150, 0.5);
      if (comp.muzzle > 0) {
        addLight(
          comp.x + Math.cos(comp.aim) * 34,
          comp.y + Math.sin(comp.aim) * 34,
          160, comp.muzzle * 0.55
        );
      }
    }

    const hw = V.w / z / 2 + 100;
    const hh = V.h / z / 2 + 100;
    for (const L of S.world.lights) {
      if (Math.abs(L.x - camX) > hw + L.r || Math.abs(L.y - camY) > hh + L.r) continue;
      const fl = L.flicker
        ? 1 + Math.sin(t * 8.3 + L.x * 0.05) * 0.055 + Math.sin(t * 17.7 + L.y * 0.03) * 0.035
        : 1;
      addLight(L.x, L.y, L.r * fl, 0.7 * L.power);
    }
    for (const e of S.enemies) {
      if (e.dead || !e.cfg.glow) continue;
      addLight(
        e.x + Math.cos(e.facing) * e.r * 1.6,
        e.y + Math.sin(e.facing) * e.r * 1.6,
        145, 0.58
      );
    }
    if (gs.muzzle) addLight(gs.muzzle.x, gs.muzzle.y, 230, gs.muzzle.t * 0.8);

    l.restore();
    l.globalCompositeOperation = 'source-over';

    const c = G.ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.drawImage(lc, 0, 0, V.w, V.h);

    // warm colored glow on top of the darkness
    c.save();
    c.translate(V.w / 2, V.h / 2);
    c.scale(z, z);
    c.translate(-camX, -camY);
    c.globalCompositeOperation = 'lighter';
    for (const L of S.world.lights) {
      if (Math.abs(L.x - camX) > hw + L.r || Math.abs(L.y - camY) > hh + L.r) continue;
      const g = c.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r * 0.8);
      g.addColorStop(0, `rgba(${L.tint},${(0.045 * L.power).toFixed(3)})`);
      g.addColorStop(1, `rgba(${L.tint},0)`);
      c.fillStyle = g;
      c.beginPath();
      c.arc(L.x, L.y, L.r * 0.8, 0, TAU);
      c.fill();
    }
    if (p) {
      const r = 660;
      const warm = (half, a0, a1) => {
        c.save();
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.arc(p.x, p.y, r, p.aim - half, p.aim + half);
        c.closePath();
        c.clip();
        const pg = c.createRadialGradient(p.x, p.y, 26, p.x, p.y, r);
        pg.addColorStop(0, `rgba(255,231,178,${a0})`);
        pg.addColorStop(0.55, `rgba(255,214,150,${a1})`);
        pg.addColorStop(1, 'rgba(255,200,140,0)');
        c.fillStyle = pg;
        c.fillRect(p.x - r, p.y - r, r * 2, r * 2);
        c.restore();
      };
      warm(0.6, 0.045, 0.03);
      warm(0.42, 0.05, 0.028);
      warm(0.26, 0.055, 0.02);
    }
    c.restore();
    c.globalCompositeOperation = 'source-over';
  }

  /* ================= screen-space extras ================= */
  function drawBossBar(c, V) {
    const boss = G.St.enemies.find((e) => !e.dead && e.cfg.boss);
    if (!boss) return;
    const w = Math.min(540, V.w * 0.5);
    const x = V.w / 2 - w / 2;
    const y = 26;
    c.textAlign = 'left';
    c.font = '600 10px "Segoe UI", sans-serif';
    c.fillStyle = 'rgba(232,222,202,.8)';
    c.fillText('ДОКТОР САЛЬВАДОР', x, y - 7);
    c.textAlign = 'right';
    c.fillStyle = 'rgba(200,80,70,.9)';
    c.fillText('ЦЕПНАЯ ПИЛА', x + w, y - 7);
    c.fillStyle = 'rgba(0,0,0,.6)';
    c.fillRect(x, y, w, 8);
    const k = Math.max(0, boss.hp / boss.maxHp);
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#7c1218');
    g.addColorStop(1, '#d3333c');
    c.fillStyle = g;
    c.fillRect(x, y, w * k, 8);
    c.strokeStyle = 'rgba(222,214,196,.28)';
    c.lineWidth = 1;
    c.strokeRect(x + 0.5, y + 0.5, w - 1, 7);
  }

  function drawRadar(c, V) {
    const S = G.St;
    const W = 148;
    const H = Math.round((W * S.world.H) / S.world.W);
    const pad = 18;
    const x = V.w - W - pad;
    const y = V.h - H - pad;
    const sc = W / S.world.W;

    c.save();
    c.globalAlpha = 0.9;
    c.fillStyle = 'rgba(5,8,7,.72)';
    c.strokeStyle = 'rgba(220,210,190,.25)';
    c.lineWidth = 1;
    rr(c, x, y, W, H, 3);
    c.fill();
    c.stroke();

    c.save();
    rr(c, x, y, W, H, 3);
    c.clip();
    c.fillStyle = 'rgba(150,160,140,.2)';
    for (const o of S.world.solids) {
      if (o.kind === 'wall') continue;
      c.fillRect(x + o.x * sc, y + o.y * sc, Math.max(1, o.w * sc), Math.max(1, o.h * sc));
    }
    for (const e of S.enemies) {
      if (e.dead) continue;
      c.fillStyle = e.cfg.boss ? '#ff4a42' : e.cfg.glow ? '#ffb45c' : '#cf4a4a';
      c.beginPath();
      c.arc(x + e.x * sc, y + e.y * sc, e.cfg.boss ? 3 : 1.8, 0, TAU);
      c.fill();
    }
    c.fillStyle = '#8fe06e';
    for (const pk of S.pickups) c.fillRect(x + pk.x * sc - 1, y + pk.y * sc - 1, 2, 2);

    const p = S.player;
    if (p) {
      c.fillStyle = '#f2e7c8';
      c.beginPath();
      c.arc(x + p.x * sc, y + p.y * sc, 2.4, 0, TAU);
      c.fill();
      c.strokeStyle = 'rgba(242,231,200,.8)';
      c.beginPath();
      c.moveTo(x + p.x * sc, y + p.y * sc);
      c.lineTo(x + p.x * sc + Math.cos(p.aim) * 7, y + p.y * sc + Math.sin(p.aim) * 7);
      c.stroke();
    }

    const comp = S.companion;
    if (comp) {
      c.fillStyle = comp.down ? '#ff5c4e' : (comp.accent || '#8fe06e');
      c.beginPath();
      c.arc(x + comp.x * sc, y + comp.y * sc, 2, 0, TAU);
      c.fill();
    }
    c.restore();
    c.restore();
  }

  function drawCrosshair(c, V, gs) {
    const m = G.St.input.mouse;
    const p = G.St.player;
    const aim = p && p.aiming;
    const x = m.x;
    const y = m.y;
    c.strokeStyle = aim ? 'rgba(255,92,80,.95)' : 'rgba(240,235,220,.8)';
    c.lineWidth = 1.3;
    const gap = 5;
    const len = 7;
    c.beginPath();
    c.moveTo(x - gap - len, y); c.lineTo(x - gap, y);
    c.moveTo(x + gap, y); c.lineTo(x + gap + len, y);
    c.moveTo(x, y - gap - len); c.lineTo(x, y - gap);
    c.moveTo(x, y + gap); c.lineTo(x, y + gap + len);
    c.stroke();
    c.fillStyle = aim ? 'rgba(255,92,80,.9)' : 'rgba(240,235,220,.9)';
    c.beginPath();
    c.arc(x, y, 1.4, 0, TAU);
    c.fill();

    if (gs.hitmark > 0) {
      const a = Math.min(1, gs.hitmark / 0.14);
      c.strokeStyle = `rgba(255,240,200,${a})`;
      c.lineWidth = 1.8;
      const o = 9;
      const l = 5;
      c.beginPath();
      c.moveTo(x - o, y - o); c.lineTo(x - o - l, y - o - l);
      c.moveTo(x + o, y - o); c.lineTo(x + o + l, y - o - l);
      c.moveTo(x - o, y + o); c.lineTo(x - o - l, y + o + l);
      c.moveTo(x + o, y + o); c.lineTo(x + o + l, y + o + l);
      c.stroke();
    }
  }

  function drawLaser(c) {
    const S = G.St;
    const p = S.player;
    if (!p || S.gs.mode !== 'playing') return;
    const end = G.P.laser();
    if (!end) return;
    const m = G.P.muzzlePos();
    c.save();
    c.strokeStyle = 'rgba(255,52,46,.19)';
    c.lineWidth = 1;
    c.setLineDash([6, 8]);
    c.beginPath();
    c.moveTo(m.x, m.y);
    c.lineTo(end.x, end.y);
    c.stroke();
    c.setLineDash([]);
    const g = c.createRadialGradient(end.x, end.y, 0, end.x, end.y, 11);
    g.addColorStop(0, 'rgba(255,64,54,.4)');
    g.addColorStop(1, 'rgba(255,64,54,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(end.x, end.y, 11, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,80,70,.9)';
    c.beginPath();
    c.arc(end.x, end.y, 2.1, 0, TAU);
    c.fill();
    c.restore();
  }

  /* ================= main ================= */
  G.render = function (timeMs) {
    const S = G.St;
    const V = S.view;
    const gs = S.gs;
    const c = G.ctx;
    const t = timeMs / 1000;
    const dpr = V.dpr;
    const z = V.zoom;

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, V.w, V.h);
    c.fillStyle = '#070a08';
    c.fillRect(0, 0, V.w, V.h);

    if (!S.world || !S.player) return;

    let shX = 0;
    let shY = 0;
    if (gs.shake.t > 0) {
      const m = gs.shake.mag * Math.min(1, gs.shake.t * 4);
      shX = (Math.random() - 0.5) * m;
      shY = (Math.random() - 0.5) * m;
    }
    const camX = S.cam.x + shX;
    const camY = S.cam.y + shY;

    c.save();
    c.translate(V.w / 2, V.h / 2);
    c.scale(z, z);
    c.translate(-camX, -camY);

    const halfW = V.w / z / 2;
    const halfH = V.h / z / 2;
    const L = camX - halfW;
    const T = camY - halfH;
    const R = camX + halfW;
    const B = camY + halfH;

    G.drawGround(c, S.world, { x: camX, y: camY }, V.w / z, V.h / z);
    G.fx.drawDecals(c);
    G.fx.drawPickups(c, t);

    // corpses under living things
    for (const e of S.enemies) {
      if (e.dead) drawEnemy(c, e, t);
    }

    // static objects
    for (const o of S.world.solids) {
      if (o.kind === 'tree') continue;
      if (o.x > R + 60 || o.x + o.w < L - 60 || o.y > B + 60 || o.y + o.h < T - 60) continue;
      G.drawObstacle(c, o, t);
    }
    for (const tc of S.world.torches) {
      if (tc.x < L - 80 || tc.x > R + 80 || tc.y < T - 80 || tc.y > B + 80) continue;
      G.drawTorch(c, tc, t);
    }

    // living entities, depth sorted
    const ents = [S.player];
    if (S.companion) ents.push(S.companion);
    for (const e of S.enemies) if (!e.dead) ents.push(e);
    ents.sort((a, b) => a.y - b.y);
    for (const ent of ents) {
      if (ent === S.player) drawPlayer(c, S.player);
      else if (ent.isCompanion) drawHero(c, ent, false);
      else drawEnemy(c, ent, t);
    }

    drawLaser(c);
    G.fx.drawParticles(c);
    G.fx.drawFloaters(c);

    // tree canopies over everything
    for (const o of S.world.solids) {
      if (o.kind !== 'tree') continue;
      if (o.cx < L - o.cr - 20 || o.cx > R + o.cr + 20 || o.cy < T - o.cr - 20 || o.cy > B + o.cr + 20) continue;
      G.drawCanopy(c, o, t);
    }

    c.restore();

    drawLights(t, camX, camY);

    // screen space
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gs.hurtFlash > 0) {
      const a = gs.hurtFlash;
      const rad = c.createRadialGradient(
        V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.12,
        V.w / 2, V.h / 2, Math.max(V.w, V.h) * 0.75
      );
      rad.addColorStop(0, 'rgba(160,10,20,0)');
      rad.addColorStop(1, `rgba(150,8,16,${(0.62 * a).toFixed(3)})`);
      c.fillStyle = rad;
      c.fillRect(0, 0, V.w, V.h);
    }

    const vg = c.createRadialGradient(
      V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.3,
      V.w / 2, V.h / 2, Math.max(V.w, V.h) * 0.74
    );
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.6)');
    c.fillStyle = vg;
    c.fillRect(0, 0, V.w, V.h);

    if (gs.mode === 'playing' || gs.mode === 'paused' || gs.mode === 'inventory') {
      drawBossBar(c, V);
      drawRadar(c, V);
      if (gs.mode === 'playing') drawCrosshair(c, V, gs);
    }
  };
})();
