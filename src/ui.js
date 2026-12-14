/* ============================================================
   UI: HUD, screens, shop, inventory, results
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});
  const fmt = (n) => Math.floor(n).toLocaleString('ru-RU').replace(/\u00A0/g, ' ');

  const ui = {
    el: {},
    game: null,
    shopCb: null,
    bannerTimer: 0,
    charId: 'leon',
    compId: 'ada',
    cache: {},

    init(game) {
      this.game = game;
      const $ = (id) => document.getElementById(id);
      this.el = {
        hud: $('hud'),
        hpFill: $('hpFill'), hpNum: $('hpNum'), hpMax: $('hpMax'),
        stFill: $('stFill'), herbNum: $('herbNum'),
        heroName: $('heroName'), heroRole: $('heroRole'),
        money: $('money'), waveInfo: $('waveInfo'), objective: $('objective'),
        weaponName: $('weaponName'), ammoMag: $('ammoMag'), ammoRes: $('ammoRes'),
        slots: $('slots'), reloadNote: $('reloadNote'),
        banner: $('banner'), log: $('log'),
        hurt: $('hurt'), lowhp: $('lowhp'),
        shopGrid: $('shopGrid'), shopMoney: $('shopMoney'),
        record: $('record'),
        invBody: $('invBody'),
        goStats: $('goStats'), goLine: $('goLine'),
        winStats: $('winStats'),
        charGrid: $('charGrid'), charPerk: $('charPerk'),
        compGrid: $('compGrid'), compNote: $('compNote'),
        compHud: $('compHud'), compName: $('compName'), compState: $('compState'),
        compHpFill: $('compHpFill'),
        screens: document.querySelectorAll('.screen'),
      };

      this.buildCharacters();
      if (this.el.charGrid) {
        this.el.charGrid.addEventListener('click', (e) => {
          const card = e.target.closest('[data-char]');
          if (!card) return;
          const id = card.getAttribute('data-char');
          if (game.selectCharacter) game.selectCharacter(id);
          else this.setCharacter(id);
        });
      }
      if (this.el.compGrid) {
        this.el.compGrid.addEventListener('click', (e) => {
          const card = e.target.closest('[data-comp]');
          if (!card) return;
          const id = card.getAttribute('data-comp');
          if (game.selectCompanion) game.selectCompanion(id);
          else this.setCompanion(id);
        });
      }

      $('btnStart').addEventListener('click', () => game.startGame());
      $('btnHowTo').addEventListener('click', () => {
        const cols = document.querySelector('.menu-cols');
        if (cols) cols.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      $('btnShopDone').addEventListener('click', () => game.leaveShop());
      $('btnResume').addEventListener('click', () => game.resume());
      $('btnRestart').addEventListener('click', () => game.restart());
      $('btnQuit').addEventListener('click', () => game.toMenu());
      $('btnInvClose').addEventListener('click', () => game.closeInventory());
      $('btnRetry').addEventListener('click', () => game.restart());
      $('btnGoMenu').addEventListener('click', () => game.toMenu());
      $('btnWinAgain').addEventListener('click', () => game.restart());
      $('btnWinMenu').addEventListener('click', () => game.toMenu());

      this.el.shopGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-buy]');
        if (!btn || btn.disabled) return;
        const idx = parseInt(btn.getAttribute('data-buy'), 10);
        if (this.shopCb) this.shopCb(idx);
      });

      this.updateRecord();
    },

    /* ---------------- hero select ---------------- */
    buildCharacters() {
      const grid = this.el.charGrid;
      if (!grid) return;
      grid.innerHTML = G.CHAR_ORDER.map((id) => {
        const ch = G.CHARACTERS[id];
        const hpW = Math.round((ch.hp / 135) * 100);
        const spW = Math.round((ch.speed / 224) * 100);
        const stW = Math.round((ch.stamina / 125) * 100);
        return `<button class="char-card" data-char="${id}" style="--accent:${ch.accent}" title="${ch.desc}">
          <span class="char-avatar">${ch.name.charAt(0)}</span>
          <span class="char-info">
            <span class="char-name">${ch.name.toUpperCase()}</span>
            <span class="char-role">${ch.role}</span>
            <span class="char-bars">
              <span class="cb"><i class="hp" style="width:${hpW}%"></i></span>
              <span class="cb"><i class="sp" style="width:${spW}%"></i></span>
              <span class="cb"><i class="st" style="width:${stW}%"></i></span>
            </span>
          </span>
        </button>`;
      }).join('');
      this.setCharacter(this.charId);
    },

    buildCompanions() {
      const grid = this.el.compGrid;
      if (!grid) return;
      const pool = G.CHAR_ORDER.filter((id) => id !== this.charId);
      const ids = pool.concat(['none']);

      grid.innerHTML = ids.map((id) => {
        if (id === 'none') {
          return `<button class="comp-card solo" data-comp="none" title="Идти одному">
            <span class="char-avatar">—</span>
            <span class="comp-info">
              <span class="char-name">ОДИН</span>
              <span class="char-role">без напарника</span>
            </span>
          </button>`;
        }
        const ch = G.CHARACTERS[id];
        const cfg = G.COMPANION_CFG[id] || {};
        const w = G.WEAPONS[cfg.weapon] || { short: '—' };
        return `<button class="comp-card" data-comp="${id}" style="--accent:${ch.accent}" title="${ch.name}: ${ch.role}">
          <span class="char-avatar">${ch.name.charAt(0)}</span>
          <span class="comp-info">
            <span class="char-name">${ch.name.toUpperCase()}</span>
            <span class="char-role">${ch.role} · ${w.short}</span>
          </span>
        </button>`;
      }).join('');

      if (this.compId !== 'none' && ids.indexOf(this.compId) === -1) {
        this.compId = pool[0] || 'none';
      }
      this.setCompanion(this.compId);
    },

    setCompanion(id) {
      if (id !== 'none' && !G.CHARACTERS[id]) id = 'none';
      if (id === this.charId) id = 'none';
      this.compId = id;

      if (this.el.compGrid) {
        this.el.compGrid.querySelectorAll('[data-comp]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-comp') === id);
        });
      }

      if (this.el.compNote) {
        if (id === 'none' || !G.CHARACTERS[id]) {
          this.el.compNote.textContent = 'Один в темноте: тише, но прикрывать некому';
        } else {
          const ch = G.CHARACTERS[id];
          const cfg = G.COMPANION_CFG[id] || {};
          const w = G.WEAPONS[cfg.weapon] || { short: '—' };
          this.el.compNote.textContent = `${ch.name}: ${w.short} · ${cfg.line || ch.role}`;
        }
      }
    },

    setCharacter(id) {
      if (!G.CHARACTERS[id]) id = 'leon';
      this.charId = id;
      const ch = G.CHARACTERS[id];
      if (this.el.charGrid) {
        this.el.charGrid.querySelectorAll('[data-char]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-char') === id);
        });
      }
      if (this.el.charPerk && ch) this.el.charPerk.textContent = `${ch.name}: ${ch.perkText}`;
      if (this.el.heroName && ch) this.el.heroName.textContent = ch.name.toUpperCase();
      if (this.el.heroRole && ch) this.el.heroRole.textContent = ch.role;
      this.buildCompanions();
    },

    updateRecord() {
      let best = null;
      try {
        best = JSON.parse(localStorage.getItem('re4like_best') || 'null');
      } catch (e) { best = null; }
      if (!best) {
        this.el.record.textContent = 'Лучший результат: —';
        return;
      }
      const t = Math.round(best.time || 0);
      const mm = String(Math.floor(t / 60)).padStart(2, '0');
      const ss = String(t % 60).padStart(2, '0');
      this.el.record.textContent = best.win
        ? `Лучший результат: деревня зачищена за ${mm}:${ss}`
        : `Лучший результат: ${best.wave || 1} раунд, ${best.kills || 0} убийств`;
    },

    showScreen(name) {
      this.el.screens.forEach((s) => s.classList.remove('active'));
      if (!name) return;
      const el = document.getElementById('screen-' + name);
      if (el) el.classList.add('active');
    },

    setHudVisible(v) {
      this.el.hud.classList.toggle('hidden', !v);
    },

    /* ---------------- HUD ---------------- */
    sync(p, gs) {
      const e = this.el;
      const c = this.cache;

      if (c.hero !== p.charId) {
        c.hero = p.charId;
        e.heroName.textContent = (p.charName || 'ЛЕОН').toUpperCase();
        e.heroRole.textContent = p.charRole || '';
      }

      const comp = G.St.companion;
      if (e.compHud) {
        if (!comp) {
          if (c.compShown !== 0) {
            c.compShown = 0;
            e.compHud.classList.add('hidden');
          }
        } else {
          if (c.compShown !== 1) {
            c.compShown = 1;
            e.compHud.classList.remove('hidden');
          }
          if (c.compName !== comp.charId) {
            c.compName = comp.charId;
            e.compName.textContent = comp.charName.toUpperCase();
          }
          const state = comp.down ? 'РАНЕН · E'
            : comp.stance === 'hold' ? 'ДЕРЖИТ ПОЗИЦИЮ'
              : comp.target ? 'В БОЮ' : 'РЯДОМ';
          if (c.compState !== state) {
            c.compState = state;
            e.compState.textContent = state;
          }
          e.compHud.classList.toggle('down', comp.down);
          e.compHud.classList.toggle('hold', !comp.down && comp.stance === 'hold');
          const chp = Math.max(0, Math.round((comp.hp / comp.maxHp) * 100));
          if (c.compHp !== chp) {
            c.compHp = chp;
            e.compHpFill.style.width = chp + '%';
          }
        }
      }

      const hpPct = Math.max(0, (p.hp / p.maxHp) * 100);
      if (c.hp !== Math.round(hpPct)) {
        c.hp = Math.round(hpPct);
        e.hpFill.style.width = hpPct + '%';
      }
      if (c.hpNum !== Math.ceil(p.hp)) {
        c.hpNum = Math.ceil(p.hp);
        e.hpNum.textContent = c.hpNum;
      }
      if (c.hpMax !== p.maxHp) {
        c.hpMax = p.maxHp;
        e.hpMax.textContent = p.maxHp;
      }
      const stPct = Math.max(0, (p.stamina / p.maxStamina) * 100);
      if (c.st !== Math.round(stPct)) {
        c.st = Math.round(stPct);
        e.stFill.style.width = stPct + '%';
      }
      if (c.herbs !== p.herbs) {
        c.herbs = p.herbs;
        e.herbNum.textContent = p.herbs;
      }
      if (c.money !== Math.floor(p.money)) {
        c.money = Math.floor(p.money);
        e.money.innerHTML = fmt(p.money) + ' <i>₧</i>';
      }
      const waveTxt = gs.waveLabel || '';
      if (c.wave !== waveTxt) {
        c.wave = waveTxt;
        e.waveInfo.textContent = waveTxt;
      }
      const ob = gs.objective || '';
      if (c.obj !== ob) {
        c.obj = ob;
        e.objective.textContent = ob;
      }

      const st = p.weapons[p.current];
      const w = G.WEAPONS[p.current];
      if (c.wname !== w.name) {
        c.wname = w.name;
        e.weaponName.textContent = w.name;
      }
      if (c.mag !== st.mag || c.res !== st.reserve) {
        c.mag = st.mag;
        c.res = st.reserve;
        e.ammoMag.textContent = st.mag;
        e.ammoRes.textContent = st.reserve;
        e.ammoMag.classList.toggle('empty', st.mag === 0);
      }

      const slotKey = p.current + '|' + G.WEAPON_ORDER.map((k) => p.weapons[k].owned ? 1 : 0).join('');
      if (c.slots !== slotKey) {
        c.slots = slotKey;
        e.slots.innerHTML = G.WEAPON_ORDER.map((id, i) => {
          const owned = p.weapons[id].owned;
          const active = p.current === id;
          return `<div class="slot ${owned ? 'owned' : 'locked'} ${active ? 'active' : ''}" title="${G.WEAPONS[id].name}">${i + 1}</div>`;
        }).join('');
      }

      let note = '';
      if (p.reloading > 0) {
        const total = st.reloadTime || 1;
        const pctNow = Math.round((1 - p.reloading / total) * 100);
        note = `перезарядка ${pctNow}%`;
      } else if (st.mag === 0 && st.reserve === 0) {
        note = 'нет патронов';
      } else if (st.mag === 0) {
        note = 'нажми R';
      }
      if (c.note !== note) {
        c.note = note;
        e.reloadNote.textContent = note;
        e.reloadNote.style.color = note === 'нет патронов' ? '#d05353' : '';
      }

      if (hpPct < 30) e.lowhp.classList.add('on');
      else e.lowhp.classList.remove('on');
    },

    flashHurt(alpha) {
      this.el.hurt.style.opacity = alpha.toFixed(2);
    },

    banner(title, sub, ms) {
      const e = this.el;
      e.banner.querySelector('.banner-title').textContent = title || '';
      e.banner.querySelector('.banner-sub').textContent = sub || '';
      e.banner.classList.add('show');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => e.banner.classList.remove('show'), ms || 2400);
    },

    log(text, bad) {
      const el = document.createElement('div');
      el.className = 'log-entry' + (bad ? ' bad' : '');
      el.textContent = text;
      this.el.log.appendChild(el);
      setTimeout(() => el.remove(), 2900);
      while (this.el.log.children.length > 6) {
        this.el.log.firstChild.remove();
      }
    },

    /* ---------------- shop ---------------- */
    renderShop(items, money, onBuy) {
      this.shopCb = onBuy;
      this.el.shopMoney.innerHTML = fmt(money) + ' <i>₧</i>';
      this.el.shopGrid.innerHTML = items.map((it, i) => {
        const available = it.can();
        const afford = money >= it.price;
        return `<div class="shop-item ${available ? '' : 'unavailable'}">
          <div class="si-name">${it.name}${it.tag ? `<span class="si-tag">${it.tag}</span>` : ''}</div>
          <div class="si-desc">${it.desc}</div>
          <div class="si-buy">
            <span class="si-price ${afford ? '' : 'cant'}">${fmt(it.price)} ₧</span>
            <button data-buy="${i}" ${available && afford ? '' : 'disabled'}>Купить</button>
          </div>
        </div>`;
      }).join('');
    },

    /* ---------------- inventory ---------------- */
    renderInventory(p, onSwitch) {
      const rows = G.WEAPON_ORDER.map((id) => {
        const w = G.WEAPONS[id];
        const st = p.weapons[id];
        if (!st.owned) {
          return `<div class="inv-card"><h3>${w.name}</h3><p>Не куплено. Ищи торговца между раундами.</p></div>`;
        }
        const up = p.up[id] || 0;
        return `<div class="inv-card ${p.current === id ? 'active' : ''}">
          <h3>${w.name}</h3>
          <p>Урон: <b>${Math.round(w.dmg + (w.dmgUp || 0) * up)}</b> · Магазин: ${st.mag} / ${st.magSize}<br>
          Запас: ${st.reserve} патронов<br>
          Улучшений: ${up}/${w.maxUp}</p>
          <button class="btn small" data-equip="${id}" ${p.current === id ? 'disabled' : ''}>В руки</button>
        </div>`;
      }).join('');

      this.el.invBody.innerHTML = `
        <div class="inv-grid">
          ${rows}
          <div class="inv-card">
            <h3>Травы</h3>
            <p class="big">${p.herbs} 🌿</p>
            <p>Восстанавливают ${G.HERB_HEAL} HP. Клавиша Q в бою.</p>
          </div>
          <div class="inv-card">
            <h3>Пессеты</h3>
            <p class="big">${fmt(p.money)} ₧</p>
            <p>Убийства и находки. Трать у торговца.</p>
          </div>
          ${G.St.companion ? `<div class="inv-card ${G.St.companion.down ? 'active' : ''}">
            <h3>Напарник: ${G.St.companion.charName}</h3>
            <p>HP: <b>${Math.ceil(G.St.companion.hp)}</b> / ${G.St.companion.maxHp}<br>
            ${G.St.companion.down
              ? 'Ранен. Подойди и зажми <b>E</b>, чтобы поднять.'
              : `Стиль: ${G.St.companion.stance === 'hold' ? 'держит позицию' : 'идёт следом'}.<br>
                 Клавиша <b>F</b> — сменить приказ.`}</p>
          </div>` : ''}
        </div>`;

      this.el.invBody.querySelectorAll('[data-equip]').forEach((btn) => {
        btn.addEventListener('click', () => onSwitch(btn.getAttribute('data-equip')));
      });
    },

    /* ---------------- results ---------------- */
    _statsHtml(p, gs) {
      const t = Math.max(0, Math.round(gs.time || 0));
      const mm = String(Math.floor(t / 60)).padStart(2, '0');
      const ss = String(t % 60).padStart(2, '0');
      const acc = p.shotsFired > 0 ? Math.round((p.shotsHit / p.shotsFired) * 100) : 0;
      const comp = G.St.companion;
      const rows = [
        ['Герой', `${p.charName || '—'} · ${p.charRole || ''}`],
        ['Напарник', comp ? `${comp.charName} · ${comp.charRole}` : 'один'],
        ['Убито врагов', p.kills],
        ['В голову', p.headshots],
        ['Точность', acc + '%'],
        ['Пессет собрано', fmt(p.moneyEarned || 0) + ' ₧'],
        ['Время', mm + ':' + ss],
        ['Дошёл до раунда', (gs.reachedWave || 1) + ' / ' + G.TOTAL_WAVES],
      ];
      return rows.map((r) => `<span>${r[0]}</span><span>${r[1]}</span>`).join('');
    },

    showGameOver(p, gs) {
      this.el.goStats.innerHTML = this._statsHtml(p, gs);
      this.el.goLine.textContent = gs.deathLine || 'Деревня забрала ещё одного чужака.';
      this.showScreen('gameover');
    },

    showVictory(p, gs) {
      this.el.winStats.innerHTML = this._statsHtml(p, gs);
      this.showScreen('victory');
    },
  };

  G.ui = ui;
})();
