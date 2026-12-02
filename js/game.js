/* DexEVO web — игровая логика (порт из Python-версии, всё синхронно) */
"use strict";

const Game = (function () {
  const KEY = "dexevo_save_v2";
  let S = null;

  /* ================= утилиты ================= */
  const now = () => Date.now() / 1000;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rnd(a, b + 1));       // целое [a,b]
  const chance = (pct) => ri(1, 100) <= pct;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function weighted(entries) {
    // entries: [id, w]
    const total = entries.reduce((s, e) => s + e[1], 0);
    let r = Math.random() * total;
    for (const [id, w] of entries) {
      r -= w;
      if (r <= 0) return id;
    }
    return entries[entries.length - 1][0];
  }

  function xpNeed(level) {
    return Math.floor(80 * Math.pow(level, 1.55));
  }

  function invAdd(inv, item, n) {
    inv[item] = (inv[item] || 0) + n;
    if (inv[item] <= 0) delete inv[item];
  }
  function invRem(inv, item, n = 1) {
    if ((inv[item] || 0) < n) return false;
    inv[item] -= n;
    if (inv[item] <= 0) delete inv[item];
    return true;
  }
  const invCount = (item) => S.inv[item] || 0;
  const bump = (key, n = 1) => { S.stats[key] = (S.stats[key] || 0) + n; };

  /* ================= дефолт состояния ================= */
  function def() {
    return {
      v: 2, name: "Шахтёр", level: 1, xp: 0, money: DATA.START_MONEY, hp: 100,
      pickaxe: 1, speed: 1, luck: 0, plasma: 5,
      energy: DATA.MAX_ENERGY, energyTs: now(),
      mineEnd: 0, mineId: 0,
      lastDaily: "", dailyStreak: 0, lastSpin: 0,
      drill: 0, fuel: 0, drillTs: now(),
      inv: {}, equipment: {}, boosters: [], bosses: {},
      pet: null, expEnd: 0, expKind: "",
      collection: [], achievements: [], stats: {},
      title: "", created: now(),
      clan: null,
      raid: { active: 0, bossIdx: 0, hp: 0, maxHp: 0, cooldown: 0, started: 0 },
      event: { kind: "", until: 0 },
      usedPromos: [],
      toastsSeen: 0,
    };
  }

  /* ================= сохранение ================= */
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* приватный режим */ }
  }
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        S = Object.assign(def(), parsed);
        S.stats = parsed.stats || {};
        S.inv = parsed.inv || {};
        S.raid = Object.assign(def().raid, parsed.raid || {});
        S.event = Object.assign(def().event, parsed.event || {});
      } catch (e) { S = def(); }
    } else {
      S = def();
    }
    think(true);          // обработать офлайн-время
    save();
    return S;
  }
  function reset() {
    S = def();
    save();
    return S;
  }
  function exportSave() { return JSON.stringify(S); }
  function importSave(json) {
    try {
      const parsed = JSON.parse(json);
      if (typeof parsed !== "object" || !parsed.level) return false;
      S = Object.assign(def(), parsed);
      save();
      return true;
    } catch (e) { return false; }
  }

  /* ================= характеристики ================= */
  function equipBonus() {
    const out = { atk: 0, def: 0, hp: 0, setActive: false };
    const w = DATA.WEAPONS[S.equipment.weapon];
    const a = DATA.ARMORS[S.equipment.armor];
    if (w) out.atk += w.atk;
    if (a) { out.def += a.def; out.hp += a.hp; }
    if (w && a && w.set === a.set) {
      out.atk += DATA.SET_BONUS.atk;
      out.def += DATA.SET_BONUS.def;
      out.setActive = true;
    }
    return out;
  }

  function collectionBonus() {
    const out = { atk: 0, def: 0, luck: 0, xpPct: 0 };
    const n = S.collection.length;
    for (const [need, bon] of DATA.COLLECTION_BONUS) {
      if (n >= need) {
        out.atk += bon.atk; out.def += bon.def;
        out.luck += bon.luck; out.xpPct += bon.xpPct;
      }
    }
    return out;
  }

  function clanBonus() {
    if (!S.clan) return { atkPct: 0, defPct: 0, xpPct: 0 };
    const l = S.clan.level;
    return { atkPct: 2 * l, defPct: 2 * l, xpPct: 3 * l };
  }

  function statsOf() {
    const eq = equipBonus();
    const col = collectionBonus();
    const cb = clanBonus();
    let pet = { atk: 0, def: 0, luck: 0 };
    if (S.pet) {
      const base = DATA.PETS[S.pet.id];
      const lvl = S.pet.level;
      pet = { atk: base.atk + lvl - 1,
              def: base.def + Math.floor((lvl - 1) / 2),
              luck: base.luck + Math.floor((lvl - 1) / 2) };
    }
    const st = S.stats;
    const atk = Math.floor((5 + S.level * 2 + eq.atk + (st.rune_atk || 0) + pet.atk) * (1 + cb.atkPct / 100));
    const def = Math.floor((3 + S.level + eq.def + (st.rune_def || 0) + pet.def) * (1 + cb.defPct / 100));
    const luck = S.luck + (st.rune_luck || 0) + pet.luck + col.luck;
    const maxHp = 100 + S.level * 12 + eq.hp;
    const crit = Math.min(50, 5 + Math.floor(luck / 2));
    return { atk, def, luck, maxHp, crit,
             xpPct: col.xpPct + cb.xpPct, setActive: eq.setActive };
  }

  /* ================= энергия / опыт ================= */
  function regenEnergy() {
    const t = now();
    if (S.energy >= DATA.MAX_ENERGY) { S.energy = DATA.MAX_ENERGY; S.energyTs = t; return; }
    const gained = Math.floor((t - S.energyTs) / DATA.ENERGY_REGEN_SEC);
    if (gained > 0) {
      S.energy = Math.min(DATA.MAX_ENERGY, S.energy + gained);
      S.energyTs = S.energyTs + gained * DATA.ENERGY_REGEN_SEC;
    }
  }
  function spendEnergy(n) {
    regenEnergy();
    if (S.energy < n) return false;
    S.energy -= n;
    return true;
  }
  function addXp(n) {
    if (n <= 0) return 0;
    S.xp += n;
    let ups = 0;
    while (S.xp >= xpNeed(S.level)) {
      S.xp -= xpNeed(S.level);
      S.level += 1;
      S.hp = statsOf().maxHp;
      ups += 1;
    }
    return ups;
  }

  function boostActive(effect) {
    const t = now();
    return S.boosters.some((b) => b.effect === effect && b.until > t);
  }
  function eventOn() { return S.event.until > now() && S.event.kind in DATA.EVENTS; }

  /* ================= добыча ================= */
  function mineDuration(mine) {
    let dur = mine.time * Math.pow(0.92, S.speed - 1);
    if (boostActive("speed")) dur *= 0.6;
    return Math.max(10, dur);
  }

  function startMine(id) {
    const mine = DATA.MINES[id];
    if (!mine) return [false, "Такой шахты нет."];
    if (S.level < mine.req) return [false, `Нужен ${mine.req} уровень!`];
    if (S.mineEnd > 0) return [false, "Сначала собери предыдущий урожай."];
    S.mineId = id;
    S.mineEnd = now() + mineDuration(mine);
    return [true, ""];
  }

  function collectMine(force = false) {
    if (S.mineEnd <= 0 || S.mineId <= 0) return [false, "Сейчас нечего собирать.", {}];
    const mine = DATA.MINES[S.mineId];
    if (!force && now() < S.mineEnd) {
      return [false, `Ещё копаем: осталось ${Math.ceil(S.mineEnd - now())} сек.`, {}];
    }
    const st = statsOf();
    const luckyEvent = eventOn() && S.event.kind === "lucky";
    const luck = st.luck + (luckyEvent ? 10 : 0);

    let oreMult = 1;
    if (boostActive("x2ore")) oreMult *= 2;
    if (eventOn() && S.event.kind === "x2ore") oreMult *= 2;

    const units = Math.max(1, Math.round(
      mine.base * (1 + 0.12 * (S.pickaxe - 1)) * rnd(0.85, 1.2) * oreMult));

    const gains = {};
    const ids = Object.keys(mine.table);
    const ws = ids.map((k) => mine.table[k]);
    for (let i = 0; i < units; i++) {
      const ore = weighted(ids.map((k, j) => [k, ws[j]]));
      gains[ore] = (gains[ore] || 0) + 1;
    }

    const plasmaChance = S.plasma + (luckyEvent ? 10 : 0);
    if (chance(plasmaChance)) gains.plasma = (gains.plasma || 0) + 1;

    let artMsg = "";
    if (chance(Math.floor(20 + luck * 1.5))) {
      const owned = new Set(S.collection);
      const pool = DATA.ARTIFACTS.filter((a) => !owned.has(a));
      if (pool.length) {
        const art = pool[ri(0, pool.length - 1)];
        if (!S.collection.includes(art)) S.collection.push(art);
        gains[art] = (gains[art] || 0) + 1;
        artMsg = `\n🏺 Найден артефакт: ${DATA.ITEMS[art].name}!`;
      }
    }

    let dropMsg = "";
    if (chance(18)) {
      const drop = ["potion", "boost_x2", "energy", "bomb"][ri(0, 3)];
      invAdd(S.inv, drop, 1);
      dropMsg = `\n🎁 Выпало: ${DATA.ITEMS[drop].emoji} ${DATA.ITEMS[drop].name}!`;
    }

    let mined = 0;
    for (const [item, n] of Object.entries(gains)) {
      if (DATA.ITEMS[item].type !== "artifact") invAdd(S.inv, item, n);
      if (DATA.ITEMS[item].type === "ore") mined += n;
    }
    bump("mined", mined);

    const xpEvent = eventOn() && S.event.kind === "x2xp" ? 2 : 1;
    const xp = Math.floor(mine.xp * (1 + 0.05 * (S.pickaxe - 1)) *
      (1 + st.xpPct / 100) * xpEvent);
    const ups = addXp(xp);

    S.mineEnd = 0;
    S.mineId = 0;

    let txt = "<b>⛏️ Сбор завершён!</b>";
    const sorted = Object.entries(gains).sort((a, b) => b[1] - a[1]);
    for (const [item, n] of sorted) {
      const it = DATA.ITEMS[item];
      txt += `\n  ${it.emoji} ${it.name} — <b>+${n}</b>`;
    }
    txt += `\n\n⭐ Опыт: +${xp}`;
    if (ups) txt += `\n🎉 Уровень повышен! Теперь <b>${S.level}</b>!`;
    txt += artMsg + dropMsg;
    const news = checkAch();
    if (news.length) txt += "\n\n" + news.join("\n");
    return [true, txt, gains];
  }

  function sellValue() {
    let total = 0;
    const cnt = {};
    for (const [item, n] of Object.entries(S.inv)) {
      const it = DATA.ITEMS[item];
      if (it && it.type === "ore") { total += it.price * n; cnt[item] = n; }
    }
    return [total, cnt];
  }

  function sellAll() {
    const [total, cnt] = sellValue();
    if (total <= 0) return [false, "Нет руды на продажу."];
    for (const item of Object.keys(cnt)) delete S.inv[item];
    S.money += total;
    let txt = "<b>💰 Продано!</b>";
    for (const [item, n] of Object.entries(cnt)) {
      const it = DATA.ITEMS[item];
      txt += `\n  ${it.emoji} ${it.name} ×${n} — ${it.price * n}`;
    }
    txt += `\n\n<b>+${total} монет</b> (на счету: ${S.money})`;
    return [true, txt];
  }

  /* ================= магазин ================= */
  function upgradeCost(kind) {
    const up = DATA.UPGRADES[kind];
    if (kind === "fuel") return DATA.FUEL_PRICE;
    return Math.floor(up.base * Math.pow(up.step, S[kind] - 1));
  }

  function buyUpgrade(kind) {
    const up = DATA.UPGRADES[kind];
    if (!up) return [false, "Нет такого улучшения."];
    if (kind === "fuel") {
      if (S.money < DATA.FUEL_PRICE) return [false, `Нужно ${DATA.FUEL_PRICE} монет.`];
      S.money -= DATA.FUEL_PRICE;
      S.fuel += 1;
      return [true, `🛢️ Куплено топливо (+1 ч). Остаток: ${S.fuel} ч.`];
    }
    const cur = S[kind];
    if (up.max && cur >= up.max) return [false, "Достигнут максимум!"];
    const cost = upgradeCost(kind);
    if (S.money < cost) return [false, `Нужно ${cost} монет (есть ${S.money}).`];
    S.money -= cost;
    S[kind] = cur + 1;
    if (kind === "drill" && cur === 0) S.drillTs = now();
    if (kind === "drill") S.hp = statsOf().maxHp;
    return [true, `${up.emoji} <b>${up.name}</b> → уровень <b>${S[kind]}</b>!`];
  }

  function drillClaim() {
    const t = now();
    if (S.drill <= 0) return [false, "Автобур не куплен."];
    if (S.fuel <= 0) return [false, "Нет топлива — купи в магазине."];
    const ts = S.drillTs || t;
    let hours = Math.min(DATA.DRILL_MAX_H, (t - ts) / 3600);
    hours = Math.min(hours, S.fuel);
    if (hours < 1 / 60) return [false, "Автобур ещё копает (загляни позже)."];
    const produced = Math.floor(hours * 30 * S.drill);
    const copper = Math.floor(produced * 0.6);
    const iron = produced - copper;
    if (copper) invAdd(S.inv, "copper", copper);
    if (iron) invAdd(S.inv, "iron", iron);
    S.fuel -= hours;
    S.drillTs = t;
    const news = checkAch();
    return [true, `🤖 <b>Автобур отработал ${hours.toFixed(1)} ч:</b>\n` +
      `  🥉 Медь +${copper}\n  ⚙️ Железо +${iron}\n` +
      `  🛢️ Топливо осталось: ${S.fuel.toFixed(1)} ч` +
      (news.length ? "\n" + news.join("\n") : "")];
  }

  /* ================= кейсы ================= */
  function openCase(id) {
    const c = DATA.CASES[id];
    if (!c) return [false, "Нет такого кейса."];
    if (S.money < c.cost) return [false, `Нужно ${c.cost} монет (есть ${S.money}).`];
    S.money -= c.cost;
    const kinds = c.table.map((t) => [t[0], t[3]]);
    const pick = weighted(kinds);
    const entry = c.table.find((t) => t[0] === pick);
    const [, lo, hi] = entry;
    let txt = `${c.emoji} <b>Открыт ${c.name}!</b>`;
    if (pick === "money") {
      const n = ri(lo, hi);
      S.money += n;
      txt += `\n  💰 Монеты: <b>+${n}</b>`;
    } else if (pick === "art_rand") {
      const owned = new Set(S.collection);
      const pool = DATA.ARTIFACTS.filter((a) => !owned.has(a));
      if (pool.length) {
        const art = pool[ri(0, pool.length - 1)];
        if (!S.collection.includes(art)) S.collection.push(art);
        txt += `\n  🏺 Артефакт: <b>${DATA.ITEMS[art].name}</b>!`;
      } else {
        S.money += 3000;
        txt += "\n  💰 Все артефакты уже есть: <b>+3000</b>";
      }
    } else {
      const n = Math.max(1, hi >= lo ? ri(lo, hi) : 1);
      invAdd(S.inv, pick, n);
      const it = DATA.ITEMS[pick];
      txt += `\n  ${it.emoji} ${it.name}: <b>+${n}</b>\n  <i>${it.desc}</i>`;
    }
    bump("cases", 1);
    const news = checkAch();
    if (news.length) txt += "\n\n" + news.join("\n");
    return [true, txt];
  }

  /* ================= ежедневное / колесо ================= */
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function dailyClaim() {
    const today = todayStr();
    if (S.lastDaily === today) return [false, "Ежедневный бонус уже получен. Возвращайся завтра!"];
    const yesterday = new Date(Date.now() - 86400000);
    const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
    S.dailyStreak = (S.lastDaily === yStr) ? S.dailyStreak + 1 : 1;
    const streak = S.dailyStreak;
    const rewards = [500, 750, 1000, 1500, 2000, 3000, 6000];
    const money = rewards[(streak - 1) % 7];
    S.money += money;
    let txt = `🎁 <b>Ежедневный бонус — день ${streak}</b>\n  💰 +${money} монет`;
    if (streak % 7 === 0) {
      invAdd(S.inv, "case_ticket", 1);
      txt += "\n  🎫 +1 билет в розыгрыш (недельный бонус)!";
    }
    S.lastDaily = today;
    const news = checkAch();
    if (news.length) txt += "\n\n" + news.join("\n");
    return [true, txt];
  }

  function wheelSpin() {
    const t = now();
    if (t - (S.lastSpin || 0) < 20 * 3600) {
      const left = Math.floor(20 * 3600 - (t - (S.lastSpin || 0)));
      const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60);
      return [false, `🎡 Колесо заряжается: ещё ${h} ч ${m} мин.`];
    }
    S.lastSpin = t;
    const entry = weighted(DATA.WHEEL.map((w) => [w, w.w]));
    bump("spins", 1);
    if (entry.kind === "money") S.money += entry.val;
    else if (entry.kind === "xp") addXp(entry.val);
    else invAdd(S.inv, entry.val, entry.n || 1);
    const news = checkAch();
    return [true, `🎡 <b>Колесо остановилось!</b>\n\n${entry.text}` +
      (news.length ? "\n\n" + news.join("\n") : "")];
  }

  /* ================= предметы ================= */
  function useItem(itemId) {
    const it = DATA.ITEMS[itemId];
    if (!it) return [false, "Нет такого предмета."];
    if (invCount(itemId) <= 0) return [false, "У тебя нет этого предмета."];
    if (it.type === "consumable") {
      if (it.heal) {
        const mx = statsOf().maxHp;
        if (S.hp >= mx) return [false, `HP уже полное (${S.hp}/${mx}).`];
        S.hp = Math.min(mx, S.hp + it.heal);
        invRem(S.inv, itemId);
        return [true, `🧪 Восстановлено HP: ${S.hp}/${mx}`];
      }
      if (it.energy) {
        regenEnergy();
        if (S.energy >= DATA.MAX_ENERGY) return [false, "Энергия и так полная."];
        S.energy = Math.min(DATA.MAX_ENERGY, S.energy + it.energy);
        invRem(S.inv, itemId);
        return [true, `⚡ Энергия: ${Math.floor(S.energy)}/${DATA.MAX_ENERGY}`];
      }
      if (itemId === "bomb") {
        if (S.mineEnd <= 0) return [false, "Нечего взрывать — добыча не запущена."];
        invRem(S.inv, itemId);
        const [ok, msg] = collectMine(true);
        return [ok, ok ? "💥 Взрывчатка сработала!\n" + msg : msg];
      }
    }
    if (it.type === "rune") {
      const key = "atk" in it ? "rune_atk" : "def" in it ? "rune_def" : "rune_luck";
      const val = "atk" in it ? it.atk : "def" in it ? it.def : it.luck;
      S.stats[key] = (S.stats[key] || 0) + val;
      invRem(S.inv, itemId);
      return [true, `${it.emoji} ${it.name} вплавлена! Характеристики улучшены.`];
    }
    if (it.type === "booster") {
      const until = now() + it.dur;
      S.boosters = S.boosters.filter((b) => b.effect !== it.effect);
      S.boosters.push({ effect: it.effect, until, name: it.name, emoji: it.emoji });
      invRem(S.inv, itemId);
      bump("boosts", 1);
      checkAch();
      return [true, `${it.emoji} ${it.name} активирован на 30 минут!`];
    }
    if (it.type === "egg") return [false, "Яйцо вылупляется в меню «Питомец»."];
    if (it.type === "artifact") return [false, "Артефакты уже в коллекции."];
    return [false, "Этот предмет использовать нельзя."];
  }

  /* ================= промокоды ================= */
  function applyPromo(code) {
    code = String(code || "").trim().toLowerCase();
    const reward = DATA.PROMOS[code];
    if (!reward) return [false, "Промокод не найден."];
    if (S.usedPromos.includes(code)) return [false, "Ты уже активировал этот промокод."];
    let txt = "✅ <b>Промокод активирован!</b>";
    if (reward.money) { S.money += reward.money; txt += `\n  💰 +${reward.money} монет`; }
    for (const [item, n] of Object.entries(reward.items || {})) {
      invAdd(S.inv, item, n);
      const it = DATA.ITEMS[item];
      txt += `\n  ${it.emoji} ${it.name} +${n}`;
    }
    S.usedPromos.push(code);
    return [true, txt];
  }

  /* ================= достижения ================= */
  function checkAch() {
    const done = new Set(S.achievements);
    const news = [];
    const st = S.stats;
    for (const [aid, a] of Object.entries(DATA.ACHIEVEMENTS)) {
      if (done.has(aid)) continue;
      const [kind, p1, p2] = a.check;
      let ok = false;
      if (kind === "stat") ok = (st[p1] || 0) >= p2;
      else if (kind === "level") ok = S.level >= p1;
      else if (kind === "flag") ok = aid === "clan" ? !!S.clan : false;
      else if (kind === "collection") ok = S.collection.length >= p1;
      else if (kind === "money") ok = S.money >= p1;
      if (ok) {
        done.add(aid);
        S.money += a.reward;
        if (a.title) S.title = a.title;
        news.push(`🏆 ${a.name} (+${a.reward} монет)`);
      }
    }
    if (news.length) S.achievements = Array.from(done).sort();
    return news;
  }

  /* ================= боссы ================= */
  function bossState(id) { return S.bosses[String(id)] || null; }
  function setBossState(id, st) { S.bosses[String(id)] = st; }

  function bossAvailable(id) {
    const b = DATA.BOSSES[id];
    if (!b) return [false, "Такого босса нет."];
    if (S.level < b.req) return [false, `Нужен ${b.req} уровень для этого босса.`];
    const st = bossState(id);
    if (st && st.respawn > now()) {
      const left = Math.floor(st.respawn - now());
      return [false, `Босс восстанавливается: ${Math.floor(left / 60)} мин ${left % 60} сек.`];
    }
    return [true, ""];
  }

  function fightStart(id) {
    const [ok, why] = bossAvailable(id);
    if (!ok) return [false, why, null];
    const b = DATA.BOSSES[id];
    let st = bossState(id);
    if (!st || !st.hp) st = { hp: b.hp, bossMax: b.hp, respawn: 0 };
    st.php = statsOf().maxHp;
    st.pmax = st.php;
    setBossState(id, st);
    return [true, "", st];
  }

  function dmgRoll(atk, dfn, critPct) {
    let base = atk * rnd(0.85, 1.15) - dfn * 0.5;
    const crit = chance(critPct);
    if (crit) base *= 1.6;
    return [Math.max(1, Math.floor(base)), crit];
  }

  function fightAttack(id) {
    const b = DATA.BOSSES[id];
    const st = bossState(id);
    if (!st || st.hp <= 0 || st.php <= 0) return ["dead", st, "Бой уже окончен."];
    if (!spendEnergy(DATA.ATK_ENERGY_COST)) {
      return ["noenergy", st, `⚡ Нет энергии (${Math.floor(S.energy)}). Подожди или выпей энергетик.`];
    }
    const ps = statsOf();
    const [pdmg, pcrit] = dmgRoll(ps.atk, b.def, ps.crit);
    st.hp = Math.max(0, st.hp - pdmg);
    let note = `⚔️ Ты нанёс <b>${pdmg}</b> урона${pcrit ? " — КРИТ!" : ""}!`;

    if (st.hp <= 0) {
      const evMult = eventOn() && S.event.kind === "boss" ? 2 : 1;
      const money = b.money * evMult;
      const xp = b.xp * evMult;
      S.money += money;
      const ups = addXp(xp);
      bump("boss_kills", 1);
      let loot = "";
      if (chance(35)) {
        const drop = ["potion", "boost_luck", "egg_common", "bomb"][ri(0, 3)];
        invAdd(S.inv, drop, 1);
        loot = `\n${DATA.ITEMS[drop].emoji} Дроп: ${DATA.ITEMS[drop].name}!`;
      }
      st.hp = 0;
      st.php = st.pmax;
      st.respawn = now() + b.respawn;
      setBossState(id, st);
      let txt = note + `\n\n🏆 <b>ПОБЕДА!</b>\n  💰 +${money}${evMult === 2 ? " (x2 ивент!)" : ""}\n  ⭐ +${xp} опыта` + loot;
      if (ups) txt += `\n🎉 Уровень ${S.level}!`;
      const news = checkAch();
      if (news.length) txt += "\n" + news.join("\n");
      return ["win", st, txt];
    }

    const [bdmg, bcrit] = dmgRoll(b.atk, ps.def, 5);
    st.php = Math.max(0, st.php - bdmg);
    note += `\n👹 ${b.name} в ответ: <b>${bdmg}</b>${bcrit ? " — крит!" : ""}`;
    if (st.php <= 0) {
      st.hp = b.hp;
      st.respawn = 0;
      setBossState(id, st);
      return ["lose", st, note + "\n\n💀 Ты пал... возродись и попробуй ещё раз."];
    }
    setBossState(id, st);
    return ["turn", st, note];
  }

  function fightPotion(id) {
    if (invCount("potion") <= 0) return [false, "Нет зелий."];
    const st = bossState(id);
    if (!st || st.hp <= 0) return [false, "Бой окончен."];
    if (st.php >= st.pmax) return [false, "HP и так полное."];
    invRem(S.inv, "potion");
    st.php = Math.min(st.pmax, st.php + DATA.ITEMS.potion.heal);
    setBossState(id, st);
    return [true, `🧪 Восстановлено HP: ${st.php}/${st.pmax}`];
  }

  function fightFlee(id) {
    const b = DATA.BOSSES[id];
    const st = bossState(id) || {};
    st.hp = b.hp;
    st.php = 0;
    st.respawn = st.respawn || 0;
    setBossState(id, st);
  }

  /* ================= рейд-босс (мировой, одиночный) ================= */
  function raidThink() {
    const t = now();
    const r = S.raid;
    if (r.active) {
      if (t - r.started > DATA.RAID_DURATION) {
        S.raid = { active: 0, bossIdx: 0, hp: 0, maxHp: 0,
                   cooldown: t + DATA.RAID_COOLDOWN, started: 0 };
        return null;
      }
      return null;
    }
    if (t >= (r.cooldown || 0)) {
      const idx = ri(0, DATA.RAID_BOSSES.length - 1);
      const b = DATA.RAID_BOSSES[idx];
      S.raid = { active: 1, bossIdx: idx, hp: b.hp, maxHp: b.hp,
                 cooldown: 0, started: t };
      return b;
    }
    return null;
  }

  function raidAttack() {
    const spawned = raidThink();
    const r = S.raid;
    if (!r.active) {
      const left = Math.max(0, Math.floor((r.cooldown || 0) - now()));
      return ["none", `🕳️ Рейд-босс пока не появился. Следующий через ${Math.floor(left / 60)} мин ${left % 60} сек.`];
    }
    if (now() - r.started > DATA.RAID_DURATION) { raidThink(); return raidAttack(); }
    if (!spendEnergy(5)) return ["noenergy", "⚡ Нет энергии (нужно 5). Подожди или выпей энергетик."];
    const b = DATA.RAID_BOSSES[r.bossIdx];
    const ps = statsOf();
    const [dmg, crit] = dmgRoll(ps.atk, b.def, ps.crit);
    r.hp = Math.max(0, r.hp - dmg);
    const [bdmg] = dmgRoll(b.atk, ps.def, 5);
    S.hp = Math.max(0, S.hp - bdmg);
    let fallen = false;
    if (S.hp <= 0) { S.hp = ps.maxHp; fallen = true; }
    let txt = `⚔️ Ты нанёс <b>${dmg}</b> урона (${crit ? "крит! " : ""}) по ${b.name}.\n👹 В ответ: <b>${bdmg}</b>` +
      (fallen ? "\n💀 Ты упал, но бой продолжается!" : "");
    if (r.hp <= 0) {
      const reward = 500 + 20000 + 5000;
      S.money += reward;
      bump("world_bosses", 1);
      addXp(300);
      S.raid = { active: 0, bossIdx: 0, hp: 0, maxHp: 0,
                 cooldown: now() + DATA.RAID_COOLDOWN, started: 0 };
      txt += `\n\n🎉 <b>${b.name} ПОВЕРЖЕН!</b>\n  💰 +${reward} монет\n  ⭐ +300 опыта`;
      const news = checkAch();
      if (news.length) txt += "\n" + news.join("\n");
      return ["win", txt];
    }
    txt += `\n\nОсталось HP: ${r.hp}/${r.maxHp}`;
    return ["turn", txt];
  }

  /* ================= питомцы / экспедиции ================= */
  function petXpNeed(lvl) { return Math.floor(60 * Math.pow(lvl, 1.35)); }

  function hatchEgg(eggId) {
    const egg = DATA.ITEMS[eggId];
    if (!egg || egg.type !== "egg") return [false, "Это не яйцо."];
    if (S.pet) return [false, "У тебя уже есть питомец! Сначала выпусти его."];
    if (invCount(eggId) <= 0) return [false, "У тебя нет такого яйца."];
    invRem(S.inv, eggId);
    const table = DATA.EGG_TABLES[egg.tier];
    const petId = weighted(Object.entries(table));
    S.pet = { id: petId, level: 1, xp: 0, name: DATA.PETS[petId].name };
    const news = checkAch();
    return [true, `${egg.emoji} Яйцо треснуло...\n\n${DATA.PETS[petId].emoji} <b>${DATA.PETS[petId].name}</b> теперь с тобой! Уровень 1.` +
      (news.length ? "\n" + news.join("\n") : "")];
  }

  function feedCost() { return S.pet ? 100 * S.pet.level : 0; }

  function feedPet() {
    if (!S.pet) return [false, "У тебя нет питомца."];
    const cost = feedCost();
    if (S.money < cost) return [false, `Корм стоит ${cost} монет.`];
    S.money -= cost;
    S.pet.xp += 25 + S.pet.level * 5;
    let ups = 0;
    while (S.pet.xp >= petXpNeed(S.pet.level)) {
      S.pet.xp -= petXpNeed(S.pet.level);
      S.pet.level += 1;
      ups += 1;
    }
    const p = DATA.PETS[S.pet.id];
    let txt = `🍖 ${p.emoji} ${p.name} поел. XP: ${S.pet.xp}/${petXpNeed(S.pet.level)}`;
    if (ups) txt += `\n🎉 Уровень ${S.pet.level}!`;
    return [true, txt];
  }

  function releasePet() {
    if (!S.pet) return [false, "Питомца нет."];
    const name = S.pet.name;
    S.pet = null;
    return [true, `🐾 ${name} ушёл в дикие шахты. Спасибо за заботу!`];
  }

  function startExpedition(kind) {
    const exp = DATA.EXPEDITIONS[kind];
    if (!exp) return [false, "Нет такой экспедиции."];
    if (!S.pet) return [false, "Нужен питомец — он идёт разведывать."];
    if (S.expEnd > now()) return [false, "Питомец уже на задании."];
    if (S.level < 3) return [false, "Экспедиции открываются с 3 уровня."];
    S.expKind = kind;
    S.expEnd = now() + exp.time;
    return [true, `🏕️ Питомец ушёл: <b>${exp.name}</b> (${Math.floor(exp.time / 60)} мин). Загляни позже!`];
  }

  function claimExpedition() {
    if (S.expEnd <= 0) return [false, "Питомец сейчас не на задании."];
    if (now() < S.expEnd) {
      const left = Math.floor(S.expEnd - now());
      return [false, `Ещё идёт: ${Math.floor(left / 60)} мин ${left % 60} сек.`];
    }
    const exp = DATA.EXPEDITIONS[S.expKind] || DATA.EXPEDITIONS.scout;
    const money = ri(exp.money[0], exp.money[1]);
    S.money += money;
    const ups = addXp(exp.xp);
    bump("exps", 1);
    let txt = `🏕️ <b>${exp.name} завершена!</b>\n  💰 +${money} монет\n  ⭐ +${exp.xp} опыта`;
    if (chance(45)) {
      const item = ["potion", "boost_x2", "copper", "gold", "egg_common", "bomb"][ri(0, 5)];
      const n = DATA.ITEMS[item].type === "ore" ? ri(2, 6) : 1;
      invAdd(S.inv, item, n);
      txt += `\n  ${DATA.ITEMS[item].emoji} ${DATA.ITEMS[item].name} +${n}`;
    }
    if (chance(20)) {
      const owned = new Set(S.collection);
      const pool = DATA.ARTIFACTS.filter((a) => !owned.has(a));
      if (pool.length) {
        const art = pool[ri(0, pool.length - 1)];
        if (!S.collection.includes(art)) S.collection.push(art);
        txt += `\n  🏺 Артефакт: ${DATA.ITEMS[art].name}!`;
      }
    }
    S.expEnd = 0;
    S.expKind = "";
    if (ups) txt += `\n🎉 Уровень ${S.level}!`;
    const news = checkAch();
    if (news.length) txt += "\n" + news.join("\n");
    return [true, txt];
  }

  /* ================= клан (с NPC-участниками) ================= */
  function clanCreate(name, tag) {
    name = String(name || "").trim().slice(0, 24);
    tag = String(tag || "").trim().toUpperCase().slice(0, 4);
    if (name.length < 3 || tag.length < 2)
      return [false, "Название — от 3 символов, тег — 2-4 символа."];
    if (S.clan) return [false, "Ты уже в клане."];
    if (S.money < DATA.CLAN_PRICE)
      return [false, `Создание клана стоит ${DATA.CLAN_PRICE} монет.`];
    S.money -= DATA.CLAN_PRICE;
    S.clan = {
      name, tag, level: 1, money: 0, leader: S.name,
      members: [{ name: S.name, level: S.level, contrib: 0, you: true }],
      lastRecruit: now(),
    };
    const news = checkAch();
    return [true, `🏰 Клан <b>${name} [${tag}]</b> создан! Ты — вождь.` +
      (news.length ? "\n" + news.join("\n") : "")];
  }

  function clanRecruitTick() {
    if (!S.clan) return;
    if (S.clan.members.length >= 20) return;
    if (now() - (S.clan.lastRecruit || 0) < 300) return;   // раз в 5 минут
    S.clan.lastRecruit = now();
    const used = new Set(S.clan.members.map((m) => m.name));
    const pool = DATA.NPC_NAMES.filter((n) => !used.has(n));
    if (!pool.length) return;
    const name = pool[ri(0, pool.length - 1)];
    S.clan.members.push({
      name,
      level: Math.max(1, S.level + ri(-3, 4)),
      contrib: 0,
      role: DATA.CLAN_ROLES[ri(0, DATA.CLAN_ROLES.length - 1)],
    });
  }

  function clanDeposit(amount) {
    if (!S.clan) return [false, "Ты не в клане."];
    amount = Math.max(100, Math.floor(amount));
    if (S.money < amount) return [false, `Нужно ${amount} монет.`];
    S.money -= amount;
    const you = S.clan.members.find((m) => m.you);
    if (you) you.contrib += amount;
    S.clan.money += amount;
    const cost = S.clan.level * 15000;
    let txt = `💰 Вклад <b>${amount}</b> принят. В казне: ${S.clan.money}.`;
    if (S.clan.money >= cost && S.clan.level < 20) {
      S.clan.money -= cost;
      S.clan.level += 1;
      txt += `\n🎉 Клан прокачан до <b>${S.clan.level}</b> уровня!`;
    }
    return [true, txt];
  }

  function clanLeave() {
    if (!S.clan) return [false, "Ты не в клане."];
    const name = S.clan.name;
    S.clan = null;
    return [true, `Ты покинул клан ${name}.`];
  }

  /* ================= обменник ================= */
  function exchange(idx) {
    const rule = DATA.EXCHANGE[idx];
    if (!rule) return [false, "Нет такого обмена."];
    const [giveItem, giveN, getItem, getN] = rule;
    if (invCount(giveItem) < giveN)
      return [false, `Нужно ${giveN} × ${DATA.ITEMS[giveItem].name}.`];
    invRem(S.inv, giveItem, giveN);
    invAdd(S.inv, getItem, getN);
    bump("trades", 1);
    checkAch();
    return [true, `💱 Обменял ${giveN} × ${DATA.ITEMS[giveItem].emoji} на ${getN} × ${DATA.ITEMS[getItem].emoji} ${DATA.ITEMS[getItem].name}!`];
  }

  /* ================= NPC-топы ================= */
  function npcSeed() { return Math.floor(Date.now() / 86400000); }
  function lcg(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function npcTop(kind) {
    const rand = lcg(npcSeed() * 31 + kind.length * 7 + 13);
    const baseLvl = Math.max(1, S.level);
    const rows = DATA.NPC_NAMES.map((name, i) => {
      const lvl = Math.max(1, Math.round(baseLvl * (0.55 + rand() * 1.35)));
      return {
        name, level: lvl,
        money: Math.round(lvl * lvl * (80 + rand() * 400)),
        boss: Math.floor(lvl * (0.4 + rand() * 1.6)),
      };
    });
    rows.push({ name: S.name + " (ты)", level: S.level, money: S.money,
                boss: S.stats.boss_kills || 0, you: true });
    if (kind === "lvl") rows.sort((a, b) => b.level - a.level);
    else if (kind === "money") rows.sort((a, b) => b.money - a.money);
    else rows.sort((a, b) => b.boss - a.boss);
    const idx = rows.findIndex((r) => r.you);
    if (idx < 10) return rows.slice(0, 10);
    return [...rows.slice(0, 9), rows[idx]];   // игрок всегда в топе
  }

  /* ================= мыслительный такт ================= */
  function think(init = false) {
    const t = now();
    // ивенты
    if (S.event.until <= t && S.event.kind) S.event = { kind: "", until: 0 };
    if (S.event.until <= t && Math.random() < (init ? 0.3 : 0.08)) {
      const kinds = Object.keys(DATA.EVENTS);
      const kind = kinds[ri(0, kinds.length - 1)];
      S.event = { kind, until: t + DATA.EVENT_DURATION };
    }
    // рейд
    raidThink();
    // клан-набор
    clanRecruitTick();
    // бустеры с истёкшим сроком
    S.boosters = S.boosters.filter((b) => b.until > t);
    // энергия
    regenEnergy();
    // HP не выше максимума
    const mx = statsOf().maxHp;
    if (S.hp > mx) S.hp = mx;
    if (S.hp <= 0 && !S.mineEnd) S.hp = mx;
  }

  /* ================= публичный API ================= */
  return {
    state: () => S,
    load, save, reset, def,
    exportSave, importSave,
    now, xpNeed, statsOf, regenEnergy, addXp,
    invAdd, invRem, invCount, bump,
    mineDuration, startMine, collectMine, sellValue, sellAll,
    upgradeCost, buyUpgrade, drillClaim,
    openCase, dailyClaim, wheelSpin, useItem, applyPromo, checkAch,
    bossState, bossAvailable, fightStart, fightAttack, fightPotion, fightFlee,
    raidThink, raidAttack,
    petXpNeed, hatchEgg, feedCost, feedPet, releasePet,
    startExpedition, claimExpedition,
    clanCreate, clanDeposit, clanLeave, clanRecruitTick,
    exchange, npcTop, think, eventOn, boostActive,
    inv: () => S.inv,
  };
})();
