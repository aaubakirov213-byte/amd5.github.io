/* ============================================================
   Data: weapons, heroes, enemies, waves, merchant stock
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});

  G.HERB_HEAL = 45;

  G.WEAPONS = {
    handgun: {
      id: 'handgun', name: 'Пистолет «Красный 9»', short: 'Пистолет',
      dmg: 26, dmgUp: 7, maxUp: 3,
      pellets: 1, spread: 0.024, mag: 10, reload: 1.15, fireDelay: 0.24,
      range: 900, pierce: 0, knock: 130, crit: 2.5, shake: 4, sound: 'handgun',
      muzzle: 41, startReserve: 60,
      desc: 'Стартовый пистолет. Надёжен, но патронов всегда мало.',
      ammoName: 'Патроны 9 мм', ammoPack: 18, ammoPrice: 180,
      ammoDesc: 'Запас для пистолета. Пригодится всегда.',
      upPrice: 850,
    },
    shotgun: {
      id: 'shotgun', name: 'Дробовик W-870', short: 'Дробовик',
      dmg: 14, dmgUp: 4, maxUp: 2,
      pellets: 6, spread: 0.17, mag: 5, reload: 2.0, fireDelay: 0.78,
      range: 520, pierce: 0, knock: 620, crit: 1.6, shake: 11, sound: 'shotgun',
      falloff: true, muzzle: 53, startReserve: 12, shopPrice: 1500,
      desc: 'Шесть картечин за выстрел. Сносит толпу и отбрасывает.',
      ammoName: 'Патроны 12 кал.', ammoPack: 8, ammoPrice: 320,
      ammoDesc: 'Для дробовика W-870.',
      upPrice: 950,
    },
    rifle: {
      id: 'rifle', name: 'Винтовка SR M1903', short: 'Винтовка',
      dmg: 115, dmgUp: 70, maxUp: 2,
      pellets: 1, spread: 0.005, mag: 4, reload: 2.5, fireDelay: 1.05,
      range: 1700, pierce: 2, knock: 240, crit: 2.8, shake: 13, sound: 'rifle',
      muzzle: 65, startReserve: 8, shopPrice: 2600,
      desc: 'Пробивает насквозь. Попадание в голову — почти всегда смерть.',
      ammoName: 'Патроны .30-06', ammoPack: 6, ammoPrice: 460,
      ammoDesc: 'Для винтовки SR M1903.',
      upPrice: 1300,
    },
    smg: {
      id: 'smg', name: 'Автомат TMP', short: 'TMP',
      dmg: 12, dmgUp: 4, maxUp: 3,
      pellets: 1, spread: 0.075, mag: 30, reload: 1.7, fireDelay: 0.08,
      range: 820, pierce: 0, knock: 38, crit: 1.8, shake: 2.5, sound: 'smg',
      muzzle: 45, startReserve: 30, shopPrice: 1900,
      desc: 'Шквал свинца. Слабее за патрон, но очередь решает.',
      ammoName: 'Патроны 9 мм (TMP)', ammoPack: 24, ammoPrice: 300,
      ammoDesc: 'Магазин для автомата TMP.',
      upPrice: 900,
    },
    magnum: {
      id: 'magnum', name: 'Магнум «Брокен Баттерфляй»', short: 'Магнум',
      dmg: 240, dmgUp: 90, maxUp: 2,
      pellets: 1, spread: 0.006, mag: 6, reload: 2.7, fireDelay: 0.95,
      range: 1500, pierce: 3, knock: 560, crit: 3.2, shake: 15, sound: 'magnum',
      muzzle: 47, startReserve: 6, shopPrice: 3600,
      desc: 'Револьвер .45. Пробивает насквозь и сносит всё, что стоит.',
      ammoName: 'Патроны .45 Magnum', ammoPack: 6, ammoPrice: 560,
      ammoDesc: 'Для револьвера «Брокен Баттерфляй».',
      upPrice: 1500,
    },
    mine: {
      id: 'mine', name: 'Метатель мин', short: 'Мины',
      dmg: 200, dmgUp: 90, maxUp: 2,
      pellets: 1, spread: 0.012, mag: 4, reload: 2.4, fireDelay: 0.95,
      range: 760, pierce: 0, knock: 0, crit: 1.0, shake: 7, sound: 'mine',
      muzzle: 50, startReserve: 4, shopPrice: 2800,
      splash: { radius: 136, knock: 780 },
      desc: 'Мина летит в цель и взрывается. Один выстрел — куча трупов.',
      ammoName: 'Минные заряды', ammoPack: 3, ammoPrice: 420,
      ammoDesc: 'Для метателя мин. Взрывается по площади.',
      upPrice: 1100,
    },
  };

  G.WEAPON_ORDER = ['handgun', 'shotgun', 'rifle', 'smg', 'magnum', 'mine'];

  /* ---------------- heroes ---------------- */
  G.CHARACTERS = {
    leon: {
      id: 'leon', name: 'Леон', role: 'Универсал',
      desc: 'Ровные характеристики и лучший контроль отдачи.',
      perkText: 'Крит +0.2 · разброс −10%',
      hp: 100, stamina: 100, speed: 208, runSpeed: 312,
      perks: { crit: 0.2, spread: 0.9 },
      accent: '#c89a58',
      pal: {
        skin: '#d8b089', shade: '#b58a60', hair: '#6b4726', hairStyle: 'short',
        cloth: '#6f4a2c', panel: '#8a5c36', shoulder: '#7a5130',
        sleeve: '#6f4a2c', arm: '#4f3320', glove: '#2f2a24',
        collar: '#a83026', belt: '#2c2118', leg: '#252b34', boot: '#141820',
        strap: '#3a2b1d', metal: '#b9a06a', build: 1, style: 'leon',
      },
    },
    ada: {
      id: 'ada', name: 'Ада', role: 'Скорость',
      desc: 'Быстрая и точная. Меньше здоровья, больше мобильности.',
      perkText: 'Скорость +8% · разброс −20% · перезарядка −15%',
      hp: 90, stamina: 125, speed: 224, runSpeed: 338,
      perks: { spread: 0.8, reload: 0.85 },
      accent: '#d4404e',
      pal: {
        skin: '#e7c3a3', shade: '#c89a78', hair: '#171115', hairStyle: 'bun',
        cloth: '#8c1f2b', panel: '#a32634', shoulder: '#701722',
        sleeve: '#8c1f2b', arm: '#5e1a22', glove: '#1b1216',
        collar: null, belt: '#1e1418', leg: '#2a161c', boot: '#120c10',
        strap: '#d9b25c', metal: '#e0c078', build: 0.94, style: 'ada', dress: true,
      },
    },
    chris: {
      id: 'chris', name: 'Крис', role: 'Танк',
      desc: 'Ходячая стена. Медленнее, но переживёт больше.',
      perkText: 'HP +35 · удар ногой ×1.7 · урон +5%',
      hp: 135, stamina: 90, speed: 190, runSpeed: 286,
      perks: { kick: 1.7, kickRadius: 1.2, dmg: 1.05 },
      accent: '#87a35c',
      pal: {
        skin: '#cda47d', shade: '#a97f5a', hair: '#34261a', hairStyle: 'short',
        cloth: '#3f4a33', panel: '#55624a', shoulder: '#303d27',
        sleeve: '#465138', arm: '#2d3624', glove: '#1e2419',
        collar: '#2a3022', belt: '#24281d', leg: '#22281d', boot: '#131710',
        strap: '#2a3022', metal: '#8fa35a', build: 1.12, style: 'chris', vest: true,
      },
    },
    ethan: {
      id: 'ethan', name: 'Итан', role: 'Выживание',
      desc: 'Мастер выживания. Травы лечат сильнее.',
      perkText: 'HP +10 · травы +25 HP',
      hp: 110, stamina: 105, speed: 204, runSpeed: 308,
      perks: { herb: 25 },
      accent: '#8fa3b0',
      pal: {
        skin: '#d2ad89', shade: '#ae8965', hair: '#43342a', hairStyle: 'messy',
        cloth: '#45505a', panel: '#59656f', shoulder: '#3b454d',
        sleeve: '#4a545c', arm: '#333f48', glove: '#262b2e',
        collar: '#2b343a', belt: '#262b2e', leg: '#242a2f', boot: '#15181b',
        strap: '#333d44', metal: '#8fa3b0', build: 1, style: 'ethan',
      },
    },
  };
  G.CHAR_ORDER = ['leon', 'ada', 'chris', 'ethan'];

  /* ---------------- companions ---------------- */
  // Напарник — второй герой под управлением ИИ. Оружие и стиль боя
  // подобраны под характер персонажа, а не под инвентарь игрока.
  G.COMPANION_CFG = {
    leon: {
      weapon: 'handgun', sound: 'handgun', hp: 100, speed: 198, follow: 112,
      dmg: 22, fireDelay: 0.34, range: 560, spread: 0.035, crit: 2.0,
      knock: 110, mag: 12, headChance: 0.14, line: 'Держись рядом.',
    },
    ada: {
      weapon: 'smg', sound: 'smg', hp: 80, speed: 216, follow: 128,
      dmg: 9, fireDelay: 0.15, range: 520, spread: 0.075, crit: 1.6,
      knock: 28, mag: 24, headChance: 0.08, line: 'Не отставай.',
    },
    chris: {
      weapon: 'shotgun', sound: 'shotgun', hp: 150, speed: 174, follow: 96,
      dmg: 13, pellets: 5, fireDelay: 0.95, range: 390, spread: 0.18,
      crit: 1.4, knock: 420, mag: 5, headChance: 0.05, line: 'Я прикрою.',
    },
    ethan: {
      weapon: 'handgun', sound: 'handgun', hp: 120, speed: 192, follow: 116,
      dmg: 18, fireDelay: 0.42, range: 520, spread: 0.05, crit: 1.8,
      knock: 90, mag: 10, headChance: 0.1, line: 'Только не по своим.',
    },
  };

  G.ENEMY_CFG = {
    villager: {
      name: 'Селянин', hp: 70, speed: 96, dmg: 12, r: 15, reach: 39,
      windup: 0.42, recover: 0.55, cd: 1.0, money: 110,
      skin: '#b29b7e', cloth: '#5b4a34', blood: '120,18,20',
    },
    torch: {
      name: 'Факельщик', hp: 55, speed: 128, dmg: 15, r: 14, reach: 37,
      windup: 0.30, recover: 0.45, cd: 0.85, money: 155,
      skin: '#bfa487', cloth: '#6a3f22', blood: '130,20,20', glow: true,
    },
    brute: {
      name: 'Громила', hp: 270, speed: 74, dmg: 28, r: 22, reach: 48,
      windup: 0.62, recover: 0.9, cd: 1.35, money: 340,
      skin: '#a58d74', cloth: '#3f3326', blood: '110,16,18', big: true,
    },
    boss: {
      name: 'Доктор Сальвадор', hp: 1250, speed: 92, dmg: 40, r: 27, reach: 58,
      windup: 0.50, recover: 0.75, cd: 1.05, money: 2400,
      skin: '#ab9279', cloth: '#4a1d1a', blood: '120,14,16', big: true, boss: true,
    },
  };

  G.WAVES = [
    {
      name: 'ДЕРЕВНЯ', sub: 'Они уже услышали тебя',
      queue: [['villager', 4], ['torch', 1]],
    },
    {
      name: 'НОЧЬ', sub: 'Толпа сходится к площади',
      queue: [['villager', 6], ['torch', 2]],
    },
    {
      name: 'ОХОТА', sub: 'Не подпускай их близко',
      queue: [['villager', 8], ['torch', 3], ['brute', 1]],
    },
    {
      name: 'ОСАДА', sub: 'Дом не спасёт. Беги.',
      queue: [['villager', 9], ['torch', 4], ['brute', 2]],
    },
    {
      name: 'ЦЕПНАЯ ПИЛА', sub: 'Он идёт за тобой',
      queue: [['torch', 4], ['brute', 2], ['boss', 1]],
    },
  ];
  G.TOTAL_WAVES = G.WAVES.length;

  G.getShopItems = function (p) {
    const out = [];

    // ammo for every weapon
    for (const id of G.WEAPON_ORDER) {
      const def = G.WEAPONS[id];
      out.push({
        id: id + 'ammo',
        name: def.ammoName,
        tag: '×' + def.ammoPack,
        desc: def.ammoDesc,
        price: def.ammoPrice,
        can: () => id === 'handgun' || p.weapons[id].owned,
        buy: () => { p.weapons[id].reserve += def.ammoPack; },
      });
    }

    // consumables
    out.push({
      id: 'herb', name: 'Зелёная трава', tag: '+1',
      desc: `Восстанавливает ${G.HERB_HEAL} HP по клавише Q.`, price: 260,
      can: () => true,
      buy: () => { p.herbs += 1; },
    });
    out.push({
      id: 'heal', name: 'Первая помощь', tag: 'FULL',
      desc: 'Полностью восстанавливает здоровье.', price: 600,
      can: () => p.hp < p.maxHp,
      buy: () => { p.hp = p.maxHp; },
    });

    // companion support
    const comp = G.St && G.St.companion;
    out.push({
      id: 'compheal', name: 'Напарник: аптечка', tag: 'FULL',
      desc: 'Полностью лечит напарника и поднимает его на ноги.', price: 420,
      can: () => !!comp,
      buy: () => {
        comp.down = false;
        comp.hp = comp.maxHp;
        comp.downTimer = 0;
        comp.revive = 0;
        comp.invuln = 1.2;
      },
    });
    out.push({
      id: 'comparmor', name: 'Напарник: броня', tag: '+30 HP',
      desc: 'Напарник становится крепче и лечится полностью.', price: 1250,
      can: () => !!comp && (comp.upArmor || 0) < 2,
      buy: () => {
        comp.upArmor = (comp.upArmor || 0) + 1;
        comp.maxHp += 30;
        comp.hp = comp.maxHp;
        comp.down = false;
        comp.downTimer = 0;
        comp.revive = 0;
        comp.invuln = 1.2;
      },
    });

    // weapons
    for (const id of G.WEAPON_ORDER) {
      if (id === 'handgun') continue;
      const def = G.WEAPONS[id];
      out.push({
        id,
        name: def.name,
        tag: 'NEW',
        desc: def.desc,
        price: def.shopPrice,
        can: () => !p.weapons[id].owned,
        buy: () => {
          const st = p.weapons[id];
          st.owned = true;
          st.mag = def.mag;
          st.reserve = def.startReserve;
          p.current = id;
        },
      });
    }

    // barrel upgrades
    for (const id of G.WEAPON_ORDER) {
      const def = G.WEAPONS[id];
      out.push({
        id: id + 'up',
        name: `${def.short}: усиленный ствол`,
        tag: `DMG +${def.dmgUp}`,
        desc: `Больше урона за выстрел (макс. ${def.maxUp}).`,
        price: def.upPrice,
        can: () => p.weapons[id].owned && (p.up[id] || 0) < def.maxUp,
        buy: () => { p.up[id] = (p.up[id] || 0) + 1; },
      });
    }

    // survivability
    out.push({
      id: 'hpup', name: 'Крепкое здоровье', tag: '+25 HP',
      desc: 'Увеличивает максимум здоровья и лечит полностью.', price: 1400,
      can: () => p.up.health < 2,
      buy: () => { p.up.health += 1; p.maxHp += 25; p.hp = p.maxHp; },
    });
    out.push({
      id: 'stam', name: 'Второе дыхание', tag: '+30',
      desc: 'Больше выносливости — дольше бегать от толпы.', price: 700,
      can: () => p.up.stam < 2,
      buy: () => { p.up.stam += 1; p.maxStamina += 30; p.stamina = p.maxStamina; },
    });

    return out;
  };
})();
