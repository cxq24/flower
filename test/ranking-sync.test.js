import test from "node:test";
import assert from "node:assert/strict";
import { RevenueSync, submitRevenue, personalRank } from "../src/ranking.js";
const tick = () => new Promise((r) => setImmediate(r));
test("automatic reporting coalesces intermediate income and never blocks local callers", async () => {
  let time = 0,
    job = null,
    writes = [];
  const s = new RevenueSync({
    submit: async (n) => writes.push(n),
    now: () => time,
    schedule: (fn) => {
      job = fn;
      return 1;
    },
    cancel: () => {},
  });
  s.queue(0);
  await tick();
  assert.deepEqual(writes, [0]);
  s.queue(40);
  s.queue(90);
  s.queue(90);
  assert.deepEqual(writes, [0]);
  time = 30000;
  job();
  await tick();
  assert.deepEqual(writes, [0, 90]);
  s.queue(90);
  await tick();
  assert.deepEqual(writes, [0, 90]);
  s.dispose();
});
test("authorization denial stops reporting rather than polling repeatedly", async () => {
  let calls = 0,
    status;
  const s = new RevenueSync({
    submit: async () => {
      calls++;
      throw { unavailable: true };
    },
    onStatus: (x) => (status = x),
  });
  s.queue(10);
  await tick();
  s.queue(20);
  await tick();
  assert.equal(calls, 1);
  assert.deepEqual(status, { available: false });
});
test("transient failure leaves the latest income eligible for a later retry", async () => {
  let calls = 0,
    time = 0;
  const s = new RevenueSync({
    submit: async () => {
      calls++;
      if (calls === 1) throw Error("network");
    },
    now: () => time,
  });
  s.queue(12);
  await tick();
  assert.equal(s.confirmed, -1);
  time = 31000;
  s.queue(18);
  await tick();
  assert.equal(s.confirmed, 18);
  assert.equal(calls, 2);
  s.dispose();
});
test("submission uses platform identity and documented score acknowledgement", async () => {
  let input;
  const scope = {
    xhs: {
      launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
      miniTool: {
        submitScore: async (o) => {
          input = o;
          return { score: o.score };
        },
      },
    },
  };
  await submitRevenue(23123, scope);
  assert.deepEqual(input, { board: 1, score: 2.3123 });
  assert(!("userId" in input));
  scope.xhs.miniTool.submitScore = async () => {
    throw { errCode: 1005 };
  };
  await assert.rejects(submitRevenue(0, scope), (e) => e.unavailable);
});
test("personal rank preserves explicit out-of-range and no-score states", async () => {
  const scope = {
    xhs: {
      launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
      miniTool: {
        getMyRank: async () => ({
          status: "OVER_LIMIT",
          rank: null,
          score: null,
        }),
      },
    },
  };
  assert.equal((await personalRank(scope)).status, "OVER_LIMIT");
  scope.xhs.miniTool.getMyRank = async () => ({ status: "EXACT", rank: null });
  assert.equal(await personalRank(scope), null);
});
