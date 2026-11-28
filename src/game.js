import { UI_VIEWS, normalizeNavigation } from "./navigation.js";
import {
  FLOWERS,
  WRAPS,
  ORDERS,
  UPGRADES,
  NAMES,
  LOOKS,
  REVIEWS,
  byFlower,
  byWrap,
  DECOR,
  byDecor,
} from "./data.js";
import { makeLayout, validLayout, SHAPES, clamp } from "./layout.js";
import { freshGrowth, award, trafficFor, validGrowth } from "./progression.js";
import { validateState as validateV1 } from "./legacy.js";
export const SCHEMA = 4;
export const clone = (x) => JSON.parse(JSON.stringify(x));
export function availableFlowers(state) {
  return FLOWERS.filter(
    (f) => state.unlocked.includes(f.id) && (!f.cold || state.fridge),
  );
}
export function total(bouquet, wrap) {
  return (
    bouquet.reduce((s, id) => s + byFlower(id).price, 0) +
    (byWrap(wrap)?.price || 0)
  );
}
export function violations(order, bouquet, wrap) {
  const flowers = bouquet.map(byFlower),
    items = flowers.concat(byWrap(wrap) || []);
  return order.bans.filter((b) =>
    b === "不要玫瑰"
      ? flowers.some((f) => ["F07", "F08", "F09"].includes(f.id))
      : b === "不能有花粉"
        ? flowers.some((f) => f.pollen)
        : b === "不要太肉麻"
          ? flowers.some((f) => f.romantic)
          : b.startsWith("不能")
            ? items.some((f) => f.colors.includes(b.slice(2)))
            : false,
  );
}
export function legality(state) {
  const order = state.orders[state.orderIndex],
    min = order.minBranches || 5,
    max = order.maxBranches || 18;
  if (state.bouquet.length < min)
    return `再选 ${min - state.bouquet.length} 枝就能交货`;
  if (state.bouquet.length > max) return `最多选择 ${max} 枝花`;
  if (!byWrap(state.wrap)) return "请选择包装";
  if (
    !state.bouquet.every((id) =>
      availableFlowers(state).some((f) => f.id === id),
    )
  )
    return "花材当前不可用";
  if (!state.unlocked.includes(state.wrap)) return "包装尚未解锁";
  const over =
    total(state.bouquet, state.wrap) - state.orders[state.orderIndex].budget;
  return over > 0 ? `超预算 ${over} 金币，请减一点` : "";
}
export function score(order, bouquet, wrap) {
  const flowers = bouquet.map(byFlower),
    paper = byWrap(wrap),
    main = flowers.filter((f) => f.main),
    bad = violations(order, bouquet, wrap);
  const taboo = order.bans.length
    ? (40 * (order.bans.length - bad.length)) / order.bans.length
    : 40;
  const conflict = main.some((f) =>
    f.meanings.some((x) => order.conflicts.includes(x)),
  );
  const expected = main.some((f) =>
    f.meanings.some((x) => order.wants.includes(x)),
  );
  const occasion = !main.length || conflict ? 0 : expected ? 25 : 10;
  let votes = 0,
    target = 0;
  flowers.concat(paper).forEach((f) =>
    f.tags.forEach((t) => {
      votes++;
      if (t === order.mood) target++;
    }),
  );
  const mood = target === 0 ? 0 : target >= votes / 2 ? 20 : 8;
  const ratio = total(bouquet, wrap) / order.budget,
    budget = ratio >= 0.7 ? 15 : ratio >= 0.5 ? 5 : 0;
  const apology = order.occasion === "道歉" && bouquet.includes("F09");
  const points = Math.max(
    0,
    Math.min(100, taboo + occasion + mood + budget - (apology ? 15 : 0)),
  );
  const stars =
    points >= 90
      ? 5
      : points >= 75
        ? 4
        : points >= 60
          ? 3
          : points >= 40
            ? 2
            : 1;
  const rates = { 5: 0.85, 4: 0.7, 3: 0.55, 2: 0.35, 1: 0.2 },
    extra = { 5: 8, 4: 4, 3: 0, 2: 0, 1: 0 };
  const bonus = order.rare && stars >= 4 ? 20 : 0;
  return {
    points,
    stars,
    income: Math.floor(order.budget * rates[stars]) + extra[stars] + bonus,
    bonus,
    bad,
    breakdown: { taboo, occasion, mood, budget },
    event:
      conflict || apology
        ? "meaning"
        : bad.length
          ? "taboo"
          : stars === 5 && budget === 15
            ? "understood"
            : bonus
              ? "rare"
              : !main.length
                ? "leaves"
                : null,
  };
}
function shuffle(items, rng) {
  return items
    .map((item) => ({ item, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item);
}
export function createOrders(day, rng = Math.random, count = 3) {
  const normalPool = ORDERS.filter((o) => !o.rare),
    chosen = [];
  while (chosen.length < count) {
    const batch = shuffle(normalPool, rng);
    chosen.push(...batch.slice(0, count - chosen.length));
  }
  if (day === 1) {
    chosen.splice(
      0,
      Math.min(3, count),
      ...[ORDERS[14], ORDERS[2], ORDERS[7]].slice(0, count),
    );
  }
  if (day >= 5 && rng() < 0.2)
    chosen[chosen.length - 1] = shuffle(
      ORDERS.filter((o) => o.rare),
      rng,
    )[0];
  return chosen.map((o, i) => {
    const copy = clone(o);
    if (copy.id === 2 && day >= 3) copy.bans = ["不能白"];
    if (day <= 2) copy.bans = copy.bans.slice(0, 1);
    copy.budget = Math.max(
      40,
      copy.budget + 65 + (day >= 3 ? Math.floor(rng() * 9) - 4 : 0),
    );
    copy.minBranches = 5;
    copy.maxBranches = 18;
    copy.name = NAMES[Math.floor(rng() * NAMES.length)];
    copy.look = LOOKS[Math.floor(rng() * LOOKS.length)];
    copy.key = `d${day}-o${i}`;
    return copy;
  });
}
export function freshState(rng = Math.random) {
  return {
    schema: SCHEMA,
    phase: "home",
    day: 1,
    coins: 20,
    unlocked: FLOWERS.filter((f) => f.initial)
      .map((f) => f.id)
      .concat(WRAPS.filter((w) => w.initial).map((w) => w.id)),
    fridge: false,
    orders: createOrders(1, rng),
    orderIndex: 0,
    bouquet: [],
    wrap: "W01",
    results: [],
    lastSummary: null,
    usedReviews: [],
    layout: [],
    shape: "自然散束",
    growth: freshGrowth(),
    dayCapacity: 3,
    dayTrafficRatio: 1,
    store: { owned: ["D01"], placements: [{ id: "D01", x: 62, y: 267 }] },
    ui: { view: "store", returnView: null },
  };
}
export function delivery(state, rng = Math.random) {
  if (!["arrange", "preview"].includes(state.phase) || legality(state))
    return state;
  const next = clone(state),
    order = next.orders[next.orderIndex];
  if (next.results.some((r) => r.key === order.key)) return state;
  const result = score(order, next.bouquet, next.wrap);
  const messages = {
    meaning: "你这是来催分手的吗？",
    taboo: `${result.bad[0]}，我说过了。算了。`,
    understood: "好像没说明白，但你看懂了。",
    rare: "深夜的心事，竟然被一束花接住了。",
    leaves: "这更像一把草，不过绿得很认真。",
  };
  const options = REVIEWS[result.stars].filter(
    (s) => !next.usedReviews.includes(s),
  );
  result.review = result.event
    ? messages[result.event]
    : (options.length ? options : REVIEWS[result.stars])[
        Math.floor(rng() * (options.length || REVIEWS[result.stars].length))
      ];
  next.usedReviews.push(result.review);
  next.results.push({
    ...result,
    key: order.key,
    bouquet: next.bouquet.slice(),
    wrap: next.wrap,
    layout: clone(next.layout),
    shape: next.shape,
    name: order.name,
    occasion: order.occasion,
    rare: order.rare,
  });
  next.results[next.results.length - 1].xp = award(next.growth, result);
  next.coins += result.income;
  next.phase = "feedback";
  return next;
}
export function summary(state) {
  const results = state.results;
  if (!results.length) return null;
  const best = results.reduce((a, b) => (b.points >= a.points ? b : a));
  const events = results.filter((r) => r.event);
  const ranked = results.slice().sort((a, b) => a.points - b.points);
  const chosen = events.length
    ? events.find((r) => r.event === "meaning") || events[0]
    : ranked[0].stars === 5
      ? results[results.length - 1]
      : ranked[0];
  return {
    day: state.day,
    bouquet: best.bouquet.slice(),
    wrap: best.wrap,
    layout: clone(best.layout || makeLayout(best.bouquet.length)),
    shape: best.shape || "自然散束",
    income: results.reduce((s, r) => s + r.income, 0),
    review: chosen.review,
    rare: results.some((r) => r.bonus > 0),
    stars: best.stars,
  };
}
export function advance(state) {
  if (state.phase !== "feedback") return state;
  const n = clone(state);
  if (n.orderIndex === n.orders.length - 1) {
    n.lastSummary = summary(n);
    n.growth.bestDayIncome = Math.max(
      n.growth.bestDayIncome,
      n.lastSummary.income,
    );
    n.phase = "result";
  } else {
    n.orderIndex++;
    n.bouquet = [];
    n.layout = [];
    n.wrap = "W01";
    n.phase = "reception";
  }
  return n;
}
export function nextDay(state, rng = Math.random) {
  if (!["result", "shop"].includes(state.phase)) return state;
  const n = clone(state);
  n.day++;
  const traffic = trafficFor(n.growth);
  n.dayCapacity = traffic.capacity;
  n.dayTrafficRatio = traffic.ratio;
  n.orders = createOrders(n.day, rng, traffic.count);
  n.orderIndex = 0;
  n.results = [];
  n.usedReviews = [];
  n.bouquet = [];
  n.layout = [];
  n.wrap = "W01";
  n.phase = "home";
  return n;
}
export function buy(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (
    (state.phase !== "shop" && state.ui.view !== "market") ||
    !upgrade ||
    state.coins < upgrade.price ||
    state.unlocked.includes(id) ||
    (id === "fridge" && state.fridge)
  )
    return state;
  const n = clone(state);
  n.coins -= upgrade.price;
  if (id === "fridge") n.fridge = true;
  else n.unlocked.push(id);
  return n;
}
export function validateState(s) {
  if (
    !s ||
    s.schema !== SCHEMA ||
    ![
      "home",
      "reception",
      "arrange",
      "preview",
      "feedback",
      "result",
      "shop",
    ].includes(s.phase)
  )
    return false;
  if (
    !Number.isSafeInteger(s.day) ||
    s.day < 1 ||
    !Number.isSafeInteger(s.coins) ||
    s.coins < 0 ||
    typeof s.fridge !== "boolean"
  )
    return false;
  if (
    !Array.isArray(s.unlocked) ||
    new Set(s.unlocked).size !== s.unlocked.length ||
    !s.unlocked.every((id) => byFlower(id) || byWrap(id))
  )
    return false;
  if (
    !Array.isArray(s.orders) ||
    s.orders.length < 3 ||
    s.orders.length > 15000 ||
    !Number.isInteger(s.orderIndex) ||
    s.orderIndex < 0 ||
    s.orderIndex >= s.orders.length
  )
    return false;
  if (
    !s.orders.every(
      (o) =>
        ORDERS.some((t) => t.id === o.id) &&
        Number.isInteger(o.budget) &&
        o.budget >= 11 &&
        Array.isArray(o.bans) &&
        o.bans.every((x) =>
          [
            "不能红",
            "不能白",
            "不能黄",
            "不要玫瑰",
            "不能有花粉",
            "不要太肉麻",
          ].includes(x),
        ) &&
        Array.isArray(o.wants) &&
        Array.isArray(o.conflicts) &&
        typeof o.key === "string" &&
        typeof o.name === "string" &&
        typeof o.line === "string",
    )
  )
    return false;
  if (
    !Array.isArray(s.bouquet) ||
    s.bouquet.length > 18 ||
    !s.bouquet.every((id) => byFlower(id) && s.unlocked.includes(id)) ||
    !byWrap(s.wrap) ||
    !s.unlocked.includes(s.wrap) ||
    !Array.isArray(s.usedReviews)
  )
    return false;
  if (
    !Array.isArray(s.results) ||
    s.results.length > s.orders.length ||
    new Set(s.results.map((r) => r.key)).size !== s.results.length
  )
    return false;
  if (
    !s.results.every(
      (r) =>
        s.orders.some((o) => o.key === r.key) &&
        Number.isFinite(r.points) &&
        r.points >= 0 &&
        r.points <= 100 &&
        Number.isInteger(r.income) &&
        r.income >= 0 &&
        Number.isInteger(r.stars) &&
        r.stars >= 1 &&
        r.stars <= 5 &&
        typeof r.review === "string" &&
        Array.isArray(r.bouquet) &&
        r.bouquet.length >= 3 &&
        r.bouquet.length <= 18 &&
        r.bouquet.every(byFlower) &&
        byWrap(r.wrap),
    )
  )
    return false;
  if (
    s.results.length !==
    s.orderIndex +
      (s.phase === "feedback" || s.phase === "result" || s.phase === "shop"
        ? 1
        : 0)
  )
    return false;
  if (
    ["result", "shop"].includes(s.phase) &&
    s.results.length !== s.orders.length
  )
    return false;
  if (
    s.lastSummary !== null &&
    (!s.lastSummary ||
      !Array.isArray(s.lastSummary.bouquet) ||
      !s.lastSummary.bouquet.every(byFlower) ||
      !byWrap(s.lastSummary.wrap) ||
      typeof s.lastSummary.review !== "string" ||
      !Number.isSafeInteger(s.lastSummary.income))
  )
    return false;
  if (new Set(s.orders.map((o) => o.key)).size !== s.orders.length)
    return false;
  if (
    !validGrowth(s.growth) ||
    !validLayout(s.layout, s.bouquet.length) ||
    !SHAPES.includes(s.shape)
  )
    return false;
  if (
    !s.ui ||
    !UI_VIEWS.includes(s.ui.view) ||
    !UI_VIEWS.includes(s.ui.returnView)
  )
    return false;
  if (
    !Number.isSafeInteger(s.dayCapacity) ||
    s.dayCapacity < 3 ||
    ![1, 0.85, 0.7, 0.6].includes(s.dayTrafficRatio)
  )
    return false;
  if (
    !s.orders.every(
      (o) =>
        Number.isInteger(o.minBranches) &&
        Number.isInteger(o.maxBranches) &&
        o.minBranches >= 3 &&
        o.maxBranches <= 18 &&
        o.minBranches <= o.maxBranches,
    )
  )
    return false;
  if (
    !s.store ||
    !Array.isArray(s.store.owned) ||
    !s.store.owned.every(byDecor) ||
    new Set(s.store.owned).size !== s.store.owned.length ||
    !Array.isArray(s.store.placements) ||
    s.store.placements.length > s.store.owned.length ||
    new Set(s.store.placements.map((p) => p.id)).size !==
      s.store.placements.length ||
    !s.store.placements.every(
      (p) =>
        s.store.owned.includes(p.id) &&
        Number.isFinite(p.x) &&
        p.x >= 25 &&
        p.x <= 415 &&
        Number.isFinite(p.y) &&
        p.y >= 100 &&
        p.y <= 310,
    )
  )
    return false;
  if (!s.results.every((r) => validLayout(r.layout, r.bouquet.length)))
    return false;
  return true;
}

export function migrateState(raw) {
  if (raw && raw.schema === SCHEMA) return clone(raw);
  if (raw && raw.schema === 3) {
    const n = clone(raw);
    n.schema = SCHEMA;
    return normalizeNavigation(n);
  }
  if (raw && raw.schema === 2) {
    const n = clone(raw);
    n.schema = SCHEMA;
    n.unlocked = Array.from(
      new Set(
        n.unlocked.concat(FLOWERS.filter((f) => f.initial).map((f) => f.id)),
      ),
    );
    n.orders.forEach((o, i) => {
      if (i >= n.orderIndex) o.maxBranches = Math.max(o.maxBranches, 18);
    });
    return normalizeNavigation(n);
  }
  if (!raw || raw.schema !== 1 || !validateV1(raw))
    throw new Error("旧版存档校验未通过，不会覆盖原记录。");
  const s = clone(raw);
  s.schema = SCHEMA;
  s.unlocked = Array.from(
    new Set(
      s.unlocked.concat(FLOWERS.filter((f) => f.initial).map((f) => f.id)),
    ),
  );
  s.growth = freshGrowth();
  s.results.forEach((r) => {
    r.layout = makeLayout(r.bouquet.length);
    r.shape = "自然散束";
    award(s.growth, r);
  });
  s.growth.pendingLevel = null;
  if (s.lastSummary) {
    s.lastSummary.layout = makeLayout(s.lastSummary.bouquet.length);
    s.lastSummary.shape = "自然散束";
    s.growth.bestDayIncome = s.lastSummary.income;
  }
  s.orders = s.orders.map((o) => ({ ...o, minBranches: 3, maxBranches: 5 }));
  s.layout = makeLayout(s.bouquet.length);
  s.shape = "自然散束";
  s.dayCapacity = s.orders.length;
  s.dayTrafficRatio = 1;
  s.store = { owned: ["D01"], placements: [{ id: "D01", x: 62, y: 267 }] };
  s.ui = { view: raw.phase === "shop" ? "market" : null, returnView: null };
  if (s.phase === "shop") s.phase = "result";
  return normalizeNavigation(s);
}
export function setBouquet(state, ids) {
  if (
    state.phase !== "arrange" ||
    ids.length > state.orders[state.orderIndex].maxBranches
  )
    return state;
  const n = clone(state);
  n.bouquet = ids.slice();
  const defaults = makeLayout(ids.length, n.shape);
  n.layout = defaults.map((p, i) =>
    i < state.layout.length && state.bouquet[i] === ids[i]
      ? clone(state.layout[i])
      : p,
  );
  return n;
}
export function removeStem(state, index) {
  if (
    state.phase !== "arrange" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.bouquet.length
  )
    return state;
  const n = clone(state);
  n.bouquet.splice(index, 1);
  n.layout.splice(index, 1);
  return n;
}
export function buyDecor(state, id) {
  const d = byDecor(id);
  if (
    state.ui.view !== "market" ||
    !d ||
    state.store.owned.includes(id) ||
    state.coins < d.price
  )
    return state;
  const n = clone(state);
  n.coins -= d.price;
  n.store.owned.push(id);
  return n;
}
export function placeDecor(state, id, x, y) {
  if (state.ui.view !== "store" || !state.store.owned.includes(id))
    return state;
  const n = clone(state),
    p = {
      id,
      x: clamp(Math.round(x / 4) * 4, 25, 415),
      y: clamp(Math.round(y / 4) * 4, 100, 310),
    },
    index = n.store.placements.findIndex((p) => p.id === id);
  if (index >= 0) n.store.placements[index] = p;
  else n.store.placements.push(p);
  return n;
}

export function reorderStem(state, index, front = true) {
  if (
    !["arrange", "preview"].includes(state.phase) ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= state.bouquet.length
  )
    return state;
  const n = clone(state),
    id = n.bouquet.splice(index, 1)[0],
    p = n.layout.splice(index, 1)[0],
    target = front ? n.bouquet.length : 0;
  n.bouquet.splice(target, 0, id);
  n.layout.splice(target, 0, p);
  return n;
}

export function useDecor(state, id) {
  const d = byDecor(id);
  if (!d || !state.store.owned.includes(id)) return state;
  const n = clone(state);
  n.ui = { view: "store", returnView: null };
  if (n.store.placements.some((p) => p.id === id)) return n;
  return placeDecor(n, id, d.x, d.y);
}
