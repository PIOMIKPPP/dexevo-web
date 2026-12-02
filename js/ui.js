/* DexEVO web — интерфейс: экраны, кнопки, тосты */
"use strict";

const UI = (function () {
  const $ = (id) => document.getElementById(id);
  let screen = { name: "main", arg: null };
  const history = [];

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => Math.floor(n).toLocaleString("ru-RU").replace(/\u00A0/g, " ");

  /* ================= тосты ================= */
  function toast(html, cls = "") {
    const el = document.createElement("div");
    el.className = "toast " + cls;
    el.innerHTML = html;
    $("toasts").appendChild(el);
    setTimeout(() => { el.style.opacity = "0"; el.style.transition = "opacity .4s"; }, 3400);
    setTimeout(() => el.remove(), 3900);
  }

  /* ================= верхняя панель ================= */
  function topbar() {
    const S = Game.state();
    const st = Game.statsOf();
    const need = Game.xpNeed(S.level);
    $("tb-name").textContent = `🧑 ${S.name}${S.title ? " · " + S.title : ""}`;
    $("tb-money").textContent = `💰 ${fmt(S.money)}`;
    $("tb-level").textContent = `⭐ ${S.level}`;
    $("tb-hp").textContent = `${S.hp}/${st.maxHp}`;
    $("tb-en").textContent = `${Math.floor(S.energy)}/100`;
    $("tb-xp").textContent = `${S.xp}/${need}`;
    $("bar-hp").style.width = `${(100 * S.hp / st.maxHp)}%`;
    $("bar-en").style.width = `${S.energy}%`;
    $("bar-xp").style.width = `${(100 * S.xp / need)}%`;
  }

  /* ================= баннеры ================= */
  const BANNERS = {
    main: "hero", profile: "hero", mine: "mine", mineList: "mine",
    mineInfo: "mine", shop: "clan", bag: "case", cases: "case",
    bosses: "boss_golem", bossInfo: null, fight: null, raid: "boss_dragon",
    clan: "clan", exchange: "mine", pet: "pet", exp: "pet",
    coll: "case", top: "hero", bonus: "case", ach: "hero", help: "hero",
  };
  function banner(name) {
    const S = Game.state();
    let img = BANNERS[name] || "hero";
    if (name === "fight" || name === "bossInfo") {
      const b = DATA.BOSSES[screen.arg];
      if (b) img = b.img;
    }
    if (name === "raid" && S.raid.active) img = DATA.RAID_BOSSES[S.raid.bossIdx].img;
    $("banner").src = `assets/${img}.png`;
  }

  /* ================= навигация ================= */
  const NAV = [
    ["mine", "⛏️", "Шахта"], ["shop", "🛒", "Магазин"],
    ["bag", "🎒", "Инвентарь"], ["cases", "🎁", "Кейсы"],
    ["bosses", "👹", "Боссы"], ["raid", "⚔️", "Рейд"],
    ["clan", "🏰", "Клан"], ["exchange", "💱", "Обмен"],
    ["pet", "🐾", "Питомец"], ["exp", "🏕️", "Экспедиция"],
    ["coll", "🏺", "Коллекция"], ["top", "🏆", "Топ"],
    ["bonus", "🎡", "Бонусы"], ["ach", "🎖", "Достижения"],
    ["profile", "🧑", "Профиль"], ["help", "❓", "Помощь"],
  ];
  function nav() {
    $("nav").innerHTML = NAV.map(([id, ico, label]) =>
      `<button data-act="go" data-arg="${id}" ${screen.name === id ? 'style="border-color:var(--accent)"' : ""}>
         <span class="ico">${ico}</span>${label}</button>`).join("");
  }

  function go(name, arg = null) {
    if (screen.name !== name || screen.arg !== arg) history.push({ ...screen });
    screen = { name, arg };
    render();
  }
  function back() {
    const prev = history.pop();
    screen = prev || { name: "main", arg: null };
    render();
  }

  /* ================= хелперы ================= */
  const money = (n) => `💰 <b>${fmt(n)}</b>`;
  const backBtn = `<button class="btn" data-act="back">⬅️ Назад</button>`;
  const timer = (ts, id) => {
    const left = Math.max(0, Math.ceil(ts - Game.now()));
    return `<span id="${id}">${left > 0 ? fmtLeft(left) : "готово!"}</span>`;
  };
  function fmtLeft(sec) {
    if (sec >= 3600) return `${Math.floor(sec / 3600)} ч ${Math.floor((sec % 3600) / 60)} мин`;
    if (sec >= 60) return `${Math.floor(sec / 60)} мин ${sec % 60} сек`;
    return `${sec} сек`;
  }
  function itemLine(id, n) {
    const it = DATA.ITEMS[id];
    return `${it.emoji} <b>${it.name}</b> ×${n}`;
  }

  /* ================= экраны ================= */
  const screens = {};

  screens.main = () => {
    const S = Game.state();
    let html = `<div class="card">
      <div class="row"><span class="big">⛏️ ${esc(DATA.GAME)}</span>
      <span class="muted">${esc(S.name)}</span></div>
      <div class="muted" style="margin-top:4px">Добывай руду, прокачивайся, убивай боссов, собирай питомцев и коллекции.</div>
    </div>`;
    if (S.mineEnd > 0) {
      html += `<div class="card click" data-act="go" data-arg="mine">
        <div class="row"><span>⛏️ Идёт добыча…</span>
        <b class="gold">${timer(S.mineEnd, "mine-left")}</b></div></div>`;
    }
    if (Game.eventOn()) {
      const e = DATA.EVENTS[S.event.kind];
      const mins = Math.max(0, Math.ceil((S.event.until - Game.now()) / 60));
      html += `<div class="card"><div class="row"><span>${e.emoji} <b>${e.name}</b></span>
        <span class="muted">${mins} мин</span></div>
        <div class="muted">${e.desc}</div></div>`;
    }
    if (S.raid.active) {
      const b = DATA.RAID_BOSSES[S.raid.bossIdx];
      html += `<div class="card click" data-act="go" data-arg="raid">
        <div class="row"><span>👹 Рейд: <b>${b.name}</b></span>
        <b class="gold">${fmt(S.raid.hp)}/${fmt(S.raid.maxHp)}</b></div></div>`;
    }
    if (S.boosters.length) {
      const b = S.boosters[0];
      html += `<div class="card"><span class="muted">🚀 Активно: ${b.emoji} ${esc(b.name)} — ${fmtLeft(Math.ceil(b.until - Game.now()))}</span></div>`;
    }
    return html;
  };

  screens.profile = () => {
    const S = Game.state();
    const st = Game.statsOf();
    const need = Game.xpNeed(S.level);
    const clan = S.clan;
    let html = `<div class="card">
      <div class="big">🧑 ${esc(S.name)}${S.title ? ` — <i>${esc(S.title)}</i>` : ""}</div>
      <div class="muted">Уровень ${S.level} · ⭐ ${fmt(S.xp)}/${fmt(need)} · 💰 ${fmt(S.money)}</div>
      <div class="hr"></div>
      <div>❤️ HP: <b>${S.hp}/${st.maxHp}</b> · ⚡ ${Math.floor(S.energy)}/100</div>
      <div>⚔️ Атака: <b>${st.atk}</b> · 🛡️ Защита: <b>${st.def}</b> · 🍀 Удача: <b>${st.luck}</b> · 💥 Крит: ${st.crit}%</div>
      <div class="muted">⛏️ Кирка ур.${S.pickaxe} · ⏱ ур.${S.speed} · 🔮 плазма ${S.plasma}% · 🤖 автобур ур.${S.drill} (топливо ${S.fuel.toFixed(1)} ч)</div>
    </div>
    <div class="card">
      <div class="muted">👹 Боссов: <b>${S.stats.boss_kills || 0}</b> · ⛏️ Добыто: <b>${S.stats.mined || 0}</b> · 📦 Кейсов: <b>${S.stats.cases || 0}</b></div>
      <div class="muted">🏺 Коллекция: <b>${S.collection.length}/12</b> · 🎖 Достижений: <b>${S.achievements.length}/15</b> · 🤝 Обменов: <b>${S.stats.trades || 0}</b></div>
      <div class="muted">🏕️ Экспедиций: <b>${S.stats.exps || 0}</b></div>
    </div>
    <div class="card">
      <div class="muted">🏰 Клан: ${clan ? `<b>${esc(clan.name)} [${esc(clan.tag)}]</b> ур.${clan.level} · казна ${fmt(clan.money)} · людей ${clan.members.length}` : "нет"}</div>
      ${S.pet ? `<div class="muted">🐾 Питомец: ${DATA.PETS[S.pet.id].emoji} ${esc(S.pet.name)} (ур.${S.pet.level})</div>` : ""}
    </div>
    <div class="card">
      <button class="btn blue" data-act="rename">✏️ Сменить ник</button>
      <button class="btn" data-act="export">💾 Экспорт сохранения</button>
      <button class="btn" data-act="import">📥 Импорт сохранения</button>
      <button class="btn red" data-act="reset">🗑 Сброс прогресса</button>
    </div>`;
    return html;
  };

  screens.mine = () => {
    const S = Game.state();
    let html = `<div class="card"><h2>⛏️ Шахта</h2>`;
    if (S.mineEnd > 0) {
      const mine = DATA.MINES[S.mineId];
      const ready = Game.now() >= S.mineEnd;
      html += `<div class="row"><span>Копаем: <b>${mine.name}</b></span>
        <b class="${ready ? "ok" : "gold"}">${timer(S.mineEnd, "mine-left")}</b></div>`;
      if (ready) html += `<button class="btn primary big" data-act="collect">✅ Собрать урожай</button>`;
      else html += `<div class="muted">Подожди или взорви «Взрывчатку» из инвентаря.</div>`;
    } else {
      html += `<div class="muted">Не копаем. Выбери шахту ниже и запусти добычу!</div>`;
    }
    html += `</div>
    <div class="card"><div class="row"><span>💰 Баланс</span><b>${fmt(S.money)}</b></div>
      <div class="row"><span>🤖 Автобур ур.${S.drill} · топливо</span><b>${S.fuel.toFixed(1)} ч</b></div>
      <div class="muted">Если автобур куплен — жми «Забрать».</div></div>
    <button class="btn" data-act="drill">🤖 Забрать автобур</button>
    <button class="btn gold" data-act="sell">💰 Продать всю руду</button>
    <div class="card click" data-act="go" data-arg="mineList"><div class="row">
      <span>📋 Список шахт</span><span>→</span></div></div>`;
    return html;
  };

  screens.mineList = () => {
    let html = `<h2>📋 Шахты</h2>`;
    for (const [id, m] of Object.entries(DATA.MINES)) {
      html += `<div class="card click" data-act="mineInfo" data-arg="${id}">
        <div class="row"><span><b>${m.name}</b></span>
        <span class="muted">ур.${m.req}</span></div>
        <div class="muted">${Object.keys(m.table).map((o) => DATA.ITEMS[o].emoji + DATA.ITEMS[o].name).join(" · ")} + 🔮</div>
      </div>`;
    }
    return html + backBtn;
  };

  screens.mineInfo = () => {
    const id = screen.arg;
    const S = Game.state();
    const m = DATA.MINES[id];
    const dur = Math.round(Game.mineDuration(m));
    const can = S.level >= m.req;
    const active = S.mineEnd > 0;
    let html = `<div class="card"><h2>${m.name}</h2>
      <div>Требуется уровень: ${m.req} ${can ? "✅" : "🔒"}</div>
      <div>Время копания: <b>${dur} сек</b> · опыт ~${m.xp}</div>
      <div class="muted">Плазма — шанс ${S.plasma}% · удача ${Game.statsOf().luck}</div>
      <div class="badge-row">${Object.keys(m.table).map((o) => `<span class="tag">${DATA.ITEMS[o].emoji} ${DATA.ITEMS[o].name}</span>`).join("")}</div>
    </div>`;
    if (!can) html += `<div class="card bad">🔒 Нужен уровень ${m.req}. Копай предыдущие шахты!</div>`;
    else if (active) html += `<div class="card">⏳ Сначала собери предыдущий урожай.</div>`;
    else html += `<button class="btn primary big" data-act="mineStart" data-arg="${id}">⛏️ Копать здесь</button>`;
    return html + backBtn;
  };

  screens.shop = () => {
    const S = Game.state();
    let html = `<div class="card"><h2>🛒 Магазин</h2>
      <div>💰 Баланс: <b>${fmt(S.money)}</b></div>
      <div class="muted">Качай добычу, покупай топливо, экипируйся.</div></div>`;
    for (const [kind, up] of Object.entries(DATA.UPGRADES)) {
      if (kind === "fuel") {
        html += `<div class="card"><div class="row"><span>${up.emoji} ${up.name}</span>
          <button class="btn gold" data-act="up" data-arg="fuel">50 💰</button></div>
          <div class="muted">Остаток: ${S.fuel.toFixed(1)} ч · ${up.desc}</div></div>`;
        continue;
      }
      const cur = S[kind];
      if (up.max && cur >= up.max) {
        html += `<div class="card"><div class="row"><span>${up.emoji} ${up.name}</span>
          <b class="ok">MAX</b></div><div class="muted">${up.desc}</div></div>`;
        continue;
      }
      const cost = Game.upgradeCost(kind);
      html += `<div class="card"><div class="row"><span>${up.emoji} ${up.name} <span class="tag">ур.${cur}</span></span>
        <button class="btn ${S.money >= cost ? "primary" : ""}" data-act="up" data-arg="${kind}">${fmt(cost)} 💰</button></div>
        <div class="muted">${up.desc}</div></div>`;
    }
    html += `<div class="grid2">
      <button class="btn blue" data-act="go" data-arg="weapons">⚔️ Оружие</button>
      <button class="btn blue" data-act="go" data-arg="armors">🛡️ Броня</button></div>`;
    return html + backBtn;
  };

  function equipScreen(kind) {
    const S = Game.state();
    const store = kind === "weapons" ? DATA.WEAPONS : DATA.ARMORS;
    const cur = kind === "weapons" ? S.equipment.weapon : S.equipment.armor;
    let html = `<h2>${kind === "weapons" ? "⚔️ Оружие" : "🛡️ Броня"}</h2>
      <div class="muted">Надето: ${cur ? esc(store[cur].name) : "нет"}</div>`;
    for (const [id, e] of Object.entries(store)) {
      const owned = cur === id;
      const locked = S.level < e.req;
      html += `<div class="card"><div class="row">
        <span><b>${e.name}</b><br><span class="muted">${kind === "weapons" ? `+${e.atk} атаки` : `+${e.def} защиты, +${e.hp} HP`} · ур.${e.req} · сет: ${e.set}</span></span>
        ${owned ? `<b class="ok">НАДЕТО</b>` :
          `<button class="btn ${!locked && S.money >= e.cost ? "primary" : ""}" data-act="equip" data-arg="${kind}:${id}" ${locked ? "disabled" : ""}>${fmt(e.cost)} 💰</button>`}
      </div></div>`;
    }
    return html + backBtn;
  }
  screens.weapons = () => equipScreen("weapons");
  screens.armors = () => equipScreen("armors");

  screens.bag = () => {
    const S = Game.state();
    const entries = Object.entries(S.inv).filter(([id]) => DATA.ITEMS[id]);
    if (!entries.length) return `<h2>🎒 Инвентарь</h2><div class="card muted">Пусто. Добудь руду или открой кейс!</div>` + backBtn;
    let html = `<h2>🎒 Инвентарь</h2>`;
    const order = { consumable: 0, booster: 1, rune: 2, egg: 3, ore: 4, artifact: 5, misc: 6 };
    entries.sort((a, b) => (order[DATA.ITEMS[a[0]].type] ?? 9) - (order[DATA.ITEMS[b[0]].type] ?? 9));
    for (const [id, n] of entries) {
      const it = DATA.ITEMS[id];
      const usable = ["consumable", "rune", "booster"].includes(it.type);
      const isEgg = it.type === "egg";
      html += `<div class="card"><div class="row">
        <span>${itemLine(id, n)}<br><span class="muted">${it.desc}</span></span>
        ${usable ? `<button class="btn primary" data-act="use" data-arg="${id}">Use</button>` :
          isEgg ? `<button class="btn primary" data-act="go" data-arg="pet">Вылупить</button>` : ""}
      </div></div>`;
    }
    return html + backBtn;
  };

  screens.cases = () => {
    const S = Game.state();
    let html = `<div class="card"><h2>🎁 Кейсы</h2>
      <div class="muted">Монеты, зелья, бустеры, руны, яйца и артефакты!</div>
      <div>💰 Баланс: <b>${fmt(S.money)}</b></div></div>`;
    for (const [id, c] of Object.entries(DATA.CASES)) {
      html += `<div class="card"><div class="row">
        <span>${c.emoji} <b>${c.name}</b><br><span class="muted">шанс на артефакт и яйцо</span></span>
        <button class="btn ${S.money >= c.cost ? "gold" : ""}" data-act="case" data-arg="${id}">${fmt(c.cost)} 💰</button>
      </div></div>`;
    }
    return html + backBtn;
  };

  screens.bosses = () => {
    const S = Game.state();
    let html = `<h2>👹 Боссы</h2>`;
    for (const [id, b] of Object.entries(DATA.BOSSES)) {
      const st = Game.bossState(id);
      let mark = S.level >= b.req ? "✅" : "🔒";
      if (st && st.respawn > Game.now()) mark = "⏳";
      html += `<div class="card click" data-act="bossInfo" data-arg="${id}">
        <div class="row"><span>${mark} <b>${b.name}</b></span><span class="muted">ур.${b.req}</span></div>
        <div class="muted">HP ${b.hp} · 💰${fmt(b.money)} · ⭐${b.xp}</div>
      </div>`;
    }
    return html + backBtn;
  };

  screens.bossInfo = () => {
    const id = screen.arg;
    const S = Game.state();
    const b = DATA.BOSSES[id];
    const [ok, why] = Game.bossAvailable(id);
    let html = `<div class="card"><h2>${b.name}</h2>
      <div class="muted">${b.desc}</div>
      <div class="hr"></div>
      <div>HP: <b>${b.hp}</b> · Атака: ${b.atk} · Защита: ${b.def}</div>
      <div>Награда: 💰 ${fmt(b.money)} · ⭐ ${b.xp}</div>
      <div class="muted">Перезарядка: ${Math.floor(b.respawn / 60)} мин · энергия за атаку: ${DATA.ATK_ENERGY_COST}⚡</div>
      <div class="${ok ? "ok" : "bad"}" style="margin-top:6px">${ok ? "✅ Готов к бою!" : esc(why)}</div>
    </div>`;
    if (ok) html += `<button class="btn red big" data-act="bossGo" data-arg="${id}">⚔️ В бой!</button>`;
    return html + backBtn;
  };

  function hpBar(cur, max, cls = "") {
    const pct = Math.max(0, Math.min(100, (100 * cur) / max));
    return `<div class="hpbar ${cls}"><div style="width:${pct}%"></div></div>`;
  }

  screens.fight = () => {
    const id = screen.arg;
    const S = Game.state();
    const b = DATA.BOSSES[id];
    const st = Game.bossState(id);
    if (!st) return `<div class="card bad">Бой окончен.</div>` + backBtn;
    let html = `<div class="card">
      <div class="big">👹 ${b.name}</div>
      <div class="muted">${b.desc}</div>
      <div style="margin-top:8px">Босс</div>${hpBar(st.hp, st.bossMax || b.hp, "boss")}
      <div class="muted">${fmt(st.hp)} / ${fmt(st.bossMax || b.hp)}</div>
      <div style="margin-top:8px">Ты</div>${hpBar(st.php, st.pmax)}
      <div class="muted">${st.php} / ${st.pmax} · ⚡ ${Math.floor(S.energy)}</div>
    </div>`;
    html += `<button class="btn red big" data-act="atk" data-arg="${id}">⚔️ Атаковать (${DATA.ATK_ENERGY_COST}⚡)</button>`;
    if ((S.inv.potion || 0) > 0) html += `<button class="btn primary big" data-act="pot" data-arg="${id}">🧪 Зелье (${S.inv.potion})</button>`;
    html += `<button class="btn big" data-act="flee" data-arg="${id}">🏃 Сбежать</button>`;
    return html;
  };

  screens.raid = () => {
    const S = Game.state();
    const r = S.raid;
    if (!r.active) {
      const left = Math.max(0, Math.ceil((r.cooldown || 0) - Game.now()));
      return `<div class="card"><h2>⚔️ Рейд-босс</h2>
        <div class="muted">Огромный босс для всех игроков мира. Пока — одиночный вызов: наноси урон и получай награду!</div>
        <div style="margin-top:8px">Появится через: <b id="raid-left">${fmtLeft(left)}</b></div>
      </div>` + backBtn;
    }
    const b = DATA.RAID_BOSSES[r.bossIdx];
    const left = Math.max(0, Math.ceil(r.started + DATA.RAID_DURATION - Game.now()));
    let html = `<div class="card">
      <div class="big">👹 ${b.name}</div>
      <div>${hpBar(r.hp, r.maxHp, "boss")}</div>
      <div class="muted">${fmt(r.hp)} / ${fmt(r.maxHp)} · уйдёт через <b id="raid-left">${fmtLeft(left)}</b></div>
      <div class="muted">Атака стоит 5⚡. Награда за убийство: 25 500 💰 + 300 ⭐</div>
    </div>
    <button class="btn red big" data-act="raidAtk">⚔️ Атаковать (5⚡)</button>`;
    return html + backBtn;
  };

  screens.clan = () => {
    const S = Game.state();
    const clan = S.clan;
    if (!clan) {
      return `<div class="card"><h2>🏰 Кланы</h2>
        <div class="muted">Клан даёт бонусы: +2% атаки, +2% защиты и +3% опыта за уровень. Участники-шахтёры приходят сами и помогают в бою.</div>
        <div>Создание: <b>${fmt(DATA.CLAN_PRICE)} 💰</b></div></div>
        <button class="btn primary big" data-act="clanCreate">➕ Создать клан</button>` + backBtn;
    }
    const cost = clan.level * 15000;
    let html = `<div class="card"><h2>🏰 ${esc(clan.name)} [${esc(clan.tag)}]</h2>
      <div>Уровень: <b>${clan.level}</b> · Казна: <b>${fmt(clan.money)}</b>/${fmt(cost)}</div>
      <div class="muted">Бонусы: +${2 * clan.level}% атаки, +${2 * clan.level}% защиты, +${3 * clan.level}% опыта</div>
      <div class="muted">Вождь: ${esc(clan.leader)} · Участников: ${clan.members.length}/20</div></div>
      <div class="card"><h3>Состав</h3><ul>`;
    for (const m of clan.members.slice(0, 20)) {
      html += `<li>${m.you ? "👑" : "⛏️"} ${esc(m.name)} — ур.${m.level}${m.role ? ` <span class="tag">${m.role}</span>` : ""} <span class="muted">(вклад ${fmt(m.contrib)})</span></li>`;
    }
    html += `</ul><div class="muted">Новые шахтёры приходят раз в 5 минут игры.</div></div>`;
    html += `<div class="grid2">
      <button class="btn primary" data-act="clanDep" data-arg="1000">💰 1 000</button>
      <button class="btn primary" data-act="clanDep" data-arg="10000">💰 10 000</button></div>
      <button class="btn red big" data-act="clanLeave">🚪 Покинуть клан</button>`;
    return html + backBtn;
  };

  screens.exchange = () => {
    const S = Game.state();
    let html = `<div class="card"><h2>💱 Обменник</h2>
      <div class="muted">Меняй руду по цепочке — выгоднее, чем продавать. (В веб-версии заменяет трейды между игроками.)</div></div>`;
    DATA.EXCHANGE.forEach(([gi, gn, li, ln], i) => {
      const g = DATA.ITEMS[gi], l = DATA.ITEMS[li];
      const have = S.inv[gi] || 0;
      html += `<div class="card"><div class="row">
        <span>${g.emoji} ${g.name} ×${gn} → ${l.emoji} ${l.name} ×${ln}<br>
        <span class="muted">есть: ${have}</span></span>
        <button class="btn ${have >= gn ? "primary" : ""}" data-act="exch" data-arg="${i}" ${have < gn ? "disabled" : ""}>Обменять</button>
      </div></div>`;
    });
    return html + backBtn;
  };

  screens.pet = () => {
    const S = Game.state();
    let html = "";
    if (S.pet) {
      const p = DATA.PETS[S.pet.id];
      const need = Game.petXpNeed(S.pet.level);
      html += `<div class="card"><h2>${p.emoji} ${esc(S.pet.name)}</h2>
        <div>Уровень: <b>${S.pet.level}</b> · XP: ${S.pet.xp}/${need}</div>
        <div class="muted">Бонусы: +${p.atk + S.pet.level - 1} атаки, +${p.def + Math.floor((S.pet.level - 1) / 2)} защиты, +${p.luck + Math.floor((S.pet.level - 1) / 2)} удачи</div>
        <div class="muted">Кормление: ${fmt(Game.feedCost())} монет за порцию</div></div>
        <button class="btn primary big" data-act="feed">🍖 Покормить (${fmt(Game.feedCost())} 💰)</button>
        <button class="btn red big" data-act="release">🐾 Отпустить</button>`;
    } else {
      html += `<div class="card"><h2>🐾 Питомец</h2>
        <div class="muted">Нет питомца. Найди яйцо в кейсах или экспедициях и вылупи его здесь.</div></div>`;
    }
    const eggs = Object.entries(S.inv).filter(([id, n]) => DATA.ITEMS[id]?.type === "egg" && n > 0);
    for (const [id, n] of eggs) {
      html += `<button class="btn gold big" data-act="hatch" data-arg="${id}">🥚 Вылупить: ${DATA.ITEMS[id].name} (${n})</button>`;
    }
    html += `<button class="btn blue big" data-act="go" data-arg="exp">🏕️ Экспедиции</button>`;
    return html + backBtn;
  };

  screens.exp = () => {
    const S = Game.state();
    let html = "";
    if (S.expEnd > 0) {
      const exp = DATA.EXPEDITIONS[S.expKind] || DATA.EXPEDITIONS.scout;
      const ready = Game.now() >= S.expEnd;
      html += `<div class="card"><div class="row"><span>🏕️ ${exp.name}</span>
        <b class="${ready ? "ok" : "gold"}" id="exp-left">${ready ? "готово!" : fmtLeft(Math.ceil(S.expEnd - Game.now()))}</b></div>
        <div class="muted">Питомец ищет награды${ready ? " — забирай!" : ""}</div></div>`;
      if (ready) html += `<button class="btn primary big" data-act="expClaim">🎁 Забрать награду</button>`;
    } else {
      html += `<div class="card"><h2>🏕️ Экспедиции</h2>
        <div class="muted">Питомец сам ищёт награды. Нужен питомец и 3 уровень.</div></div>`;
      for (const [kind, e] of Object.entries(DATA.EXPEDITIONS)) {
        const locked = !S.pet || S.level < 3;
        html += `<div class="card"><div class="row">
          <span><b>${e.name}</b><br><span class="muted">${Math.floor(e.time / 60)} мин · 💰${e.money[0]}-${e.money[1]} · ⭐${e.xp}</span></span>
          <button class="btn ${!locked ? "primary" : ""}" data-act="expGo" data-arg="${kind}" ${locked ? "disabled" : ""}>Отправить</button>
        </div></div>`;
      }
      if (!S.pet) html += `<div class="muted">Нужен питомец — <button class="btn" data-act="go" data-arg="pet">меню питомца</button></div>`;
    }
    return html + backBtn;
  };

  screens.coll = () => {
    const S = Game.state();
    const n = S.collection.length;
    let html = `<div class="card"><h2>🏺 Коллекция (${n}/12)</h2>
      <div class="muted">Ищи артефакты в шахте, кейсах и экспедициях.</div><div class="hr"></div>`;
    for (const [need, bon] of DATA.COLLECTION_BONUS) {
      html += `<div class="${n >= need ? "ok" : "dim"}">${n >= need ? "✅" : "🔒"} ${need} шт.: +${bon.atk} атаки, +${bon.luck} удачи, +${bon.xpPct}% опыта</div>`;
    }
    html += `</div><div class="card">`;
    DATA.ARTIFACTS.forEach((aid, i) => {
      const have = S.collection.includes(aid);
      html += `<div class="row" style="padding:3px 0">
        <span>${have ? "🟩" : "⬜"} ${DATA.ITEMS[aid].emoji} ${DATA.ITEMS[aid].name}</span>
        <span class="muted">${have ? "найден" : "???"}</span></div>`;
    });
    html += `</div>`;
    return html + backBtn;
  };

  screens.top = () => {
    return `<div class="card"><h2>🏆 Топы</h2>
      <div class="muted">Соперники-шахтёры обновляются каждый день.</div></div>
      <div class="grid2">
      <button class="btn blue" data-act="top" data-arg="lvl">⭐ Уровень</button>
      <button class="btn gold" data-act="top" data-arg="money">💰 Деньги</button>
      <button class="btn red" data-act="top" data-arg="boss">👹 Боссы</button>
      </div><div id="top-result"></div>` + backBtn;
  };

  function topResult(kind) {
    const rows = Game.npcTop(kind);
    const medals = ["🥇", "🥈", "🥉"];
    let html = `<div class="card"><h3>${kind === "lvl" ? "⭐ По уровню" : kind === "money" ? "💰 По богатству" : "👹 По боссам"}</h3>`;
    rows.forEach((r, i) => {
      const val = kind === "lvl" ? `ур.${r.level}` : kind === "money" ? `${fmt(r.money)} 💰` : `${r.boss} боссов`;
      html += `<div class="row" style="padding:4px 0;${r.you ? "color:var(--accent)" : ""}">
        <span>${medals[i] || (i + 1) + "."} ${esc(r.name)}</span><b>${val}</b></div>`;
    });
    html += `</div>`;
    return html;
  }

  screens.bonus = () => {
    const S = Game.state();
    const wheelReady = Game.now() - (S.lastSpin || 0) >= 20 * 3600;
    const wheelLeft = Math.max(0, Math.ceil(20 * 3600 - (Game.now() - (S.lastSpin || 0))));
    const dailyReady = S.lastDaily !== todayStr();
    let html = `<div class="card"><h2>🎁 Бонусы</h2></div>
      <div class="card"><div class="row"><span>🎁 Ежедневный бонус</span>
      <b class="${dailyReady ? "ok" : "dim"}">день ${S.dailyStreak}</b></div>
      <div class="muted">Серия до 7 дней: до 6 000 💰 за раз</div>
      ${dailyReady ? `<button class="btn primary big" data-act="daily">Забрать бонус</button>` : `<div class="muted">Уже получен сегодня ✅</div>`}</div>
      <div class="card"><div class="row"><span>🎡 Колесо фортуны</span>
      <b class="${wheelReady ? "ok" : "dim"}">${wheelReady ? "готово!" : fmtLeft(wheelLeft)}</b></div>
      <div class="muted">Раз в 20 часов. В призах: монеты, опыт, зелья, бустеры, яйца и ДЖЕКПОТ 10 000!</div>
      ${wheelReady ? `<button class="btn gold big" data-act="wheel">🎡 Крутить!</button>` : ""}</div>
      <div class="card"><div class="row"><span>🎟 Промокод</span>
      <button class="btn blue" data-act="promo">Ввести</button></div>
      <div class="muted">Есть код из чата/гайда? Активируй здесь.</div></div>`;
    return html + backBtn;
  };

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  screens.ach = () => {
    const S = Game.state();
    const done = new Set(S.achievements);
    let html = `<div class="card"><h2>🎖 Достижения</h2>
      <div class="muted">Открыто: ${done.size}/${Object.keys(DATA.ACHIEVEMENTS).length}. За каждое — монеты, а иногда и титул.</div></div>`;
    for (const [aid, a] of Object.entries(DATA.ACHIEVEMENTS)) {
      const ok = done.has(aid);
      html += `<div class="card"><div class="row">
        <span>${ok ? "✅" : "⬜"} <b>${a.name}</b><br><span class="muted">${a.desc}${a.title ? ` · титул «${a.title}»` : ""}</span></span>
        <b class="gold">+${fmt(a.reward)}</b></div></div>`;
    }
    return html + backBtn;
  };

  screens.help = () => {
    return `<div class="card"><h2>❓ Как играть</h2>
      <ul>
        <li>⛏️ <b>Шахта</b> — выбери шахту, запусти добычу, забери урожай, продай руду.</li>
        <li>🛒 <b>Магазин</b> — качай кирку, скорость, плазму, удачу и автобур.</li>
        <li>👹 <b>Боссы</b> — пошаговые бои: атака, зелья, побег. Энергия тратится на атаки.</li>
        <li>⚔️ <b>Рейд</b> — огромный босс с таймером, награда за убийство 25 500 💰.</li>
        <li>🏰 <b>Клан</b> — бонусы к бою, казна и шахтёры-напарники.</li>
        <li>🐾 <b>Питомец</b> — яйца, кормление, бонусы; ходит в экспедиции.</li>
        <li>🎡 <b>Бонусы</b> — ежедневка, колесо и промокоды.</li>
      </ul></div>
      <div class="card"><h3>⌨️ Промокоды для сайта</h3>
      <div class="muted">start · gift · dexevo · website · brother · deep</div>
      <div class="muted">Активируются в «Бонусы → Ввести». Каждый один раз.</div></div>
      <div class="card"><h3>💾 Сохранение</h3>
      <div class="muted">Прогресс хранится в этом браузере (localStorage). Экспортируй сохранение в профиле, чтобы не потерять при смене устройства, и чтобы перенести на телефон.</div></div>
      <div class="card muted">DexEVO web · одиночная версия · 2026</div>`;
  };

  /* ================= действия ================= */
  const actions = {
    go: (arg) => go(arg),
    back: () => back(),

    mineInfo: (arg) => go("mineInfo", arg),
    mineStart: (arg) => {
      const [ok, msg] = Game.startMine(Number(arg));
      if (ok) { toast("⛏️ Добыча запущена!", "gold"); saveRender(); }
      else toast(esc(msg), "bad");
    },
    collect: () => {
      const [ok, msg] = Game.collectMine(false);
      if (ok) toast(msg, "gold");
      else toast(esc(msg), "bad");
      saveRender();
    },
    sell: () => {
      const [ok, msg] = Game.sellAll();
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    drill: () => {
      const [ok, msg] = Game.drillClaim();
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    up: (arg) => {
      const [ok, msg] = Game.buyUpgrade(arg);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    equip: (arg) => {
      const [kind, id] = arg.split(":");
      const S = Game.state();
      const store = kind === "weapons" ? DATA.WEAPONS : DATA.ARMORS;
      const e = store[id];
      if (!e) return;
      if (S.level < e.req) return toast(`Нужен уровень ${e.req}`, "bad");
      if (S.money < e.cost) return toast(`Нужно ${fmt(e.cost)} монет`, "bad");
      S.money -= e.cost;
      if (kind === "weapons") S.equipment.weapon = id; else S.equipment.armor = id;
      S.hp = Game.statsOf().maxHp;
      toast(`✅ ${esc(e.name)} куплен и надет!`, "gold");
      saveRender();
    },
    use: (arg) => {
      const [ok, msg] = Game.useItem(arg);
      toast(msg, ok ? "" : "bad");
      saveRender();
    },
    case: (arg) => {
      const [ok, msg] = Game.openCase(arg);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    bossInfo: (arg) => go("bossInfo", arg),
    bossGo: (arg) => {
      const [ok, msg] = Game.fightStart(Number(arg));
      if (ok) go("fight", arg);
      else toast(esc(msg), "bad");
      saveRender();
    },
    atk: (arg) => {
      const [res, , msg] = Game.fightAttack(Number(arg));
      if (res === "win") { toast(msg, "gold"); go("bosses"); }
      else if (res === "lose") { toast(msg, "bad"); go("bossInfo", arg); }
      else { toast(msg, res === "noenergy" ? "bad" : ""); render(); }
      saveRender(true);
    },
    pot: (arg) => {
      const [ok, msg] = Game.fightPotion(Number(arg));
      toast(msg, ok ? "" : "bad");
      render();
      saveRender(true);
    },
    flee: (arg) => {
      Game.fightFlee(Number(arg));
      toast("🏃 Сбежал из боя.");
      go("bossInfo", arg);
      saveRender(true);
    },
    raidAtk: () => {
      const [res, msg] = Game.raidAttack();
      toast(msg, res === "win" ? "gold" : res === "noenergy" ? "bad" : "");
      render();
      saveRender(true);
    },
    hatch: (arg) => {
      const [ok, msg] = Game.hatchEgg(arg);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    feed: () => {
      const [ok, msg] = Game.feedPet();
      toast(msg, ok ? "" : "bad");
      saveRender();
    },
    release: () => {
      if (!confirm("Отпустить питомца в дикие шахты?")) return;
      const [ok, msg] = Game.releasePet();
      toast(msg, "bad");
      saveRender();
    },
    expGo: (arg) => {
      const [ok, msg] = Game.startExpedition(arg);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    expClaim: () => {
      const [ok, msg] = Game.claimExpedition();
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    clanCreate: () => {
      const name = prompt("Название клана (от 3 символов):", "Deep Diggers");
      if (name === null) return;
      const tag = prompt("Тег клана (2-4 символа):", "DPK");
      if (tag === null) return;
      const [ok, msg] = Game.clanCreate(name, tag);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    clanDep: (arg) => {
      const [ok, msg] = Game.clanDeposit(Number(arg));
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    clanLeave: () => {
      if (!confirm("Покинуть клан?")) return;
      const [ok, msg] = Game.clanLeave();
      toast(msg, "bad");
      saveRender();
    },
    exch: (arg) => {
      const [ok, msg] = Game.exchange(Number(arg));
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    top: (arg) => {
      const el = document.getElementById("top-result");
      if (el) el.innerHTML = topResult(arg);
    },
    daily: () => {
      const [ok, msg] = Game.dailyClaim();
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    wheel: () => {
      const [ok, msg] = Game.wheelSpin();
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    promo: () => {
      const code = prompt("Введите промокод:");
      if (!code) return;
      const [ok, msg] = Game.applyPromo(code);
      toast(msg, ok ? "gold" : "bad");
      saveRender();
    },
    rename: () => {
      const name = prompt("Новый ник:", Game.state().name);
      if (!name) return;
      Game.state().name = name.trim().slice(0, 20) || "Шахтёр";
      const you = Game.state().clan && Game.state().clan.members.find((m) => m.you);
      if (you) you.name = Game.state().name;
      saveRender();
    },
    export: () => {
      const json = Game.exportSave();
      try {
        const blob = new Blob([json], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "dexevo-save.json";
        a.click();
        URL.revokeObjectURL(a.href);
        toast("💾 Сохранение скачано!", "gold");
      } catch (e) {
        modal(`<b>Твоё сохранение:</b><textarea readonly>${esc(json)}</textarea>`,
          [["Закрыть", null]]);
      }
    },
    import: () => {
      const json = prompt("Вставь содержимое сохранения (JSON):");
      if (!json) return;
      if (Game.importSave(json)) {
        toast("✅ Сохранение загружено!", "gold");
        go("main");
      } else toast("❌ Ошибка: неверный формат", "bad");
    },
    reset: () => {
      if (!confirm("Сбросить ВЕСЬ прогресс? Это необратимо.")) return;
      if (prompt('Для подтверждения введи "СБРОС":') !== "СБРОС") return;
      Game.reset();
      toast("🗑 Прогресс сброшен.", "bad");
      go("main");
    },
  };

  /* ================= модалка ================= */
  function modal(html, buttons) {
    $("modal-text").innerHTML = html;
    $("modal-btns").innerHTML = "";
    for (const [label, fn] of buttons) {
      const b = document.createElement("button");
      b.className = "btn primary";
      b.textContent = label;
      b.onclick = () => { $("modal").classList.add("hidden"); if (fn) fn(); };
      $("modal-btns").appendChild(b);
    }
    $("modal").classList.remove("hidden");
  }

  /* ================= рендер ================= */
  function saveRender(skipThink) {
    if (!skipThink) Game.think();
    Game.save();
    render();
  }

  function render() {
    const fn = screens[screen.name] || screens.main;
    $("content").innerHTML = fn();
    banner(screen.name);
    nav();
    topbar();
  }

  function tick() {
    Game.think();
    topbar();
    // динамические таймеры без полного ререндера
    const S = Game.state();
    const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
    if (S.mineEnd > 0) {
      const left = Math.max(0, Math.ceil(S.mineEnd - Game.now()));
      set("mine-left", left > 0 ? fmtLeft(left) : "готово!");
      if (left === 0 && screen.name === "mine") {
        const btn = document.querySelector('[data-act="collect"]');
        if (!btn) render();
      }
    }
    if (screen.name === "raid") {
      const r = S.raid;
      const ts = r.active ? r.started + DATA.RAID_DURATION : (r.cooldown || 0);
      set("raid-left", r.active
        ? fmtLeft(Math.max(0, Math.ceil(ts - Game.now())))
        : fmtLeft(Math.max(0, Math.ceil(ts - Game.now()))));
      if (!r.active && document.querySelector('[data-act="raidAtk"]')) render();
    }
    if (S.expEnd > 0) {
      const left = Math.max(0, Math.ceil(S.expEnd - Game.now()));
      set("exp-left", left > 0 ? fmtLeft(left) : "готово!");
      if (left === 0 && screen.name === "exp") render();
    }
    if (screen.name === "main") {
      // раз в 10 секунд обновляем карточки главного экрана
      if (Math.floor(Game.now()) % 10 === 0) render();
    }
  }

  /* ================= инициализация ================= */
  function init() {
    Game.load();
    document.body.addEventListener("click", (e) => {
      const el = e.target.closest("[data-act]");
      if (!el) return;
      const act = el.dataset.act;
      const arg = el.dataset.arg;
      if (actions[act]) {
        e.preventDefault();
        actions[act](arg);
      }
    });
    $("modal").addEventListener("click", (e) => {
      if (e.target.id === "modal") $("modal").classList.add("hidden");
    });
    render();
    setInterval(tick, 1000);
    setInterval(() => Game.save(), 30000);
    window.addEventListener("beforeunload", () => Game.save());
    // первый запуск — приветствие
    if (!localStorage.getItem("dexevo_seen")) {
      localStorage.setItem("dexevo_seen", "1");
      setTimeout(() => toast(`⛏️ Добро пожаловать в <b>${DATA.GAME}</b>! Промокод <b>start</b> — в «Бонусы»!`, "gold"), 400);
    }
  }

  return { init, toast, render, go };
})();

document.addEventListener("DOMContentLoaded", UI.init);
