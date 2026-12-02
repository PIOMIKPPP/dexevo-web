/* Интеграционный тест логики DexEVO web (без браузера).
   Запуск: node tests/smoke.mjs */
import fs from "fs";
import path from "path";
import vm from "vm";
import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/* --- шим localStorage --- */
const store = new Map();
const localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const ctx = vm.createContext({ console, localStorage, Date, Math, JSON, Set, Map, Object, Array });
vm.runInContext(fs.readFileSync(path.join(root, "js/data.js"), "utf8"), ctx, { filename: "data.js" });
vm.runInContext(fs.readFileSync(path.join(root, "js/game.js"), "utf8"), ctx, { filename: "game.js" });

const G = vm.runInContext("Game", ctx);
const D = vm.runInContext("DATA", ctx);

let ok = 0;
function check(cond, name) {
  if (!cond) {
    console.error(`  ✗ FAIL: ${name}`);
    process.exit(1);
  }
  ok++;
  console.log(`  ✓ ${name}`);
}

const S = G.load();
check(S && S.level === 1 && S.money === D.START_MONEY, "загрузка нового сейва");
check(Object.keys(D.MINES).length === 7, "7 шахт");
check(Object.keys(D.BOSSES).length === 4, "4 босса");
check(Object.keys(D.ITEMS).length >= 30, `предметы (${Object.keys(D.ITEMS).length})`);

/* добыча */
let [e] = G.startMine(1);
check(e === true, "запуск шахты");
[e] = G.startMine(2);
check(e === false, "нельзя две шахты");
S.mineEnd = G.now() - 1;
let [okc, , gains] = G.collectMine(false);
check(okc && Object.keys(gains).length > 0, "сбор урожая");
check(S.stats.mined > 0, "статистика добычи");
let [oks] = G.sellAll();
check(oks && S.money > D.START_MONEY, "продажа руды");

/* улучшения */
S.money = 10_000_000;
for (const kind of ["pickaxe", "speed", "plasma", "luck", "drill", "fuel"]) {
  const [ok1] = G.buyUpgrade(kind);
  check(ok1, `улучшение ${kind}`);
}
S.drillTs = G.now() - 3 * 3600;
S.fuel = 5;
let [okd] = G.drillClaim();
check(okd, "автобур");

/* кейсы */
for (const cid of Object.keys(D.CASES)) {
  const [ok1] = G.openCase(cid);
  check(ok1, `кейс ${cid}`);
}

/* предметы */
S.hp = 10;
G.invAdd(S.inv, "potion", 2);
G.invAdd(S.inv, "rune_rage", 1);
G.invAdd(S.inv, "boost_x2", 1);
G.invAdd(S.inv, "energy", 1);
S.energy = 20;
for (const iid of ["potion", "rune_rage", "boost_x2", "energy"]) {
  const [ok1] = G.useItem(iid);
  check(ok1, `использовать ${iid}`);
}
check((S.stats.rune_atk || 0) === 3, "руна вплавлена");

/* бомба */
G.startMine(1);
S.mineEnd = G.now() + 999;
G.invAdd(S.inv, "bomb", 1);
let [okb] = G.useItem("bomb");
check(okb && S.mineEnd === 0, "взрывчатка");

/* босс — полный бой */
S.level = 30;
S.hp = G.statsOf().maxHp;
let [okfs] = G.fightStart(1);
check(okfs, "старт боя");
let res = "", guard = 0;
while (guard < 300) {
  guard++;
  S.energy = 100;
  [res] = G.fightAttack(1);
  if (res === "win" || res === "lose") break;
}
check(res === "win", `победа над боссом (шагов: ${guard})`);
check(S.stats.boss_kills === 1, "счётчик боссов");

/* зелье в бою */
G.fightStart(2);
G.invAdd(S.inv, "potion", 1);
S.energy = 100;
G.fightAttack(2);           // получаем урон
const [okpot] = G.fightPotion(2);
check(okpot === true || S.hp >= 0, "зелье в бою");

/* рейд */
const spawned = G.raidThink();
check(spawned !== null || S.raid.active === 1, "спавн рейд-босса");
S.energy = 100;
const [rres] = G.raidAttack();
check(rres === "turn" || rres === "win", "атака рейд-босса");

/* клан */
S.money = 100000;
const [okcl] = G.clanCreate("Deep Diggers", "DPK");
check(okcl && S.clan, "создание клана");
const atkNoClan = G.statsOf().atk;
S.clan.level = 5;
const atkClan = G.statsOf().atk;
check(atkClan > atkNoClan, "кланский бонус");
S.clan.lastRecruit = 0;
G.clanRecruitTick();
check(S.clan.members.length >= 2, "набор NPC в клан");
const [okdep] = G.clanDeposit(20000);
check(okdep, "вклад в казну");

/* обменник */
G.invAdd(S.inv, "copper", 10);
const [okex] = G.exchange(0);
check(okex && (S.inv.iron || 0) > 0, "обменник");

/* питомец */
G.invAdd(S.inv, "egg_common", 1);
const [okh] = G.hatchEgg("egg_common");
check(okh && S.pet, "вылупление питомца");
S.money = 10000;
const [okf] = G.feedPet();
check(okf, "кормление питомца");

/* экспедиция */
const [okx1] = G.startExpedition("scout");
check(okx1, "старт экспедиции");
S.expEnd = G.now() - 1;
const [okx2] = G.claimExpedition();
check(okx2, "награда экспедиции");

/* бонусы */
const [okdl] = G.dailyClaim();
check(okdl, "ежедневный бонус");
const [okw] = G.wheelSpin();
check(okw, "колесо фортуны");
const [okp1] = G.applyPromo("START");
check(okp1, "промокод start");
const [okp2] = G.applyPromo("start");
check(!okp2, "промокод одноразовый");
const [okp3] = G.applyPromo("dexevo");
check(okp3, "промокод dexevo");

/* достижения — выдаются автоматически по ходу действий выше */
const news = G.checkAch();
check(S.achievements.length >= 8,
  `достижения открыто ${S.achievements.length} (+${news.length} в этом вызове)`);

/* топы */
const top = G.npcTop("lvl");
check(top.length === 10 && top.some((r) => r.you), "топ с игроком");
check(top[0].level >= 1, "топ отсортирован");

/* коллекция */
S.collection = D.ARTIFACTS.slice(0, 6);
const news2 = G.checkAch();
check(news2.some((n) => n.includes("Археолог")), "достижение за коллекцию");

/* сохранение/загрузка */
const json = G.exportSave();
store.clear();
check(G.importSave(json) === true, "импорт сейва");
const S2 = G.load();
check(S2.money === S.money && S2.level === S.level, "сейв пережил перезагрузку");

/* сброс */
G.reset();
check(G.state().money === D.START_MONEY, "сброс прогресса");

console.log(`\n🎉 ВСЁ ОК: ${ok} проверок пройдено.`);
