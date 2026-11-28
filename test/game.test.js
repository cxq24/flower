import test from "node:test";
import assert from "node:assert/strict";
import { FLOWERS, WRAPS, ORDERS, UPGRADES, DECOR } from "../src/data.js";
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
  setBouquet,
  removeStem,
  buyDecor,
  placeDecor,
  reorderStem,
  migrateState,
} from "../src/game.js";
import {
  freshState as freshV1,
  delivery as deliveryV1,
} from "../src/legacy.js";
import {
  capacityFor,
  xpRequired,
  reputation,
  trafficFor,
  award,
  freshGrowth,
  facilitiesFor,
} from "../src/progression.js";
import { makeLayout } from "../src/layout.js";
const stems = ["F04", "F04", "F03", "F03", "F05", "F02"];
const arranging = () => {
  const s = freshState(() => 0.5);
  s.phase = "arrange";
  return setBouquet(s, stems);
};
test("new generous first order supports a full 100-point twelve-stem bouquet", () => {
  const s = setBouquet(arranging(), [
      ...Array(6).fill("F04"),
      ...Array(4).fill("F03"),
      "F05",
      "F02",
    ]),
    r = score(s.orders[0], s.bouquet, s.wrap);
  assert.equal(total(s.bouquet, s.wrap), 61);
  assert.equal(s.orders[0].budget, 83);
  assert.equal(r.points, 100);
  assert.equal(r.income, 78);
  assert.equal(legality(s), "");
});
test("new orders support 5-18 stems and cannot exceed budget", () => {
  let s = arranging();
  s = setBouquet(s, ["F04"]);
  assert.match(legality(s), /再选 4/);
  s = setBouquet(s, Array(18).fill("F06"));
  assert.match(legality(s), /超预算/);
  assert.equal(setBouquet(s, Array(19).fill("F06")), s);
});
test("taboos are advisory; packaging and all declared colors count", () => {
  const s = arranging();
  s.orders[0].bans = ["不能白"];
  assert.equal(legality(s), "");
  assert.equal(delivery(s).results[0].event, "taboo");
  const o = {
    bans: ["不能白", "不能黄", "不要玫瑰", "不能有花粉", "不要太肉麻"],
  };
  assert.deepEqual(violations(o, ["F09", "F15"], "W02"), o.bans);
});
test("meaning conflict and main-flower rules remain deterministic", () => {
  assert.equal(
    score(ORDERS[0], ["F04", "F09", "F02"], "W01").breakdown.occasion,
    0,
  );
  assert.equal(
    score(ORDERS[0], ["F02", "F02", "F01"], "W01").breakdown.occasion,
    0,
  );
});
test("apology-red-rose adjustment and exact budget boundaries", () => {
  const o = { ...ORDERS[0], bans: [], wants: ["坦诚"], conflicts: [] };
  const normal = score(
    { ...o, occasion: "别的场合" },
    ["F04", "F09", "F02"],
    "W01",
  );
  assert.equal(
    score(o, ["F04", "F09", "F02"], "W01").points,
    normal.points - 15,
  );
  assert.equal(
    score({ ...ORDERS[14], budget: 20 }, ["F01", "F01", "F01"], "W01").breakdown
      .budget,
    15,
  );
  assert.equal(
    score({ ...ORDERS[14], budget: 28 }, ["F01", "F01", "F01"], "W01").breakdown
      .budget,
    5,
  );
  assert.equal(
    score({ ...ORDERS[14], budget: 29 }, ["F01", "F01", "F01"], "W01").breakdown
      .budget,
    0,
  );
});
test("delivery updates coins, XP, reputation and lifetime revenue only once", () => {
  const s = arranging(),
    n = delivery(s);
  assert.equal(s.coins, 20);
  assert.equal(n.coins, 82);
  assert.equal(n.growth.lifetimeIncome, 62);
  assert.equal(n.growth.totalOrders, 1);
  assert.equal(n.growth.ratings[0], 4);
  assert.equal(n.growth.xp, 32);
  assert.equal(delivery(n), n);
  assert(validateState(n));
  assert(validateState(advance(n)));
});
test("completed day preserves actual custom layout and grows future capacity", () => {
  let s = arranging();
  s.layout[0].x = 100;
  for (let i = 0; i < 3; i++) {
    s.phase = "arrange";
    if (i) s = setBouquet(s, stems);
    s = advance(delivery(s, () => 0.1));
  }
  assert.equal(s.phase, "result");
  assert.equal(s.lastSummary.income, s.coins - 20);
  assert.equal(s.growth.level, 2);
  assert.equal(s.growth.pendingLevel.before, 3);
  assert.equal(s.growth.pendingLevel.after, 4);
  const n = nextDay(s, () => 0.4);
  assert.equal(n.orders.length, 4);
  assert.equal(n.day, 2);
  assert.equal(n.coins, s.coins);
  assert(validateState(n));
});
test("upgrades keep ownership idempotent; cold flowers require fridge", () => {
  let s = arranging();
  s.ui.view = "market";
  s.coins = 100;
  s = buy(s, "F14");
  assert.equal(s.coins, 60);
  assert.equal(buy(s, "F14"), s);
  s.bouquet = ["F14", "F04", "F03", "F02", "F02"];
  s.layout = makeLayout(5);
  s.orders[0].budget = 70;
  assert.match(legality(s), /不可用/);
  s = buy(s, "fridge");
  assert.equal(s.coins, 15);
  assert.equal(legality(s), "");
  assert.equal(buy(s, "F09"), s);
});
test("subtraction removes one occurrence and its position only", () => {
  let s = arranging();
  s.layout[0].x = 93;
  const n = removeStem(s, 1);
  assert.equal(n.bouquet.filter((id) => id === "F04").length, 1);
  assert.equal(n.layout[0].x, 93);
  assert.equal(n.layout.length, n.bouquet.length);
  assert.equal(removeStem(s, -1), s);
});
test("adding a flower preserves already customized positions", () => {
  let s = arranging();
  s.layout[0].x = 90;
  const n = setBouquet(s, s.bouquet.concat("F01"));
  assert.equal(n.layout[0].x, 90);
  assert.equal(n.layout.length, 7);
});
test("shop levels continue beyond four stages and ten customers", () => {
  assert(capacityFor(20) > 10);
  assert(capacityFor(100) > capacityFor(20));
  assert(xpRequired(20) > xpRequired(10));
  assert(xpRequired(10) > xpRequired(1));
  for (let n = 1; n < 40; n++) assert(capacityFor(n + 1) > capacityFor(n));
});
test("XP can cross multiple levels and explicitly records every new facility", () => {
  const g = freshGrowth();
  g.xp = xpRequired(1) - 1;
  award(g, { stars: 5, points: 100, income: 50 });
  assert.equal(g.level, 2);
  assert.deepEqual(g.pendingLevel.facilities, ["遮阳棚"]);
  assert.equal(g.pendingLevel.after, capacityFor(2));
  assert(facilitiesFor(12).some((f) => f.name === "加宽接待柜台"));
});
test("reputation controls next-day visitors, never building capacity", () => {
  let g = freshGrowth();
  g.level = 6;
  g.ratings = [1, 1, 1, 1];
  g.totalOrders = 4;
  assert.equal(trafficFor(g).count, 10);
  g.totalOrders = 5;
  g.ratings = [1, 1, 1, 1, 1];
  assert.deepEqual(trafficFor(g), { capacity: 10, ratio: 0.6, count: 6 });
  g.ratings = Array(10).fill(5);
  assert.equal(trafficFor(g).count, 10);
  assert.equal(reputation(g), 5);
});
test("serving one bad order keeps basic XP and reviews use last ten only", () => {
  const g = freshGrowth();
  for (let i = 0; i < 15; i++)
    award(g, { stars: i < 5 ? 1 : 5, points: 90, income: 1 });
  assert.equal(g.ratings.length, 10);
  assert.equal(reputation(g), 5);
  assert.equal(g.totalOrders, 15);
  assert(g.xp >= 0);
});
test("growth during the day does not add surprise visitors to existing queue", () => {
  const s = arranging();
  s.growth.xp = xpRequired(1) - 1;
  const n = delivery(s);
  assert.equal(n.growth.level, 2);
  assert.equal(n.orders.length, 3);
  assert.equal(n.dayCapacity, 3);
});
test("decor purchase, placement, movement and storage preserve unrelated state", () => {
  let s = freshState();
  s.ui.view = "market";
  const before = s.coins;
  s = buyDecor(s, "D02");
  assert.equal(s.coins, before - 18);
  assert.equal(buyDecor(s, "D02"), s);
  s.ui.view = "store";
  const n = placeDecor(s, "D02", 999, -50);
  assert.equal(n.store.placements.find((p) => p.id === "D02").x, 415);
  assert.equal(n.store.placements.find((p) => p.id === "D02").y, 100);
  assert(validateState(n));
  assert.equal(placeDecor(s, "D12", 100, 100), s);
  assert.equal(n.coins, s.coins);
});
test("content has 60 flowers, 12 wraps and 12 distinct decor items", () => {
  assert.equal(FLOWERS.length, 60);
  assert.equal(WRAPS.length, 12);
  assert.equal(DECOR.length, 12);
  assert.equal(new Set(FLOWERS.map((f) => f.id)).size, 60);
  assert.equal(new Set(DECOR.map((f) => f.id)).size, 12);
  assert.equal(UPGRADES.length, 65);
});
test("large queues remain unique by order key and rare orders replace a slot", () => {
  for (const count of [3, 10, 22, 40]) {
    const o = createOrders(6, () => 0.1, count);
    assert.equal(o.length, count);
    assert.equal(new Set(o.map((x) => x.key)).size, count);
    assert(o[o.length - 1].rare);
    assert(
      o.every(
        (x) => x.budget >= 40 && x.minBranches === 5 && x.maxBranches === 18,
      ),
    );
  }
});
test("migration preserves a live V1 order, money, unlocks and original 3-5 rules", () => {
  const old = freshV1(() => 0.5);
  old.phase = "arrange";
  old.bouquet = ["F04", "F02", "F02"];
  old.coins = 129;
  old.unlocked.push("F11");
  const s = migrateState(old);
  assert(validateState(s));
  assert.equal(s.coins, 129);
  assert(s.unlocked.includes("F11"));
  assert.equal(s.orders[0].budget, 18);
  assert.equal(s.orders[0].minBranches, 3);
  assert.deepEqual(s.bouquet, old.bouquet);
  assert.equal(legality(s), "");
  const n = delivery(s);
  assert.equal(n.coins, 152);
});
test("migrating completed V1 feedback cannot award old coins or XP twice", () => {
  const old = {
    ...freshV1(),
    phase: "arrange",
    bouquet: ["F04", "F02", "F02"],
  };
  const sent = deliveryV1(old);
  const migrated = migrateState(sent);
  assert(validateState(migrated));
  assert.equal(migrated.coins, sent.coins);
  assert.equal(migrated.growth.totalOrders, 1);
  assert.equal(delivery(migrated), migrated);
  assert.deepEqual(migrateState(migrated), migrated);
});
test("records with inconsistent placements, XP, or layout are refused", () => {
  const s = freshState();
  assert(validateState(s));
  for (const bad of [
    { ...s, schema: 5 },
    { ...s, coins: -1 },
    { ...s, layout: [{ x: 80, y: 80, r: 0 }] },
    {
      ...s,
      store: { owned: ["D01"], placements: [{ id: "D12", x: 80, y: 150 }] },
    },
    { ...s, growth: { ...s.growth, xp: 999999 } },
  ])
    assert.equal(validateState(bad), false);
});

