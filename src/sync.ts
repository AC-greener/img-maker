import type { cloudState, design } from "./model.ts";
type State = typeof cloudState._output;
type RecordItem = { id?: string; name: string };
export function references(docs: (typeof design._output)[]) {
  return new Set(docs.flatMap((d) => d.photo.flatMap((f) => (f.id ? [f.id] : []))));
}
function mergeRows<T extends RecordItem>(base: T[], local: T[], remote: T[]) {
  const key = (v: T) => v.id ?? v.name;
  const before = new Map(base.map((v) => [key(v), v]));
  const remaining = new Map(remote.map((v) => [key(v), v]));
  const own = new Set(local.map(key));
  for (const id of before.keys()) if (!own.has(id)) remaining.delete(id);
  const changed: T[] = [];
  for (const v of local) {
    const id = key(v);
    if (JSON.stringify(v) !== JSON.stringify(before.get(id))) {
      remaining.delete(id);
      changed.push(v);
    }
  }
  return [...changed, ...remaining.values()];
}
// Rebase only locally changed records. A stale tab must not roll back other projects.
export function reconcile(base: State, local: State, remote: State): State {
  const projects = mergeRows(base.projects, local.projects, remote.projects).sort(
    (a, b) => b.updated - a.updated,
  );
  const templates = mergeRows(base.templates, local.templates, remote.templates);
  const refs = references([...projects, ...templates].map((p) => p.doc));
  const gallery =
    base.version === remote.version
      ? [...local.gallery]
      : mergeRows(base.gallery, local.gallery, remote.gallery);
  const lookup = new Map([...local.gallery, ...remote.gallery].map((a) => [a.id, a]));
  const present = new Set(gallery.map((a) => a.id));
  for (const id of refs) {
    if (!present.has(id) && lookup.has(id)) gallery.push({ ...lookup.get(id)!, removed: true });
  }
  const active = local.active ?? remote.active;
  return {
    version: remote.version,
    projects,
    templates,
    active: projects.some((p) => p.id === active) ? active : (projects[0]?.id ?? null),
    gallery: gallery.filter((a) => !a.removed || refs.has(a.id)),
  };
}
