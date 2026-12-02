import fs from "fs";
import path from "path";
import { JSDOM } from "jsdom";

const root = "/home/user/DexEVO-Web";
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const dom = new JSDOM(html, { url: "https://dexevo.local/", runScripts: "dangerously" });
const { window } = dom;
const doc = window.document;

let fails = 0;
const check = (c, n) => { console.log((c ? "  ✓ " : "  ✗ FAIL: ") + n); if (!c) fails++; };

// как в браузере: настоящие <script> с текстом, jsdom выполняет их в общем контексте
for (const f of ["js/data.js", "js/game.js", "js/ui.js"]) {
  const s = doc.createElement("script");
  s.textContent = fs.readFileSync(path.join(root, f), "utf8");
  doc.body.appendChild(s);
}
doc.dispatchEvent(new window.Event("DOMContentLoaded", { bubbles: true }));

const ev = (code) => window.eval(code);

check(doc.getElementById("content").innerHTML.length > 100, "главный экран отрендерен");
check(doc.getElementById("nav").querySelectorAll("button").length === 16, "16 кнопок навигации");
check(doc.getElementById("tb-money").textContent.includes("500"), "стартовые 500 монет");

const click = (sel) => {
  const el = doc.querySelector(sel);
  if (!el) { console.error("  нет элемента:", sel); fails++; return false; }
  el.click();
  return true;
};

for (const scr of ["mine", "shop", "bag", "cases", "bosses", "raid", "clan", "exchange", "pet", "exp", "coll", "top", "bonus", "ach", "profile", "help"]) {
  click(`#nav button[data-arg="${scr}"]`);
  const txt = doc.getElementById("content").textContent;
  check(txt.length > 20, `экран ${scr} открылся`);
}

// полный цикл добычи кликами
click('#nav button[data-arg="mine"]');
click('[data-act="go"][data-arg="mineList"]');
check(doc.getElementById("content").textContent.includes("Шахты"), "список шахт");
click('[data-act="mineInfo"][data-arg="1"]');
check(doc.getElementById("content").textContent.includes("Старый забой"), "инфо шахты");
click('[data-act="mineStart"]');
check(ev("Game.state().mineEnd") > 0, "добыча запущена через UI");
ev("Game.state().mineEnd = Game.now() - 1");
click('[data-act="go"][data-arg="mine"]');
check(!!doc.querySelector('[data-act="collect"]'), "кнопка «Собрать» появилась");
click('[data-act="collect"]');
check(ev("Game.state().stats.mined") > 0, "урожай собран через UI");

click('[data-act="sell"]');
check(ev("Game.state().money") > 500, "продажа через UI");
ev("Game.state().money = 100000");
click('#nav button[data-arg="shop"]');
click('[data-act="up"][data-arg="pickaxe"]');
check(ev("Game.state().pickaxe") === 2, "улучшение кирки через UI");

// бой с боссом через UI
ev("Game.state().level = 30");
click('#nav button[data-arg="bosses"]');
click('[data-act="bossInfo"][data-arg="1"]');
click('[data-act="bossGo"]');
check(doc.getElementById("content").textContent.includes("Каменный голем"), "экран боя");
let guard = 0;
while (guard < 300 && ev("Game.bossState(1) && Game.bossState(1).hp > 0")) {
  guard++;
  ev("Game.state().energy = 100");
  const btn = doc.querySelector('[data-act="atk"]');
  if (!btn) break;
  btn.click();
}
check(ev("Game.state().stats.boss_kills") >= 1, `босс убит через UI (шагов ${guard})`);

// бонусы через UI
click('#nav button[data-arg="bonus"]');
click('[data-act="daily"]');
check(ev("Game.state().lastDaily") !== "", "ежедневка через UI");

const raw = window.localStorage.getItem("dexevo_save_v2");
check(!!raw && JSON.parse(raw).money > 0, "сейв в localStorage");
check(ev("Game.exportSave()").length > 100, "экспорт сейва");

if (fails) { console.error(`\n${fails} ПРОВАЛОВ`); process.exit(1); }
console.log("\n🎉 DOM-ТЕСТ: всё работает как в браузере!");
process.exit(0);
