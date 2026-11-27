import test from "node:test";
import assert from "node:assert/strict";
import { FLOWERS } from "../src/data.js";
import { knowledgeFor } from "../src/floriography.js";
test("all sixty flowers have an explicit checked cultural-meaning entry or documented uncertainty", () => {
  assert.equal(FLOWERS.length, 60);
  for (const f of FLOWERS) {
    const k = knowledgeFor(f.id);
    assert(typeof k.note === "string" && k.note.trim().length > 0);
    assert.equal(k.checked, "2026-11-27");
    if (k.meanings.length) assert(k.sources.length > 0);
    for (const src of k.sources) {
      assert(src.url.startsWith("https://"));
      assert(src.name.length > 5);
    }
  }
});
test("verified facts do not simply relabel fictional order tags as flower meanings", () => {
  assert(knowledgeFor("F01").meanings.includes("恒久的爱"));
  assert(knowledgeFor("F03").meanings.some((x) => x.includes("坚韧")));
  assert(!knowledgeFor("F03").meanings.includes("给自己"));
  assert.equal(knowledgeFor("F02").meanings.length, 0);
  assert(FLOWERS.find((f) => f.id === "F02").meanings.includes("衬叶"));
});
test("common-name ambiguities and color-specific claims are disclosed", () => {
  assert.equal(FLOWERS.find((f) => f.id === "F10").name, "洋桔梗");
  assert(knowledgeFor("F21").note.includes("Stock"));
  assert(knowledgeFor("F11").note.includes("补血草"));
  assert(knowledgeFor("F45").note.includes("蓝色"));
});
