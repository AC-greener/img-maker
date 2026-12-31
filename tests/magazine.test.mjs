import { test } from "node:test";
import assert from "node:assert/strict";
import { cells, design, dimensions, presets, counts } from "../src/model.ts";
import { applyMagazine, magazines, ornaments } from "../src/magazine.ts";
import { verticalColumns, verticalLayout } from "../src/vertical.ts";
const doc = {
  schemaVersion: 1,
  ratio: 0,
  custom: null,
  layout: 0,
  margin: 0,
  radius: 0,
  gap: 0,
  background: "#ffffff",
  shade: false,
  photo: Array.from({ length: 9 }, () => ({ id: null, x: 0.5, y: 0.5, scale: 1 })),
  texts: [],
};
test("30 distinct printable designs; applying a second preset never deletes unrelated layers", () => {
  assert.equal(new Set(magazines.map((m) => m.name)).size, 30);
  assert.equal(magazines.filter((m) => m.paper).length, 10);
  const original = { ...doc, texts: ornaments.map((t, i) => ({ ...t, id: i + 1 })) };
  for (const [i, issue] of magazines.entries()) {
    const output = design.parse(applyMagazine(original, i, 50));
    assert.deepEqual(output.photo, doc.photo);
    assert.equal(output.texts.filter((l) => l.group === 50).length, issue.layers.length);
    const next = design.parse(applyMagazine(output, 0, 100, 50));
    assert.deepEqual(
      next.texts.filter((t) => !t.group),
      original.texts,
    );
    assert.ok(!next.texts.some((t) => t.group === 50));
  }
});
test("magazine paper is outside the photo grid, even with custom margins and tiny cells", () => {
  for (const ratio of presets.keys())
    for (const layout of counts.keys())
      for (const m of magazines.filter((m) => m.paper)) {
        const d = { ...doc, ratio, layout, paper: m.paper };
        const [, , w, h] = dimensions(d),
          [top, side, bottom] = m.paper;
        const area = cells(d).reduce((n, c) => n + c.w * c.h, 0);
        assert.equal(
          area,
          (w - 2 * Math.round((w * side) / 100)) *
            (h - Math.round((h * top) / 100) - Math.round((h * bottom) / 100)),
        );
        for (const c of cells({ ...d, custom: [256, 256], margin: 100, gap: 100 }))
          assert.ok(c.w >= 1 && c.h >= 1 && c.x + c.w <= 256 && c.y + c.h <= 256);
      }
});
test("vertical columns preserve paragraphs, graphemes, short numbers, reading order and punctuation", () => {
  assert.deepEqual(verticalColumns("山の光。\n12月👩‍🎨", 3), [
    ["山", "の"],
    ["光", "。"],
    ["12", "月", "👩‍🎨"],
  ]);
  const { glyphs, width, height } = verticalLayout("海へ\nAI", 3, 40, 2, 15, false, 0);
  assert.equal(width, 95);
  assert.equal(height, 82);
  assert.ok(glyphs[0].x > glyphs[2].x);
  assert.ok(glyphs[2].rotate);
  assert.ok(verticalLayout("海へ", 1, 40, 2, 15, true, 0).glyphs[1].x > 20);
});
