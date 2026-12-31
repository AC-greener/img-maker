import { test } from "node:test";
import assert from "node:assert/strict";
import { reconcile } from "../src/sync.ts";

const doc = { photo: [{ id: "photo" }] };
const project = { id: "p", doc, name: "original", updated: 1 };
const asset = { id: "photo", name: "photo", thumb: "thumb" };
const base = { version: 1, projects: [project], active: "p", templates: [], gallery: [asset] };

test("last save wins for an edited record, without losing other changes", () => {
  const remote = {
    ...base,
    version: 2,
    projects: [
      { ...project, name: "remote" },
      { ...project, id: "other" },
    ],
    gallery: [{ ...asset, favorite: true }],
  };
  const local = { ...base, projects: [{ ...project, name: "local", updated: 2 }] };
  const result = reconcile(base, local, remote);
  assert.equal(result.version, 2);
  assert.deepEqual(result.projects, [local.projects[0], remote.projects[1]]);
  assert.deepEqual(result.gallery, remote.gallery);
  assert.deepEqual(reconcile(base, base, remote).projects, remote.projects);
});
test("a removed photo is kept only while referenced by a template or a project", () => {
  const hidden = { ...asset, removed: true };
  const local = { ...base, projects: [], gallery: [], active: null };
  const remote = { ...base, version: 2, templates: [{ name: "t", doc }] };
  const kept = reconcile(base, local, remote);
  assert.deepEqual(kept.gallery, [hidden]);
  assert.equal(kept.active, null);
  assert.deepEqual(reconcile(kept, { ...kept, templates: [] }, kept).gallery, []);
  assert.deepEqual(reconcile(base, { ...base, gallery: [hidden] }, base).gallery, [hidden]);
});
test("first offline edit merges into an existing workspace", () => {
  const empty = { version: 0, projects: [], gallery: [], active: null, templates: [] };
  const edited = { ...empty, projects: [{ ...project, id: "new", doc: { photo: [] } }], active: "new" };
  const result = reconcile(empty, edited, base);
  assert.equal(result.active, "new");
  assert.equal(result.projects.length, 2);
  assert.deepEqual(result.gallery, base.gallery);
});
