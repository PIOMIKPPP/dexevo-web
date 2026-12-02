/* DexEVO web — статические данные игры (порт баланса из Python-версии) */
"use strict";

const DATA = {
  GAME: "DexEVO",
  START_MONEY: 500,
  MAX_ENERGY: 100,
  ENERGY_REGEN_SEC: 15,
  ATK_ENERGY_COST: 4,
  RAID_DURATION: 1800,
  RAID_COOLDOWN: 600,
  EVENT_DURATION: 900,
  DRILL_MAX_H: 8,
  FUEL_PRICE: 50,
  CLAN_PRICE: 10000,

  ORES: {
    copper:   { name: "Медь",     emoji: "🥉", price: 12 },
    iron:     { name: "Железо",   emoji: "⚙️", price: 30 },
    gold:     { name: "Золото",   emoji: "🟨", price: 75 },
    platinum: { name: "Платина",  emoji: "⚪", price: 180 },
    crystal:  { name: "Кристалл", emoji: "💎", price: 450 },
    plasma:   { name: "Плазма",   emoji: "🔮", price: 1100 },
  },

  MINES: {
    1: { name: "Старый забой",      req: 1,  time: 30,  base: 4, xp: 10,
         table: { copper: 75, iron: 25 } },
    2: { name: "Железный рудник",   req: 3,  time: 45,  base: 5, xp: 18,
         table: { iron: 65, copper: 35 } },
    3: { name: "Золотая жила",      req: 6,  time: 60,  base: 5, xp: 30,
         table: { gold: 60, iron: 40 } },
    4: { name: "Платиновый ярус",   req: 10, time: 90,  base: 5, xp: 55,
         table: { platinum: 55, gold: 45 } },
    5: { name: "Кристальные гроты", req: 15, time: 120, base: 5, xp: 95,
         table: { crystal: 55, platinum: 45 } },
    6: { name: "Ядро планеты",      req: 22, time: 180, base: 5, xp: 170,
         table: { plasma: 45, crystal: 55 } },
    7: { name: "Бездна",            req: 30, time: 240, base: 6, xp: 300,
         table: { plasma: 70, crystal: 30 } },
  },

  ITEMS: {},

  ARTIFACTS: [
    "art_1","art_2","art_3","art_4","art_5","art_6",
    "art_7","art_8","art_9","art_10","art_11","art_12",
  ],
  ART_NAMES: [
    "Осколок прошлого","Печать шахтёра","Идол глубин","Клык бездны",
    "Пыль звёзд","Сердце камня","Капля плазмы","Корона рудника",
    "Глаз голема","Плеть паутины","Чешуя дракона","Проблеск пустоты",
  ],
  COLLECTION_BONUS: [
    [3,  { atk: 5,  def: 5,  luck: 5,  xpPct: 5 }],
    [6,  { atk: 10, def: 10, luck: 10, xpPct: 10 }],
    [9,  { atk: 18, def: 18, luck: 15, xpPct: 15 }],
    [12, { atk: 30, def: 30, luck: 25, xpPct: 25 }],
  ],

  CASES: {
    bronze: { name: "Бронзовый кейс", emoji: "🥉", cost: 500,
      table: [["money",300,700,25],["potion",1,2,20],["copper",20,60,12],
              ["iron",10,30,10],["boost_x2",1,1,8],["energy",1,1,10],
              ["rune_rage",1,1,3],["egg_common",1,1,5],["art_rand",0,0,7]] },
    silver: { name: "Серебряный кейс", emoji: "🥈", cost: 2500,
      table: [["money",800,1800,22],["gold",8,20,14],["boost_luck",1,1,10],
              ["boost_speed",1,1,10],["rune_guard",1,1,6],["rune_luck",1,1,6],
              ["egg_common",1,1,8],["platinum",3,8,8],["art_rand",0,0,10],
              ["bomb",1,1,6]] },
    gold: { name: "Золотой кейс", emoji: "🥇", cost: 10000,
      table: [["money",3000,6000,20],["crystal",4,10,12],["egg_rare",1,1,7],
              ["rune_rage",1,1,8],["rune_guard",1,1,8],["rune_luck",1,1,8],
              ["boost_x2",1,1,8],["art_rand",0,0,14],["plasma",2,5,8],
              ["bomb",1,2,7]] },
    mythic: { name: "Мифический кейс", emoji: "💠", cost: 40000,
      table: [["money",15000,30000,18],["egg_rare",1,1,12],["plasma",6,15,14],
              ["art_rand",0,0,20],["rune_luck",1,2,10],["boost_x2",1,2,10],
              ["crystal",15,30,10],["case_ticket",1,1,6]] },
  },

  UPGRADES: {
    pickaxe: { name: "Мощность кирки",  emoji: "⛏️", base: 400,  step: 1.55, max: 50, desc: "+12% руды за уровень." },
    speed:   { name: "Скорость копания", emoji: "⏱️", base: 500,  step: 1.6,  max: 30, desc: "-8% времени добычи." },
    plasma:  { name: "Шанс плазмы",     emoji: "🔮", base: 1500, step: 1.7,  max: 20, desc: "+2% шанса плазмы." },
    luck:    { name: "Удача",           emoji: "🍀", base: 800,  step: 1.65, max: 50, desc: "+1 удача: редкие дропы и криты." },
    drill:   { name: "Автобур",         emoji: "🤖", base: 2000, step: 2.0,  max: 10, desc: "Добывает руду в фоне." },
    fuel:    { name: "Топливо (1 ч)",   emoji: "🛢️", base: 50,   step: 1,    max: 0,  desc: "Расход автобура." },
  },

  WEAPONS: {
    w1: { name: "Ржавая кирка",      req: 1,  atk: 4,  cost: 300,   set: "miner" },
    w2: { name: "Стальной клинок",   req: 5,  atk: 12, cost: 1800,  set: "steel" },
    w3: { name: "Молот огня",        req: 10, atk: 26, cost: 7000,  set: "flame" },
    w4: { name: "Плазменный топор",  req: 16, atk: 45, cost: 24000, set: "plasma" },
    w5: { name: "Клинок Бездны",     req: 24, atk: 75, cost: 70000, set: "void" },
  },
  ARMORS: {
    a1: { name: "Кожаный жилет",      req: 1,  def: 3,  hp: 20,  cost: 300,   set: "miner" },
    a2: { name: "Стальная броня",     req: 5,  def: 8,  hp: 50,  cost: 1800,  set: "steel" },
    a3: { name: "Огненный доспех",    req: 10, def: 16, hp: 100, cost: 7000,  set: "flame" },
    a4: { name: "Плазменный панцирь", req: 16, def: 28, hp: 170, cost: 24000, set: "plasma" },
    a5: { name: "Мантия Бездны",      req: 24, def: 45, hp: 260, cost: 70000, set: "void" },
  },
  SET_BONUS: { atk: 10, def: 10, xpPct: 15 },

  BOSSES: {
    1: { name: "Каменный голем", req: 5, hp: 150, atk: 9, def: 3,
         xp: 120, money: 900, respawn: 300, img: "boss_golem",
         desc: "Древний страж забоя. Медленный, но кулаки как валуны." },
    2: { name: "Хрустальный паук", req: 10, hp: 320, atk: 18, def: 7,
         xp: 300, money: 2500, respawn: 600, img: "boss_spider",
         desc: "Плетёт паутину из кристаллов. Укушенный становится хрупким." },
    3: { name: "Магматический дракон", req: 16, hp: 650, atk: 34, def: 14,
         xp: 700, money: 7000, respawn: 900, img: "boss_dragon",
         desc: "Спит на золотой жиле и не любит, когда её трогают." },
    4: { name: "Владыка пустоты", req: 24, hp: 1300, atk: 60, def: 26,
         xp: 1600, money: 18000, respawn: 1800, img: "boss_void",
         desc: "То, что осталось после того, как закончилась руда." },
  },

  RAID_BOSSES: [
    { name: "Колосс шахт",           hp: 4000,  atk: 25, def: 10, img: "boss_golem" },
    { name: "Плазменный левиафан",   hp: 7000,  atk: 40, def: 16, img: "boss_dragon" },
    { name: "Теневой жнец",          hp: 10000, atk: 55, def: 22, img: "boss_void" },
  ],

  PETS: {
    wolf:    { name: "Волк",      emoji: "🐺", atk: 4, def: 2, luck: 2 },
    fox:     { name: "Лиса",      emoji: "🦊", atk: 2, def: 3, luck: 6 },
    golem:   { name: "Големчик",  emoji: "🗿", atk: 3, def: 6, luck: 0 },
    dragon:  { name: "Дракончик", emoji: "🐲", atk: 7, def: 4, luck: 3 },
    phoenix: { name: "Феникс",    emoji: "🐦‍🔥", atk: 6, def: 3, luck: 8 },
  },
  EGG_TABLES: {
    common: { wolf: 40, fox: 35, golem: 25 },
    rare:   { dragon: 55, phoenix: 45 },
  },

  EXPEDITIONS: {
    scout: { name: "Разведка",         time: 600,   money: [100, 400],   xp: 40 },
    deep:  { name: "Глубокая вылазка", time: 3600,  money: [600, 2000],  xp: 200 },
    core:  { name: "Поход в Ядро",     time: 14400, money: [3000, 9000], xp: 800 },
  },

  EVENTS: {
    x2ore: { name: "Обвал руды",     emoji: "⛏️", desc: "x2 руды за сбор!" },
    x2xp:  { name: "Просветление",   emoji: "✨", desc: "x2 опыта за всё!" },
    lucky: { name: "Счастливая жила", emoji: "🍀", desc: "+10% к плазме и удаче!" },
    boss:  { name: "Ярость боссов",  emoji: "💢", desc: "x2 наград за боссов!" },
  },

  WHEEL: [
    { w: 25, kind: "money", val: 500,   text: "💰 500 монет" },
    { w: 20, kind: "money", val: 1000,  text: "💰 1 000 монет" },
    { w: 14, kind: "money", val: 2500,  text: "💰 2 500 монет" },
    { w: 10, kind: "item",  val: "potion", n: 2, text: "🧪 2 зелья" },
    { w: 8,  kind: "item",  val: "boost_x2", n: 1, text: "📈 бустер x2" },
    { w: 7,  kind: "xp",    val: 300,   text: "⭐ 300 опыта" },
    { w: 5,  kind: "item",  val: "egg_common", n: 1, text: "🥚 яйцо" },
    { w: 4,  kind: "item",  val: "case_ticket", n: 1, text: "🎫 билет" },
    { w: 3,  kind: "money", val: 10000, text: "💎 ДЖЕКПОТ 10 000!" },
  ],

  ACHIEVEMENTS: {
    first_mine: { name: "Первая выемка", desc: "Добудь руду", reward: 300,
      title: "Начинающий шахтёр", check: ["stat", "mined", 1] },
    mined_500:  { name: "Половинка", desc: "Добудь 500 руды", reward: 2000,
      check: ["stat", "mined", 500] },
    mined_5000: { name: "Исследователь", desc: "Добудь 5 000 руды", reward: 15000,
      title: "Мастер кайла", check: ["stat", "mined", 5000] },
    level_5:  { name: "Разогрев", desc: "Достигни 5 уровня", reward: 500,
      check: ["level", 5, 0] },
    level_10: { name: "Опытный", desc: "Достигни 10 уровня", reward: 2500,
      title: "Опытный копатель", check: ["level", 10, 0] },
    level_20: { name: "Ветеран", desc: "Достигни 20 уровня", reward: 15000,
      title: "Ветеран глубин", check: ["level", 20, 0] },
    kill_1:   { name: "Боссолом", desc: "Убей босса", reward: 500,
      check: ["stat", "boss_kills", 1] },
    kill_25:  { name: "Охотник", desc: "Убей 25 боссов", reward: 12000,
      title: "Боссолом", check: ["stat", "boss_kills", 25] },
    clan:     { name: "Не одиночка", desc: "Создай клан", reward: 1000,
      title: "Семьянин", check: ["flag", "clan", 0] },
    cases_10: { name: "Коллекционер", desc: "Открой 10 кейсов", reward: 3000,
      check: ["stat", "cases", 10] },
    spin_1:   { name: "Азартный", desc: "Крутаны колесо фортуны", reward: 400,
      check: ["stat", "spins", 1] },
    exp_5:    { name: "Путешественник", desc: "5 экспедиций", reward: 5000,
      title: "Следопыт", check: ["stat", "exps", 5] },
    art_6:    { name: "Археолог", desc: "Собери 6 артефактов", reward: 8000,
      check: ["collection", 6, 0] },
    rich:     { name: "Толстосум", desc: "Накопи 100 000 монет", reward: 10000,
      title: "Толстосум", check: ["money", 100000, 0] },
    boost_1:  { name: "Разгон", desc: "Активируй бустер", reward: 300,
      check: ["stat", "boosts", 1] },
  },

  PROMOS: {
    start:   { money: 1000, items: {} },
    gift:    { money: 500,  items: { potion: 3 } },
    dexevo:  { money: 2000, items: { boost_x2: 1 } },
    website: { money: 1500, items: { egg_common: 1 } },
    brother: { money: 3000, items: {} },
    deep:    { money: 800,  items: { energy: 2 } },
  },

  NPC_NAMES: [
    "Кузя3000","Рудокоп228","Глубинный_Волк","Плазменный","ТеньШахты",
    "Боссолом228","ШахтёрПро","Кристаллический","Волчара","МагнатДэкс",
    "ОхотникЗаРудой","КиркаМастер","ДобывайЛюбо","ПещерныйБарон","Топорёк",
    "Счастливчик","ЗолотойПалец","МастерКейсов","ПлазмоМастер","БезднаНе-Спи",
  ],

  CLAN_ROLES: ["Доброволец","Шахтёр","Буровик","Добытчик","Ветеран","Мастер"],
};

