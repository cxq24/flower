import { clientVersion } from "./storage.js";
let cache = null;
function unavailable(message) {
  const e = new Error(message);
  e.unavailable = true;
  return e;
}
export async function loadRanking(income, scope = window) {
  const version = await clientVersion(scope),
    mini = scope.xhs && scope.xhs.miniTool;
  if (
    version === null ||
    version < 9510 ||
    !mini ||
    typeof mini.submitScore !== "function" ||
    typeof mini.getRankList !== "function"
  )
    throw unavailable("当前客户端暂未提供公开排行榜。个人经营记录仍会保存。");
  if (
    cache &&
    cache.mini === mini &&
    cache.income === income &&
    Date.now() - cache.time < 30000
  )
    return cache.data;
  try {
    await mini.submitScore({
      board: 1,
      score: Math.min(1000000, income / 10000),
    });
    const r = await mini.getRankList({ board: 1, period: "all" });
    if (!r || !Array.isArray(r.data))
      throw new Error("榜单暂未准备好，请稍后再试。");
    const data = r.data
      .filter((x) => Number.isFinite(x.rank) && Number.isFinite(x.score))
      .map((x) => ({
        rank: x.rank,
        score: x.score,
        nickname: typeof x.nickname === "string" ? x.nickname : "花店主理人",
      }));
    cache = { mini, income, data, time: Date.now() };
    return data;
  } catch (e) {
    if ([1005, 10003].includes(e.errCode))
      throw unavailable("当前作品尚未开通排行榜授权，先看看自己的成长记录。");
    throw new Error(e.message || "榜单暂时不可用，请稍后再试。");
  }
}
