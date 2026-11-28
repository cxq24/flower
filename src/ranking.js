import { clientVersion } from "./storage.js";
let cache = null;
function unavailable(message) {
  const e = new Error(message);
  e.unavailable = true;
  return e;
}
export async function loadRanking(
  income,
  scope = window,
  submitFirst = true,
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
) {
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
    if (submitFirst)
      await mini.submitScore({
        board: 1,
        score: Math.min(1000000, income / 10000),
      });
    let r;
    for (let attempt = 0; ; attempt++) {
      try {
        r = await mini.getRankList({ board: 1, period: "all" });
        break;
      } catch (error) {
        // A preparing cache is not an empty leaderboard. Retry finitely.
        if (error.errCode !== 2002 || attempt >= 3) throw error;
        await wait(500 * 2 ** attempt);
      }
    }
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

export async function submitRevenue(income, scope = window) {
  const v = await clientVersion(scope),
    mini = scope.xhs && scope.xhs.miniTool;
  if (v === null || v < 9510 || !mini || typeof mini.submitScore !== "function")
    throw unavailable("排行榜暂未开放。");
  if (!Number.isSafeInteger(income) || income < 0)
    throw new Error("营业成绩暂时无法提交。");
  try {
    const r = await mini.submitScore({
      board: 1,
      score: Math.min(1000000, income / 10000),
    });
    if (!r || !Number.isFinite(r.score)) throw new Error("成绩提交尚未确认。");
    return r.score;
  } catch (e) {
    if ([1005, 10003].includes(e.errCode))
      throw unavailable("排行榜暂未开放。");
    throw e;
  }
}
export async function personalRank(scope = window) {
  const v = await clientVersion(scope),
    mini = scope.xhs && scope.xhs.miniTool;
  if (v === null || v < 9510 || !mini || typeof mini.getMyRank !== "function")
    return null;
  const r = await mini.getMyRank({ board: 1, period: "all" });
  if (
    !r ||
    !["EXACT", "OVER_LIMIT", "NO_SCORE", "NOT_PARTICIPATING"].includes(r.status)
  )
    return null;
  if (
    r.status === "EXACT" &&
    (!Number.isInteger(r.rank) || r.rank < 1 || r.rank > 500)
  )
    return null;
  return { status: r.status, rank: r.rank, score: r.score };
}
// Local saves are authoritative; reporting cannot block a sale or a navigation.
export class RevenueSync {
  constructor({
    submit,
    onStatus = () => {},
    interval = 30000,
    now = () => Date.now(),
    schedule = setTimeout,
    cancel = clearTimeout,
  }) {
    Object.assign(this, { submit, onStatus, interval, now, schedule, cancel });
    this.latest = -1;
    this.confirmed = -1;
    this.sentAt = -Infinity;
    this.inflight = false;
    this.timer = null;
    this.stopped = false;
  }
  queue(income) {
    if (!Number.isSafeInteger(income) || income < 0 || this.stopped) return;
    this.latest = Math.max(this.latest, income);
    if (this.latest <= this.confirmed || this.inflight || this.timer !== null)
      return;
    const wait = Math.max(0, this.sentAt + this.interval - this.now());
    if (wait) {
      this.timer = this.schedule(() => {
        this.timer = null;
        this.flush();
      }, wait);
    } else this.flush();
  }
  async flush() {
    if (this.stopped || this.inflight || this.latest <= this.confirmed) return;
    const target = this.latest;
    this.inflight = true;
    this.sentAt = this.now();
    let success = false;
    try {
      await this.submit(target);
      this.confirmed = target;
      success = true;
      this.onStatus({ available: true, confirmed: target });
    } catch (error) {
      if (error.unavailable) {
        this.stopped = true;
        this.onStatus({ available: false });
      } else this.onStatus({ retry: true });
    } finally {
      this.inflight = false;
      if (success && this.latest > target) this.queue(this.latest);
    }
  }
  dispose() {
    if (this.timer !== null) this.cancel(this.timer);
    this.timer = null;
    this.stopped = true;
  }
}
