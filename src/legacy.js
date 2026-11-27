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
} from "./data.js";
export const SCHEMA = 1;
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
  if (state.bouquet.length < 3)
    return `再选 ${3 - state.bouquet.length} 枝就能交货`;
  if (state.bouquet.length > 5) return "最多选择 5 枝花";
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
export function createOrders(day, rng = Math.random) {
  let normal = shuffle(
    ORDERS.filter((o) => !o.rare),
    rng,
  ).slice(0, 3);
  if (day === 1) normal = [ORDERS[14], ORDERS[2], ORDERS[7]];
  const chosen =
    day >= 5 && rng() < 0.2
      ? normal.concat(
          shuffle(
            ORDERS.filter((o) => o.rare),
            rng,
          ).slice(0, 1),
        )
      : normal;
  return chosen.map((o, i) => {
    const copy = clone(o);
    if (copy.id === 2 && day >= 3) copy.bans = ["不能白"];
    if (day <= 2) copy.bans = copy.bans.slice(0, 1);
    if (day >= 3)
      copy.budget = Math.max(11, copy.budget + Math.floor(rng() * 9) - 4);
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
    unlocked: FLOWERS.filter((f) =>
      ["F01", "F02", "F03", "F04", "F05", "F06"].includes(f.id),
    )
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
  };
}
export function delivery(state, rng = Math.random) {
  if (state.phase !== "arrange" || legality(state)) return state;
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
    name: order.name,
    occasion: order.occasion,
    rare: order.rare,
  });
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
    n.phase = "result";
  } else {
    n.orderIndex++;
    n.bouquet = [];
    n.wrap = "W01";
    n.phase = "reception";
  }
  return n;
}
export function nextDay(state, rng = Math.random) {
  if (!["result", "shop"].includes(state.phase)) return state;
  const n = clone(state);
  n.day++;
  n.orders = createOrders(n.day, rng);
  n.orderIndex = 0;
  n.results = [];
  n.usedReviews = [];
  n.bouquet = [];
  n.wrap = "W01";
  n.phase = "home";
  return n;
}
export function buy(state, id) {
  const upgrade = UPGRADES.find((u) => u.id === id);
  if (
    state.phase !== "shop" ||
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
    !["home", "reception", "arrange", "feedback", "result", "shop"].includes(
      s.phase,
    )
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
    s.orders.length > 4 ||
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
    s.bouquet.length > 5 ||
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
        r.bouquet.length <= 5 &&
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
  return true;
}