test("V1 upgrade-store migration returns to a valid completed day without losing money", async () => {
  const legacy = await import("../src/legacy.js");
  let old = legacy.freshState(() => 0.3);
  for (let i = 0; i < 3; i++) {
    old.phase = "arrange";
    old.bouquet = ["F04", "F02", "F02"];
    old = legacy.advance(legacy.delivery(old, () => 0.2));
  }
  old.phase = "shop";
  const n = migrateState(old);
  assert(validateState(n));
  assert.equal(n.phase, "result");
  assert.equal(n.ui.view, "market");
  assert.equal(n.coins, old.coins);
  assert.equal(n.lastSummary.income, old.lastSummary.income);
  assert.equal(n.results.length, 3);
});

test("front/back changes drawing order without moving any flower positions or changing cost", () => {
  const s = arranging(),
    pos = JSON.parse(JSON.stringify(s.layout[0])),
    price = total(s.bouquet, s.wrap);
  const n = reorderStem(s, 0, true);
  assert.equal(n.bouquet[n.bouquet.length - 1], s.bouquet[0]);
  assert.deepEqual(n.layout[n.layout.length - 1], pos);
  assert.equal(total(n.bouquet, n.wrap), price);
  assert.equal(n.coins, s.coins);
  assert(validateState(n));
  const back = reorderStem(n, n.bouquet.length - 1, false);
  assert.deepEqual(back.bouquet, s.bouquet);
  assert.deepEqual(back.layout, s.layout);
});
test("all eighteen stems have valid default positions for each shape", () => {
  for (const shape of ["自然散束", "圆形花束", "高低错落"]) {
    const s = arranging();
    s.shape = shape;
    const n = setBouquet(s, Array(18).fill("F02"));
    assert.equal(n.layout.length, 18);
    assert(validateState(n));
    assert.equal(legality(n), "");
  }
});
test("schema-2 migration preserves decor, XP, positions and customer budget while enlarging capacity", () => {
  const old = arranging();
  old.schema = 2;
  old.coins = 145;
  old.orders.forEach((o) => {
    o.budget = 42;
    o.maxBranches = 9;
  });
  old.layout[0].x = 94;
  old.store.owned.push("D02");
  old.store.placements.push({ id: "D02", x: 180, y: 152 });
  const n = migrateState(old);
  assert(validateState(n));
  assert.equal(n.schema, 4);
  assert.equal(n.coins, 145);
  assert.equal(n.orders[0].budget, 42);
  assert.equal(n.orders[0].maxBranches, 18);
  assert.equal(n.layout[0].x, 94);
  assert.deepEqual(n.store, old.store);
  assert.deepEqual(n.growth, old.growth);
});
