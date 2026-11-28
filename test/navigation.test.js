import test from "node:test";
import assert from "node:assert/strict";
import {
  freshState,
  setBouquet,
  validateState,
  useDecor,
  migrateState,
} from "../src/game.js";
import { activeSection, selectSection } from "../src/navigation.js";
import { headerLayout } from "../src/window-layout.js";
test("schema-3 navigation migration preserves the full V1.2 game and decorations", () => {
  const base = freshState();
  base.phase = "arrange";
  const old = setBouquet(base, ["F03", "F04", "F02"]);
  old.schema = 3;
  old.phase = "arrange";
  old.ui = { view: "lobby", returnView: null };
  old.layout[0].x = 110;
  old.store.owned.push("D04");
  old.store.placements.push({ id: "D04", x: 214, y: 144 });
  const upgraded = migrateState(old);
  assert.equal(upgraded.schema, 4);
  assert.equal(upgraded.ui.view, "store");
  assert(validateState(upgraded));
  const { schema: previousSchema, ui: previousUI, ...previousGame } = old;
  const { schema: newSchema, ui: newUI, ...newGame } = upgraded;
  assert.deepEqual(newGame, previousGame);
});
test("four navigation sections preserve a paused order and all economic state", () => {
  let s = freshState();
  s.phase = "arrange";
  s = setBouquet(s, ["F03", "F04", "F02"]);
  s.layout[0].x = 96;
  const phase = s.phase,
    flowers = s.bouquet,
    layout = s.layout,
    growth = s.growth;
  for (const section of ["home", "market", "mine", "orders"]) {
    s = selectSection(s, section);
    assert.equal(activeSection(s), section);
    assert.equal(s.phase, phase);
    assert.deepEqual(s.bouquet, flowers);
    assert.deepEqual(s.layout, layout);
    assert.deepEqual(s.growth, growth);
    assert(validateState(s));
  }
});
test("warehouse use equips a purchased prop immediately without another charge", () => {
  const s = freshState();
  s.store.owned.push("D04");
  s.ui.view = "mine";
  const n = useDecor(s, "D04");
  assert.equal(n.ui.view, "store");
  assert(n.store.placements.some((p) => p.id === "D04"));
  assert.equal(n.coins, s.coins);
  n.store.placements.find((p) => p.id === "D04").x = 156;
  const again = useDecor(n, "D04");
  assert.equal(again.store.placements.find((p) => p.id === "D04").x, 156);
  assert.equal(useDecor(s, "D12"), s);
});
test("header aligns with capsule center and reserves its horizontal space", () => {
  const info = {
    windowWidth: 390,
    windowHeight: 844,
    safeArea: { top: 24, bottom: 810 },
    menuButtons: {
      capsule: {
        left: 282,
        top: 25,
        right: 378,
        bottom: 61,
        width: 96,
        height: 36,
      },
    },
  };
  const h = headerLayout(info);
  assert.equal(h.top + h.height / 2, 43);
  assert.equal(h.top, 25);
  assert.equal(h.right, 116);
  assert.equal(h.bottom, 34);
  assert.equal(h.left, 16);
});
test("header respects old left/right native buttons and never adds capsule height twice", () => {
  const h = headerLayout({
    windowWidth: 390,
    windowHeight: 844,
    safeArea: { top: 24, bottom: 844 },
    menuButtons: {
      back: { left: 8, top: 27, right: 44, bottom: 63, width: 36, height: 36 },
      share: {
        left: 346,
        top: 27,
        right: 382,
        bottom: 63,
        width: 36,
        height: 36,
      },
    },
  });
  assert.equal(h.left, 52);
  assert.equal(h.right, 52);
  assert.equal(h.top, 27);
  assert.equal(h.top + h.height, 63);
});
