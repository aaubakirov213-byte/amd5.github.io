/* ============================================================
   World: village layout, collision, raycasting, baked ground
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  G.TAU = Math.PI * 2;

  G.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  G.rand = (a, b) => a + Math.random() * (b - a);

  G.angleLerp = function (a, b, t) {
    let d = ((b - a + Math.PI) % G.TAU + G.TAU) % G.TAU - Math.PI;
    return a + d * t;
  };

  G.mulberry32 = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------------- geometry ---------------- */
  // Ray vs circle. Returns nearest positive t or Infinity.
  G.rayCircle = function (ox, oy, dx, dy, cx, cy, r) {
    const mx = ox - cx;
    const my = oy - cy;
    const b = mx * dx + my * dy;
    const c = mx * mx + my * my - r * r;
    if (c > 0 && b > 0) return Infinity;
    const disc = b * b - c;
    if (disc < 0) return Infinity;
    const t = -b - Math.sqrt(disc);
    return t >= 0 ? t : 0;
  };

  // Ray vs AABB. Returns nearest t >= 0 or Infinity.
  G.rayRect = function (ox, oy, dx, dy, x, y, w, h) {
    let tmin = -Infinity;
    let tmax = Infinity;

    if (Math.abs(dx) < 1e-8) {
      if (ox < x || ox > x + w) return Infinity;
    } else {
      let t1 = (x - ox) / dx;
      let t2 = (x + w - ox) / dx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }
    if (Math.abs(dy) < 1e-8) {
      if (oy < y || oy > y + h) return Infinity;
    } else {
      let t1 = (y - oy) / dy;
      let t2 = (y + h - oy) / dy;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }
    if (tmax < 0 || tmin > tmax) return Infinity;
    return tmin >= 0 ? tmin : tmax;
  };

  G.circleRect = function (cx, cy, r, rc) {
    const nx = G.clamp(cx, rc.x, rc.x + rc.w);
    const ny = G.clamp(cy, rc.y, rc.y + rc.h);
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r - 1e-6;
  };

  G.isFree = function (x, y, r, solids) {
    for (let i = 0; i < solids.length; i++) {
      if (G.circleRect(x, y, r, solids[i])) return false;
    }
    return true;
  };

  // Move an entity with circle-vs-AABB resolution and world clamp.
  G.moveEntity = function (e, dx, dy, solids, W, H) {
    e.x += dx;
    e.y += dy;
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < solids.length; i++) {
        const o = solids[i];
        const nx = G.clamp(e.x, o.x, o.x + o.w);
        const ny = G.clamp(e.y, o.y, o.y + o.h);
        let ddx = e.x - nx;
        let ddy = e.y - ny;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 < e.r * e.r - 1e-6) {
          if (d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = e.r - d;
            e.x += (ddx / d) * push;
            e.y += (ddy / d) * push;
          } else {
            const l = e.x - o.x;
            const rr = o.x + o.w - e.x;
            const t = e.y - o.y;
            const b = o.y + o.h - e.y;
            const m = Math.min(l, rr, t, b);
            if (m === l) e.x = o.x - e.r;
            else if (m === rr) e.x = o.x + o.w + e.r;
            else if (m === t) e.y = o.y - e.r;
            else e.y = o.y + o.h + e.r;
          }
        }
      }
    }
    const pad = 46 + e.r;
    if (e.x < pad) e.x = pad;
    if (e.x > W - pad) e.x = W - pad;
    if (e.y < pad) e.y = pad;
    if (e.y > H - pad) e.y = H - pad;
  };

  /* ---------------- build ---------------- */
  G.buildWorld = function () {
    const W = 2600;
    const H = 1800;
    const solids = [];
    const houses = [];
    const torches = [];
    const lights = [];
    const spawnPoints = [];
    const rng = G.mulberry32(20050111);

    function add(kind, x, y, w, h, extra) {
      const o = Object.assign({ kind, x, y, w, h }, extra || {});
      if (kind === 'crate' && o.hp == null) o.hp = 55 + w * 0.35;
      if (kind === 'crate') o.maxHp = o.hp;
      solids.push(o);
      return o;
    }

    function house(x, y, w, h, roof, wall) {
      const o = add('house', x, y, w, h, { roof, wall });
      houses.push(o);
      return o;
    }

    // perimeter stone walls
    add('wall', 0, 0, W, 44);
    add('wall', 0, H - 44, W, 44);
    add('wall', 0, 0, 44, H);
    add('wall', W - 44, 0, 44, H);

    // houses
    house(300, 220, 420, 300, '#2f2619', '#241f18');
    house(1820, 200, 460, 320, '#2a2216', '#221d16');
    house(300, 1280, 320, 260, '#2c2418', '#231e16');
    house(1900, 1290, 340, 250, '#282116', '#201c15');
    house(1120, 140, 340, 240, '#332a1b', '#262019');
    house(2080, 860, 220, 180, '#2b2418', '#221e17');

    // well in the plaza
    add('well', 1210, 960, 104, 104);

    // crates
    add('crate', 900, 620, 70, 70);
    add('crate', 972, 648, 54, 54);
    add('crate', 1780, 700, 80, 80);
    add('crate', 690, 1000, 64, 64);
    add('crate', 1580, 1190, 78, 78);
    add('crate', 2010, 620, 62, 62);
    add('crate', 1060, 1420, 70, 70);

    // fences (low: bullets pass over them)
    function fence(x, y, len, vertical) {
      if (vertical) add('fence', x, y, 16, len, { pass: true });
      else add('fence', x, y, len, 16, { pass: true });
    }
    fence(900, 524, 240, false);
    fence(1080, 760, 190, true);
    fence(1584, 486, 220, false);
    fence(1660, 1040, 210, true);
    fence(760, 1120, 240, false);
    fence(1720, 1430, 260, false);
    fence(820, 900, 160, true);

    // trees
    const trees = [
      [210, 700, 66], [246, 1104, 60], [690, 176, 58], [1530, 170, 62],
      [1620, 168, 52], [1390, 180, 50], [2388, 700, 64], [2336, 1160, 58],
      [600, 1656, 62], [1010, 1600, 56], [1580, 1626, 64], [2150, 1600, 60],
      [1550, 860, 54], [700, 980, 50], [1980, 1080, 52], [1250, 1450, 48],
      [2246, 460, 56], [1080, 620, 44], [560, 760, 48], [2080, 1180, 46],
    ];
    for (const [tx, ty, cr] of trees) {
      add('tree', tx - 12, ty - 12, 24, 24, { cx: tx, cy: ty, cr, seed: rng() * 10 });
    }

    // torches around the plaza
    const torchPos = [
      [1150, 742], [1462, 742], [1150, 1138], [1462, 1138],
      [862, 946], [1758, 946], [1012, 318], [1672, 318],
    ];
    torchPos.forEach((p, i) => {
      torches.push({ x: p[0], y: p[1], phase: i * 1.7, big: false });
      lights.push({ x: p[0], y: p[1], r: 250, tint: '255,168,86', power: 1, flicker: 1 });
    });

    // campfire near the plaza
    torches.push({ x: 1560, y: 1330, phase: 0.4, big: true });
    lights.push({ x: 1560, y: 1330, r: 340, tint: '255,140,60', power: 1.15, flicker: 1.4 });

    // house lanterns
    const lanterns = [
      [722, 372], [1818, 366], [622, 1332], [1898, 1352], [1290, 382], [2078, 906],
    ];
    for (const [lx, ly] of lanterns) {
      lights.push({ x: lx, y: ly, r: 190, tint: '255,196,120', power: 0.85, flicker: 0.5 });
    }

    // spawn points
    const sp = [
      [170, 170], [1300, 120], [2430, 170], [2456, 900], [2430, 1640],
      [1300, 1680], [170, 1640], [170, 900], [700, 900], [1900, 900],
      [1300, 640], [1300, 1400], [760, 1500], [1960, 500], [520, 640], [2100, 760],
    ];
    for (const [sx, sy] of sp) {
      if (G.isFree(sx, sy, 34, solids)) spawnPoints.push({ x: sx, y: sy });
    }

    // ground decoration data
    const decor = {
      patches: [],
      tufts: [],
      stones: [],
      puddles: [],
    };
    for (let i = 0; i < 320; i++) {
      decor.patches.push({
        x: rng() * W, y: rng() * H,
        rx: 40 + rng() * 130, ry: 26 + rng() * 70,
        rot: rng() * G.TAU, a: 0.16 + rng() * 0.26,
      });
    }
    for (let i = 0; i < 2600; i++) {
      decor.tufts.push({
        x: rng() * W, y: rng() * H,
        len: 4 + rng() * 10, lean: (rng() - 0.5) * 0.8,
        a: 0.12 + rng() * 0.28,
      });
    }
    for (let i = 0; i < 900; i++) {
      decor.stones.push({
        x: rng() * W, y: rng() * H,
        rx: 2 + rng() * 8, ry: 1.5 + rng() * 5, a: 0.18 + rng() * 0.24,
      });
    }
    for (let i = 0; i < 24; i++) {
      decor.puddles.push({
        x: 100 + rng() * (W - 200), y: 100 + rng() * (H - 200),
        rx: 30 + rng() * 70, ry: 14 + rng() * 34, a: 0.25 + rng() * 0.25,
      });
    }

    const world = {
      W, H, solids, houses, torches, lights, spawnPoints, decor,
      groundCanvas: null,
    };
    world.groundCanvas = bakeGround(world);
    return world;
  };

  /* ---------------- baked ground ---------------- */
  function bakeGround(world) {
    const c = document.createElement('canvas');
    c.width = world.W;
    c.height = world.H;
    const g = c.getContext('2d');
    const { W, H } = world;

    let seed = 9182;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

    const base = g.createLinearGradient(0, 0, W * 0.4, H);
    base.addColorStop(0, '#212c1e');
    base.addColorStop(0.5, '#1c2518');
    base.addColorStop(1, '#161d14');
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);

    // big dirt arena around the plaza
    g.save();
    g.translate(1300, 960);
    g.rotate(-0.18);
    const dirt = g.createRadialGradient(0, 0, 40, 0, 0, 620);
    dirt.addColorStop(0, 'rgba(96,78,50,.85)');
    dirt.addColorStop(0.6, 'rgba(78,64,41,.55)');
    dirt.addColorStop(1, 'rgba(70,58,37,0)');
    g.fillStyle = dirt;
    g.beginPath();
    g.ellipse(0, 0, 780, 540, 0, 0, G.TAU);
    g.fill();
    g.restore();

    // dirt roads
    function road(x1, y1, x2, y2, width) {
      g.save();
      g.strokeStyle = `rgba(70,57,37,.6)`;
      g.lineWidth = width;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
      g.strokeStyle = `rgba(104,86,56,.28)`;
      g.lineWidth = width * 0.55;
      g.stroke();
      g.restore();
    }
    road(1300, 60, 1300, 960, 200);
    road(600, 350, 1300, 900, 150);
    road(2050, 360, 1360, 920, 150);
    road(1300, 1000, 1300, 1760, 170);
    road(520, 1400, 1240, 1030, 120);
    road(2040, 1400, 1400, 1030, 120);

    // patches
    for (const p of world.decor.patches) {
      g.fillStyle = `rgba(72,60,40,${p.a})`;
      g.beginPath();
      g.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, G.TAU);
      g.fill();
    }

    // fine dirt mottling
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const dark = rnd() > 0.42;
      g.fillStyle = dark
        ? `rgba(34,29,21,${(0.05 + rnd() * 0.12).toFixed(3)})`
        : `rgba(126,106,72,${(0.04 + rnd() * 0.1).toFixed(3)})`;
      g.beginPath();
      g.ellipse(x, y, 3 + rnd() * 26, 2 + rnd() * 14, rnd() * G.TAU, 0, G.TAU);
      g.fill();
    }

    // puddles
    for (const p of world.decor.puddles) {
      g.fillStyle = `rgba(20,32,36,${p.a})`;
      g.beginPath();
      g.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, G.TAU);
      g.fill();
      g.fillStyle = 'rgba(120,160,170,.05)';
      g.beginPath();
      g.ellipse(p.x - p.rx * 0.2, p.y - p.ry * 0.25, p.rx * 0.55, p.ry * 0.4, 0, 0, G.TAU);
      g.fill();
    }

    // grass tufts
    for (const t of world.decor.tufts) {
      g.strokeStyle = `rgba(104,132,80,${t.a})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(t.x, t.y);
      g.lineTo(t.x + t.lean * t.len, t.y - t.len);
      g.stroke();
    }

    // stones
    for (const s of world.decor.stones) {
      g.fillStyle = `rgba(120,120,112,${s.a})`;
      g.beginPath();
      g.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, G.TAU);
      g.fill();
    }

    // gravel speckles
    for (let i = 0; i < 7000; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      const v = 0.09 + rnd() * 0.2;
      g.fillStyle = rnd() > 0.45
        ? `rgba(198,182,152,${v})`
        : `rgba(24,20,14,${v + 0.06})`;
      g.fillRect(x, y, 1 + rnd() * 2.6, 1 + rnd() * 2.6);
    }

    // dry grass clumps
    for (let i = 0; i < 820; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      g.strokeStyle = `rgba(${88 + (rnd() * 46) | 0},${104 + (rnd() * 34) | 0},${58 + (rnd() * 24) | 0},${(0.1 + rnd() * 0.16).toFixed(2)})`;
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        const a = -Math.PI / 2 + (rnd() - 0.5) * 1.0;
        const len = 3 + rnd() * 6;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
    }

    // light moss around the well for a bit of color
    g.fillStyle = 'rgba(70,95,52,.18)';
    g.beginPath();
    g.ellipse(1262, 1012, 170, 120, 0.2, 0, G.TAU);
    g.fill();

    return c;
  }

  /* ---------------- drawing ---------------- */
  G.drawGround = function (ctx, world, cam, vw, vh) {
    const sx = G.clamp(cam.x - vw / 2, 0, world.W);
    const sy = G.clamp(cam.y - vh / 2, 0, world.H);
    const sw = Math.min(vw + 4, world.W - sx);
    const sh = Math.min(vh + 4, world.H - sy);
    if (sw <= 0 || sh <= 0) return;
    ctx.drawImage(world.groundCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
  };

  G.drawTorch = function (ctx, t, time) {
    const flick = 0.7 + 0.3 * Math.sin(time * 9 + t.phase) * Math.sin(time * 3.3 + t.phase * 2);
    const s = t.big ? 2.1 : 1;
    // pole / logs
    ctx.fillStyle = t.big ? '#241a10' : '#2a1f13';
    if (t.big) {
      ctx.fillRect(t.x - 16, t.y - 6, 32, 12);
      ctx.fillRect(t.x - 6, t.y - 16, 12, 32);
    } else {
      ctx.fillRect(t.x - 2, t.y - 2, 4, 18);
      ctx.fillRect(t.x - 5, t.y + 14, 10, 4);
    }
    // flame
    const fy = t.y - (t.big ? 16 : 8);
    const h = (t.big ? 40 : 24) * (0.85 + 0.3 * flick);
    const w = (t.big ? 15 : 8) * (0.85 + 0.25 * flick);
    const grad = ctx.createRadialGradient(t.x, fy - h * 0.2, 1, t.x, fy - h * 0.2, h);
    grad.addColorStop(0, 'rgba(255,248,215,.98)');
    grad.addColorStop(0.3, 'rgba(255,190,80,.9)');
    grad.addColorStop(0.65, 'rgba(226,96,30,.5)');
    grad.addColorStop(1, 'rgba(200,60,20,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(t.x, fy - h);
    ctx.bezierCurveTo(t.x + w, fy - h * 0.6, t.x + w * 0.85, fy - h * 0.05, t.x, fy);
    ctx.bezierCurveTo(t.x - w * 0.85, fy - h * 0.05, t.x - w, fy - h * 0.6, t.x, fy - h);
    ctx.fill();
    // hot core
    ctx.fillStyle = 'rgba(255,245,205,' + (0.5 + 0.3 * flick) + ')';
    ctx.beginPath();
    ctx.ellipse(t.x, fy - h * 0.22, w * 0.36, h * 0.26, 0, 0, G.TAU);
    ctx.fill();
    if (t.big) {
      ctx.fillStyle = 'rgba(255,120,40,.22)';
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10, 50, 22, 0, 0, G.TAU);
      ctx.fill();
    }
  };

  G.drawObstacle = function (ctx, o, time) {
    if (o.kind === 'house') {
      // shadow
      ctx.fillStyle = 'rgba(0,0,0,.42)';
      ctx.fillRect(o.x + 12, o.y + 16, o.w, o.h);
      // walls
      ctx.fillStyle = o.wall || '#241f18';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      // roof
      ctx.fillStyle = o.roof || '#2f2619';
      ctx.fillRect(o.x + 7, o.y + 7, o.w - 14, o.h - 14);
      // roof planks
      ctx.strokeStyle = 'rgba(0,0,0,.22)';
      ctx.lineWidth = 1.6;
      for (let y = o.y + 24; y < o.y + o.h - 10; y += 17) {
        ctx.beginPath();
        ctx.moveTo(o.x + 10, y);
        ctx.lineTo(o.x + o.w - 10, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(0,0,0,.14)';
      for (let x = o.x + 40; x < o.x + o.w - 14; x += 52) {
        ctx.beginPath();
        ctx.moveTo(x, o.y + 10);
        ctx.lineTo(x + 18, o.y + o.h - 10);
        ctx.stroke();
      }
      // ridge beam
      ctx.strokeStyle = 'rgba(255,215,160,.06)';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 4.5, o.y + 4.5, o.w - 9, o.h - 9);
      ctx.fillStyle = 'rgba(0,0,0,.3)';
      ctx.fillRect(o.x + o.w / 2 - 2, o.y + 6, 4, o.h - 12);
      // chimney
      ctx.fillStyle = 'rgba(20,18,15,.9)';
      ctx.fillRect(o.x + o.w * 0.72, o.y + o.h * 0.22, 22, 30);
      return;
    }

    if (o.kind === 'wall') {
      ctx.fillStyle = '#20241f';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = 'rgba(0,0,0,.35)';
      ctx.lineWidth = 1.5;
      const step = 46;
      if (o.w > o.h) {
        for (let x = o.x; x < o.x + o.w; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, o.y);
          ctx.lineTo(x, o.y + o.h);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.h / 2);
        ctx.lineTo(o.x + o.w, o.y + o.h / 2);
        ctx.stroke();
      } else {
        for (let y = o.y; y < o.y + o.h; y += step) {
          ctx.beginPath();
          ctx.moveTo(o.x, y);
          ctx.lineTo(o.x + o.w, y);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(o.x + o.w / 2, o.y);
        ctx.lineTo(o.x + o.w / 2, o.y + o.h);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.03)';
      ctx.fillRect(o.x, o.y, o.w, 3);
      return;
    }

    if (o.kind === 'fence') {
      const vertical = o.h > o.w;
      ctx.fillStyle = 'rgba(0,0,0,.32)';
      ctx.fillRect(o.x + 5, o.y + 7, o.w, o.h);
      ctx.fillStyle = '#33271a';
      if (vertical) {
        ctx.fillRect(o.x + o.w / 2 - 3, o.y, 6, o.h);
        ctx.fillRect(o.x + 1, o.y + o.h / 2 - 4, o.w - 2, 5);
        for (let y = o.y + 6; y < o.y + o.h; y += 34) {
          ctx.fillStyle = '#4a3a24';
          ctx.fillRect(o.x + 1, y, o.w - 2, 4);
        }
      } else {
        ctx.fillRect(o.x, o.y + o.h / 2 - 3, o.w, 6);
        ctx.fillRect(o.x + o.w / 2 - 4, o.y + 1, 5, o.h - 2);
        for (let x = o.x + 6; x < o.x + o.w; x += 34) {
          ctx.fillStyle = '#4a3a24';
          ctx.fillRect(x, o.y + 1, 4, o.h - 2);
        }
      }
      return;
    }

    if (o.kind === 'crate') {
      const hurt = o.maxHp ? o.hp / o.maxHp : 1;
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(o.x + 6, o.y + 8, o.w, o.h);
      ctx.fillStyle = '#3e2f1b';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeStyle = '#5b4628';
      ctx.lineWidth = 3;
      ctx.strokeRect(o.x + 3, o.y + 3, o.w - 6, o.h - 6);
      ctx.beginPath();
      ctx.moveTo(o.x + 4, o.y + 4);
      ctx.lineTo(o.x + o.w - 4, o.y + o.h - 4);
      ctx.moveTo(o.x + o.w - 4, o.y + 4);
      ctx.lineTo(o.x + 4, o.y + o.h - 4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,220,160,.06)';
      ctx.fillRect(o.x + 3, o.y + 3, o.w - 6, 3);
      if (hurt < 0.66) {
        ctx.strokeStyle = 'rgba(12,8,5,.75)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x + o.w * 0.22, o.y + 6);
        ctx.lineTo(o.x + o.w * 0.35, o.y + o.h * 0.42);
        ctx.lineTo(o.x + o.w * 0.24, o.y + o.h * 0.7);
        ctx.lineTo(o.x + o.w * 0.4, o.y + o.h - 5);
        if (hurt < 0.33) {
          ctx.moveTo(o.x + o.w * 0.7, o.y + 5);
          ctx.lineTo(o.x + o.w * 0.62, o.y + o.h * 0.35);
          ctx.lineTo(o.x + o.w * 0.76, o.y + o.h * 0.62);
          ctx.lineTo(o.x + o.w * 0.66, o.y + o.h - 6);
        }
        ctx.stroke();
      }
      return;
    }

    if (o.kind === 'well') {
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      const R = o.w * 0.5;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath();
      ctx.ellipse(cx + 7, cy + 11, R * 1.1, R, 0, 0, G.TAU);
      ctx.fill();
      // stone rim
      ctx.fillStyle = '#46473c';
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, G.TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,200,.05)';
      ctx.strokeStyle = 'rgba(255,240,200,.08)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 4, R * 0.9, Math.PI, Math.PI * 1.7);
      ctx.stroke();
      // joints
      ctx.strokeStyle = 'rgba(0,0,0,.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * G.TAU + 0.2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R * 0.36, cy + Math.sin(a) * R * 0.36);
        ctx.lineTo(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98);
        ctx.stroke();
      }
      // water
      ctx.fillStyle = '#05090a';
      ctx.beginPath();
      ctx.arc(cx, cy, R * 0.7, 0, G.TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,160,170,.07)';
      ctx.beginPath();
      ctx.ellipse(cx - 9, cy - 7, R * 0.3, R * 0.14, 0.5, 0, G.TAU);
      ctx.fill();
      // wooden bar
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.fillRect(cx - R * 1.04, cy - 15, R * 2.08, 12);
      ctx.fillStyle = '#5a4226';
      ctx.fillRect(cx - R * 1.02, cy - 19, R * 2.04, 9);
      ctx.fillStyle = 'rgba(255,220,160,.1)';
      ctx.fillRect(cx - R * 1.02, cy - 19, R * 2.04, 2);
      // rope + bucket
      ctx.strokeStyle = '#7a6743';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy + 2);
      ctx.stroke();
      ctx.fillStyle = '#5b4a2e';
      ctx.fillRect(cx - 7, cy + 1, 14, 11);
      ctx.fillStyle = 'rgba(0,0,0,.4)';
      ctx.fillRect(cx - 7, cy + 8, 14, 4);
      return;
    }

    if (o.kind === 'tree') {
      ctx.fillStyle = 'rgba(0,0,0,.38)';
      ctx.beginPath();
      ctx.ellipse(o.cx + 16, o.cy + 18, o.cr * 0.9, o.cr * 0.55, 0.2, 0, G.TAU);
      ctx.fill();
      ctx.fillStyle = '#2a2116';
      ctx.fillRect(o.x, o.y, o.w, o.h);
      return;
    }
  };

  G.damageCrate = function (o, dmg) {
    if (!o || o.kind !== 'crate' || !(o.hp > 0)) return;
    o.hp -= dmg;
    const cx = o.x + o.w / 2;
    const cy = o.y + o.h / 2;
    if (o.hp > 0) {
      G.fx.spawnDust(cx, cy, 3, '126,96,58');
      return;
    }
    const S = G.St;
    const i = S.world.solids.indexOf(o);
    if (i >= 0) S.world.solids.splice(i, 1);
    G.fx.spawnDust(cx, cy, 18, '116,86,52');
    G.fx.spawnDust(cx, cy, 8, '54,40,24');
    G.fx.spawnRing(cx, cy, o.w * 0.55);
    G.fx.shake(0.16, 4);
    G.audio.hit(false);
    const roll = Math.random();
    if (roll < 0.55) G.fx.dropPickup(cx, cy, 'ammo');
    else if (roll < 0.8) G.fx.dropPickup(cx, cy, 'herb');
    else G.fx.dropPickup(cx, cy, 'treasure');
  };

  G.drawCanopy = function (ctx, o, time) {
    const sway = Math.sin(time * 0.5 + o.seed * 3) * 3;
    const cx = o.cx + sway;
    const cy = o.cy;
    const r = o.cr;
    ctx.fillStyle = 'rgba(10,16,11,.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, G.TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(27,40,24,.95)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.16, cy - r * 0.12, r * 0.82, 0, G.TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(38,54,33,.9)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy - r * 0.26, r * 0.52, 0, G.TAU);
    ctx.arc(cx + r * 0.24, cy - r * 0.1, r * 0.44, 0, G.TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,150,100,.08)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const a = o.seed + i * 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.1, cy - r * 0.1);
      ctx.lineTo(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.55);
      ctx.stroke();
    }
  };
})();
