import test from "node:test";
import assert from "node:assert/strict";
import { loadRanking } from "../src/ranking.js";
const scoped = (mini) => ({
  xhs: {
    launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
    miniTool: mini,
  },
});
test("public ranking uses lifetime income in ten-thousand coin units and caches repeated views", async () => {
  let writes = 0,
    reads = 0;
  const s = scoped({
    submitScore: async (o) => {
      writes++;
      assert.equal(o.score, 1.25);
      assert.equal(o.board, 1);
    },
    getRankList: async (o) => {
      reads++;
      assert.equal(o.period, "all");
      return { data: [{ rank: 1, score: 1.25, nickname: "主理人" }] };
    },
  });
  assert.equal((await loadRanking(12500, s))[0].nickname, "主理人");
  await loadRanking(12500, s);
  assert.equal(writes, 1);
  assert.equal(reads, 1);
});
test("unavailable or unauthorized leaderboard has an explicit unavailable flag", async () => {
  await assert.rejects(loadRanking(0, {}), (e) => e.unavailable === true);
  await assert.rejects(
    loadRanking(
      0,
      scoped({
        submitScore: async () => {
          throw { errCode: 1005 };
        },
        getRankList: async () => ({ data: [] }),
      }),
    ),
    (e) => e.unavailable === true,
  );
});
test("rank response drops malformed numeric values and provides absent-name fallback", async () => {
  const s = scoped({
    submitScore: async () => {},
    getRankList: async () => ({
      data: [
        { rank: 1, score: 2, nickname: null },
        { rank: 2, score: null },
      ],
    }),
  });
  const rows = await loadRanking(1, s);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].nickname, "花店主理人");
});

test("preparing rankings retry with bounded backoff and never become fake empty lists", async () => {
  let reads = 0;
  const delays = [];
  const s = scoped({
    submitScore: async () => {},
    getRankList: async () => {
      reads++;
      throw { errCode: 2002 };
    },
  });
  await assert.rejects(loadRanking(0, s, false, async (ms) => delays.push(ms)));
  assert.equal(reads, 4);
  assert.deepEqual(delays, [500, 1000, 2000]);
});