/* --- предметы: генерируем из руды + руками --- */
(function initItems() {
  for (const id of Object.keys(DATA.ORES)) {
    const o = DATA.ORES[id];
    DATA.ITEMS[id] = { name: o.name, emoji: o.emoji, type: "ore", price: o.price,
      desc: "Продай в магазине." };
  }
  Object.assign(DATA.ITEMS, {
    potion:   { name: "Зелье жизни", emoji: "🧪", type: "consumable",
                price: 120, heal: 60, desc: "Восстанавливает 60 HP." },
    energy:   { name: "Энергетик", emoji: "⚡", type: "consumable",
                price: 150, energy: 40, desc: "Даёт 40 энергии." },
    bomb:     { name: "Взрывчатка", emoji: "💥", type: "consumable",
                price: 400, desc: "Мгновенно завершает добычу." },
    rune_rage:  { name: "Руна ярости", emoji: "🔱", type: "rune",
                price: 800, atk: 3, desc: "+3 к атаке навсегда." },
    rune_guard: { name: "Руна защиты", emoji: "🛡️", type: "rune",
                price: 800, def: 3, desc: "+3 к защите навсегда." },
    rune_luck:  { name: "Руна удачи", emoji: "🍀", type: "rune",
                price: 900, luck: 5, desc: "+5 к удаче навсегда." },
    boost_x2:   { name: "Бустер x2 руды", emoji: "📈", type: "booster",
                price: 600, dur: 1800, effect: "x2ore",
                desc: "x2 руды на 30 минут." },
    boost_luck: { name: "Бустер удачи", emoji: "🌟", type: "booster",
                price: 500, dur: 1800, effect: "luck",
                desc: "+15 удачи на 30 минут." },
    boost_speed:{ name: "Бустер скорости", emoji: "🚀", type: "booster",
                price: 550, dur: 1800, effect: "speed",
                desc: "Добыча -40% времени на 30 минут." },
    egg_common: { name: "Обычное яйцо", emoji: "🥚", type: "egg",
                price: 1500, tier: "common",
                desc: "Вылупи питомца в меню «Питомец»." },
    egg_rare:   { name: "Редкое яйцо", emoji: "🐣", type: "egg",
                price: 6000, tier: "rare",
                desc: "Шанс на сильного питомца." },
    case_ticket:{ name: "Билет в розыгрыш", emoji: "🎫", type: "misc",
                price: 0, desc: "Подарок за серию ежедневок." },
  });
  DATA.ART_NAMES.forEach((n, i) => {
    DATA.ITEMS["art_" + (i + 1)] = { name: n, emoji: "🏺", type: "artifact",
      price: 300 + i * 100, desc: "Артефакт коллекции." };
  });
})();

/* цепочка обменника: [отдать, сколько, получить, сколько] */
DATA.EXCHANGE = [
  ["copper", 3, "iron", 1],
  ["iron", 3, "gold", 1],
  ["gold", 3, "platinum", 1],
  ["platinum", 3, "crystal", 1],
  ["crystal", 3, "plasma", 1],
];
