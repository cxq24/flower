import test from "node:test";
import assert from "node:assert/strict";
import { FLOWERS, WRAPS, ORDERS, UPGRADES } from "../src/data.js";
import {
  freshState,
  createOrders,
  score,
  total,
  violations,
  legality,
  delivery,
  advance,
  nextDay,
  buy,
  validateState,
} from "../src/game.js";
const arranging = () => ({
  ...freshState(() => 0.5),
  phase: "arrange",
  bouquet: ["F04", "F02", "F02"],
});
test("first legal order awards documented 100-point income", () => {
  const s = arranging(),
    r = score(s.orders[0], s.bouquet, s.wrap);
  assert.equal(total(s.bouquet, s.wrap), 13);
  assert.equal(r.points, 100);
  assert.equal(r.income, 23);
  assert.equal(r.stars, 5);
});
test("branch bounds and budget prevent delivery; taboos do not", () => {
  let s = arranging();
  assert.equal(legality(s), "");
  s.bouquet = ["F04"];
  assert.match(legality(s), /再选 2/);
  s.bouquet = Array(5).fill("F06");
  assert.match(legality(s), /超预算/);
  s = arranging();
  s.orders[0].bans = ["不能白"];
  assert.equal(legality(s), "");
  assert.equal(delivery(s).results[0].event, "taboo");
});
test("paper and every flower color participate in taboo checks", () => {
  const o = {
    bans: ["不能白", "不能黄", "不要玫瑰", "不能有花粉", "不要太肉麻"],
  };
  assert.deepEqual(violations(o, ["F09", "F15"], "W02"), o.bans);
});
test("main flowers determine meaning and conflict takes precedence over expected", () => {
  const o = ORDERS[0];
  assert.equal(score(o, ["F04", "F09", "F02"], "W01").breakdown.occasion, 0);
  assert.equal(score(o, ["F02", "F02", "F01"], "W01").breakdown.occasion, 0);
});
test("apology with red rose applies extra 15-point penalty", () => {
  const o = { ...ORDERS[0], bans: [], wants: ["坦诚"], conflicts: [] };
  const normal = score(
    { ...o, occasion: "别的场合" },
    ["F04", "F09", "F02"],
    "W01",
  );
  const r = score(o, ["F04", "F09", "F02"], "W01");
  assert.equal(r.points, normal.points - 15);
  assert.equal(r.event, "meaning");
});
test("mood counts repeated stems and each tag separately, including wrap", () => {
  const r = score(ORDERS[14], ["F04", "F02", "F02"], "W01");
  assert.equal(r.breakdown.mood, 20);
  const rr = score({ ...ORDERS[14], mood: "冷" }, ["F04", "F02", "F02"], "W01");
  assert.equal(rr.breakdown.mood, 8);
});
test("budget boundaries: 70 percent inclusive, 50 percent inclusive", () => {
  const o = { ...ORDERS[14], budget: 20 };
  assert.equal(score(o, ["F01", "F01", "F01"], "W01").breakdown.budget, 15);
  assert.equal(
    score({ ...o, budget: 28 }, ["F01", "F01", "F01"], "W01").breakdown.budget,
    5,
  );
  assert.equal(
    score({ ...o, budget: 29 }, ["F01", "F01", "F01"], "W01").breakdown.budget,
    0,
  );
});
test("delivery is a complete state transition and cannot award twice", () => {
  const s = arranging(),
    n = delivery(s);
  assert.equal(s.coins, 20);
  assert.equal(n.coins, 43);
  assert.equal(n.results.length, 1);
  assert.equal(n.phase, "feedback");
  assert.equal(delivery(n), n);
  assert(validateState(n));
  const a = advance(n);
  assert.equal(a.orderIndex, 1);
  assert.equal(a.results.length, 1);
  assert.equal(a.phase, "reception");
  assert.equal(advance(a), a);
  assert(validateState(a));
});
test("full day summary picks last tied best and next day retains upgrades/coins", () => {
  let s = arranging();
  for (let i = 0; i < 3; i++) {
    s.phase = "arrange";
    s.bouquet = ["F04", "F02", "F02"];
    s = advance(delivery(s, () => 0.1));
  }
  assert.equal(s.phase, "result");
  assert.equal(s.lastSummary.income, s.coins - 20);
  const n = nextDay(s, () => 0.4);
  assert.equal(n.day, 2);
  assert.equal(n.coins, s.coins);
  assert.equal(n.lastSummary.day, 1);
  assert(validateState(n));
});
test("shop is idempotent and cold flowers need both unlock and fridge", () => {
  let s = { ...arranging(), phase: "shop", coins: 100 };
  s = buy(s, "F14");
  assert.equal(s.coins, 60);
  assert(s.unlocked.includes("F14"));
  assert.equal(buy(s, "F14"), s);
  let a = { ...s, phase: "arrange", bouquet: ["F14", "F02", "F02"] };
  assert.match(legality(a), /不可用/);
  s = buy(s, "fridge");
  assert.equal(s.coins, 15);
  a = { ...s, phase: "arrange", bouquet: ["F14", "F02", "F02"] };
  a.orders[0].budget = 40;
  assert.equal(legality(a), "");
  assert.equal(buy(s, "F09"), s);
});
test("rare high scores include exactly one 20-coin bonus", () => {
  const o = { ...ORDERS[14], rare: true };
  assert.equal(score(o, ["F04", "F02", "F02"], "W01").income, 43);
  assert.equal(score(o, ["F04", "F02", "F02"], "W01").bonus, 20);
});
test("generators produce distinct orders, bounded budgets and correct rare gating", () => {
  for (let day = 1; day <= 15; day++) {
    for (let seed = 0; seed < 10; seed++) {
      let n = seed + 1;
      const random = () =>
        (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
      const orders = createOrders(day, random);
      assert.equal(new Set(orders.map((o) => o.id)).size, orders.length);
      assert(orders.every((o) => o.budget >= 11));
      if (day < 5) assert.equal(orders.length, 3);
      if (day <= 2) assert(orders.every((o) => o.bans.length <= 1));
      if (orders.length === 4) assert(orders[3].rare);
    }
  }
});
test("content includes all flowers, wraps, upgrades and short review text", () => {
  assert.equal(FLOWERS.length, 16);
  assert.equal(WRAPS.length, 6);
  assert.equal(UPGRADES.length, 15);
  assert.equal(ORDERS.filter((o) => o.rare).length, 3);
  for (const order of ORDERS) {
    const s = arranging();
    s.orders[0] = { ...order, key: "d1-o0", name: "客人" };
    s.orders[0].budget = 100;
    const n = delivery(s, () => 0.1);
    assert(Array.from(n.results[0].review).length <= 28);
  }
});
test("invalid or inconsistent records are rejected", () => {
  const s = freshState();
  assert(validateState(s));
  for (const bad of [
    { ...s, coins: -1 },
    { ...s, day: 0 },
    { ...s, orderIndex: 99 },
    { ...s, phase: "feedback" },
    { ...s, bouquet: ["missing"] },
    { ...s, schema: 2 },
  ])
    assert.equal(validateState(bad), false);
});
