export const capacityFor = (level) => 3 + Math.floor((level - 1) * 1.4);
export const xpRequired = (level) => 60 + Math.floor(22 * Math.pow(level, 1.5));
export function facilitiesFor(level) {
  return [
    { level: 1, name: "基础配花工作台" },
    { level: 2, name: "遮阳棚" },
    { level: 3, name: "门头招牌" },
    { level: 5, name: "陈列花架" },
    { level: 8, name: "扩展展示窗" },
    { level: 12, name: "加宽接待柜台" },
  ].filter((x) => x.level <= level);
}
export const reputation = (g) =>
  g.ratings.length
    ? Math.round(
        (g.ratings.reduce((a, b) => a + b, 0) / g.ratings.length) * 10,
      ) / 10
    : null;
export function trafficFor(g) {
  const cap = capacityFor(g.level),
    rating = reputation(g);
  const ratio =
    g.totalOrders < 5 || rating === null || rating >= 4.5
      ? 1
      : rating >= 4
        ? 0.85
        : rating >= 3.5
          ? 0.7
          : 0.6;
  return { capacity: cap, ratio, count: Math.max(3, Math.ceil(cap * ratio)) };
}
export function freshGrowth() {
  return {
    level: 1,
    xp: 0,
    totalOrders: 0,
    lifetimeIncome: 0,
    bestDayIncome: 0,
    ratings: [],
    fiveStars: 0,
    pendingLevel: null,
  };
}
export function award(g, result) {
  const oldLevel = g.level;
  const earned = 12 + result.stars * 4 + Math.floor(result.points / 20);
  g.totalOrders++;
  g.lifetimeIncome += result.income;
  g.fiveStars += result.stars === 5 ? 1 : 0;
  g.ratings.push(result.stars);
  g.ratings = g.ratings.slice(-10);
  g.xp += earned;
  while (g.xp >= xpRequired(g.level)) {
    g.xp -= xpRequired(g.level);
    g.level++;
  }
  if (g.level > oldLevel) {
    g.pendingLevel = {
      from: oldLevel,
      to: g.level,
      before: capacityFor(oldLevel),
      after: capacityFor(g.level),
      facilities: facilitiesFor(g.level)
        .filter((f) => f.level > oldLevel)
        .map((f) => f.name),
    };
  }
  return earned;
}
export function validGrowth(g) {
  return (
    g &&
    Number.isSafeInteger(g.level) &&
    g.level >= 1 &&
    g.level <= 10000 &&
    Number.isSafeInteger(g.xp) &&
    g.xp >= 0 &&
    g.xp < xpRequired(g.level) &&
    ["totalOrders", "lifetimeIncome", "bestDayIncome", "fiveStars"].every(
      (k) => Number.isSafeInteger(g[k]) && g[k] >= 0,
    ) &&
    Array.isArray(g.ratings) &&
    g.ratings.length <= 10 &&
    g.ratings.length <= g.totalOrders &&
    g.fiveStars <= g.totalOrders &&
    g.ratings.every((x) => Number.isInteger(x) && x >= 1 && x <= 5) &&
    (g.pendingLevel === null ||
      (g.pendingLevel &&
        Number.isSafeInteger(g.pendingLevel.from) &&
        g.pendingLevel.from >= 1 &&
        Number.isSafeInteger(g.pendingLevel.to) &&
        g.pendingLevel.to === g.level &&
        g.pendingLevel.to > g.pendingLevel.from &&
        g.pendingLevel.before === capacityFor(g.pendingLevel.from) &&
        g.pendingLevel.after === capacityFor(g.level) &&
        Array.isArray(g.pendingLevel.facilities) &&
        g.pendingLevel.facilities.every((x) => typeof x === "string")))
  );
}
