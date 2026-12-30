import { test } from "node:test";
import assert from "node:assert/strict";
import { counts, design, cells, dimensions, presets } from "../src/model.ts";
const fixture = {
  schemaVersion: 1,
  ratio: 0,
  custom: null,
  layout: 0,
  photo: [{ id: null, x: 0.5, y: 0.5, scale: 1 }],
  background: "#ffffff",
  gap: 0,
  margin: 0,
  radius: 0,
  shade: false,
  texts: [],
};
test("all layouts exactly tile all preset dimensions with zero gap", () => {
  for (const ratio of presets.keys())
    for (const layout of counts.keys()) {
      const doc = { ...fixture, ratio, layout };
      const [, , w, h] = dimensions(doc);
      const rects = cells(doc);
      assert.equal(rects.length, counts[layout]);
      assert.equal(
        rects.reduce((n, r) => n + r.w * r.h, 0),
        w * h,
      );
      for (const [i, r] of rects.entries()) {
        assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h);
        for (const t of rects.slice(i + 1))
          assert.ok(t.x >= r.x + r.w || t.y >= r.y + r.h || r.x >= t.x + t.w || r.y >= t.y + t.h);
      }
    }
});
test("pixel gap, padding, asymmetric grid", () => {
  assert.deepEqual(cells({ ...fixture, layout: 3, gap: 18, margin: 10 }), [
    { x: 10, y: 10, w: 1060, h: 701 },
    { x: 10, y: 729, w: 521, h: 701 },
    { x: 549, y: 729, w: 521, h: 701 },
  ]);
});
test("reject unsupported or unsafe file references and geometry", () => {
  assert.ok(design.safeParse(fixture).success);
  for (const patch of [
    { schemaVersion: 2 },
    { layout: 1 },
    { ratio: 99 },
    { custom: [0, 0] },
    { gap: -1 },
    { photo: [{ ...fixture.photo[0], id: "../../secrets" }] },
  ])
    assert.equal(design.safeParse({ ...fixture, ...patch }).success, false);
});
