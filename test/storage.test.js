import { makeLayout } from "../src/layout.js";
import { freshState as freshV1 } from "../src/legacy.js";
import test from "node:test";
import assert from "node:assert/strict";
import { freshState, delivery } from "../src/game.js";
import {
  SaveStore,
  KEYS,
  pack,
  unpack,
  platformStorage,
} from "../src/storage.js";
const adapter = () => {
  const map = new Map();
  return {
    map,
    async read(key) {
      return map.get(key) ?? null;
    },
    async write(key, data) {
      map.set(key, data);
    },
  };
};
test("new game saves then restores every mid-order field", async () => {
  const a = adapter(),
    s = new SaveStore(a);
  assert.equal((await s.load()).state, null);
  let state = freshState();
  state.phase = "arrange";
  state.bouquet = ["F03", "F02", "F02"];
  state.layout = makeLayout(3);
  state.wrap = "W02";
  await s.save(state);
  const recovered = await new SaveStore(a).load();
  assert.deepEqual(recovered.state, state);
  assert.equal(recovered.recovered, false);
});
test("two slots alternate; corruption recovers the preceding valid snapshot", async () => {
  const a = adapter(),
    s = new SaveStore(a);
  await s.load();
  const one = freshState();
  await s.save(one);
  const two = { ...one, phase: "reception" };
  await s.save(two);
  a.map.set(KEYS[1], "broken");
  const result = await new SaveStore(a).load();
  assert.equal(result.recovered, true);
  assert.deepEqual(result.state, one);
});
test("both corrupt blocks reset and preserves raw data", async () => {
  const a = adapter();
  a.map.set(KEYS[0], "broken");
  a.map.set(KEYS[1], "also broken");
  const s = new SaveStore(a);
  await assert.rejects(s.load(), /不会自动清空/);
  await assert.rejects(s.save(freshState()), /先读取/);
  assert.equal(a.map.get(KEYS[0]), "broken");
});
test("read failure cannot be interpreted as new game or overwrite", async () => {
  const a = adapter();
  a.map.set(KEYS[0], pack(freshState(), 1));
  const original = a.read;
  a.read = async (key) => {
    if (key === KEYS[1]) throw Error("read");
    return original(key);
  };
  const s = new SaveStore(a);
  await assert.rejects(s.load(), /不会被重置/);
  assert.equal(a.map.size, 1);
});
test("write failure before committing leaves prior record intact and retry saves once", async () => {
  const a = adapter(),
    s = new SaveStore(a);
  await s.load();
  const one = freshState();
  await s.save(one);
  const write = a.write;
  a.write = async () => {
    throw Error("quota");
  };
  const two = { ...one, phase: "reception" };
  await assert.rejects(s.save(two), /未能保存/);
  assert.deepEqual((await new SaveStore(a).load()).state, one);
  a.write = write;
  await s.save(two);
  assert.deepEqual((await new SaveStore(a).load()).state, two);
});
test("write reports error after actual commit; read-back confirms it", async () => {
  const a = adapter();
  a.write = async (key, data) => {
    a.map.set(key, data);
    throw Error("timeout");
  };
  const s = new SaveStore(a);
  await s.load();
  assert.equal(await s.save(freshState()), 1);
});
test("uncertain read-back retains a recoverable committed snapshot", async () => {
  const a = adapter(),
    read = a.read;
  let block = false;
  a.read = async (key) => {
    if (block) throw Error("timeout");
    return read(key);
  };
  const s = new SaveStore(a);
  await s.load();
  a.write = async (key, data) => {
    a.map.set(key, data);
    block = true;
  };
  const state = freshState();
  await assert.rejects(s.save(state), /尚未确认/);
  block = false;
  assert.deepEqual((await new SaveStore(a).load()).state, state);
});
test("concurrent requests are serialized and latest state wins without losing backup", async () => {
  const a = adapter(),
    s = new SaveStore(a);
  await s.load();
  const base = freshState();
  await Promise.all([
    s.save(base),
    s.save({ ...base, phase: "reception" }),
    s.save({
      ...base,
      phase: "arrange",
      bouquet: ["F03"],
      layout: makeLayout(1),
    }),
  ]);
  const restored = await new SaveStore(a).load();
  assert.equal(restored.state.phase, "arrange");
  assert.deepEqual(restored.state.bouquet, ["F03"]);
  assert.equal(s.revision, 3);
  assert.equal(a.map.size, 2);
});
test("schema/format incompatibility never overwrites a future save", async () => {
  const a = adapter();
  a.map.set(KEYS[0], JSON.stringify({ format: 2 }));
  const s = new SaveStore(a);
  await assert.rejects(s.load(), /其他版本/);
  await assert.rejects(s.save(freshState()));
});
test("checksum catches edits and full field validation catches altered game data", () => {
  const state = freshState();
  const raw = JSON.parse(pack(state, 1));
  raw.payload = raw.payload.replace('"coins":20', '"coins":999');
  assert.throws(() => unpack(JSON.stringify(raw)), /校验/);
});
test("completed delivery resumes without a second award", async () => {
  const state = {
    ...freshState(),
    phase: "arrange",
    bouquet: ["F04", "F04", "F03", "F03", "F05", "F02"],
    layout: makeLayout(6),
  };
  const completed = delivery(state);
  const a = adapter(),
    s = new SaveStore(a);
  await s.load();
  await s.save(completed);
  const restored = (await new SaveStore(a).load()).state;
  assert.equal(restored.coins, 82);
  assert.equal(delivery(restored), restored);
});
test("SDK/version gating rejects unknown, old and incomplete clients", async () => {
  await assert.rejects(platformStorage({}), /小红书/);
  await assert.rejects(platformStorage({ xhs: { miniTool: {} } }), /版本/);
  await assert.rejects(
    platformStorage({
      xhs: {
        miniTool: {},
        launchOptions: { miniToolEnv: { buildVersion: 9459000 } },
      },
    }),
    /升级/,
  );
  await assert.rejects(
    platformStorage({
      xhs: {
        miniTool: {},
        launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
      },
    }),
    /暂不可用/,
  );
});
test("version can be read asynchronously and empty iOS value is treated as absent", async () => {
  const a = await platformStorage({
    xhs: {
      miniTool: {
        getLaunchOptions: async () => ({
          miniToolEnv: { buildVersion: "9550000" },
        }),
        getStorage: async () => ({ errMsg: "getStorage:ok", data: "" }),
        setStorage: async () => ({ errMsg: "setStorage:ok" }),
      },
    },
  });
  assert.equal(await a.read("missing"), null);
});
test("success without documented acknowledgement is not accepted", async () => {
  const a = await platformStorage({
    xhs: {
      launchOptions: { miniToolEnv: { buildVersion: 9550000 } },
      miniTool: {
        getStorage: async () => ({ data: "" }),
        setStorage: async () => ({}),
      },
    },
  });
  await assert.rejects(a.read("x"));
  await assert.rejects(a.write("x", "{}"));
});
test("newer business schema blocks fallback to an older valid snapshot", async () => {
  const a = adapter();
  a.map.set(KEYS[0], pack(freshState(), 1));
  a.map.set(KEYS[1], pack({ ...freshState(), schema: 5 }, 2));
  const original = Array.from(a.map.entries());
  const s = new SaveStore(a);
  await assert.rejects(s.load(), /其他版本/);
  await assert.rejects(s.save(freshState()));
  assert.deepEqual(Array.from(a.map.entries()), original);
});

test("loading a real V1 snapshot migrates once and keeps an original recovery slot", async () => {
  const a = adapter(),
    old = freshV1();
  old.coins = 178;
  a.map.set(KEYS[0], pack(old, 7));
  const s = new SaveStore(a);
  const loaded = await s.load();
  assert.equal(loaded.migrated, true);
  assert.equal(loaded.state.schema, 4);
  assert.equal(loaded.state.coins, 178);
  await s.save(loaded.state);
  assert.equal(JSON.parse(JSON.parse(a.map.get(KEYS[0])).payload).schema, 1);
  const current = await new SaveStore(a).load();
  assert.equal(current.migrated, false);
  assert.equal(current.state.coins, 178);
});
