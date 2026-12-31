import { cloudState, assetId } from "../../src/model.ts";
import { references } from "../../src/sync.ts";

const groups = ["projects", "templates", "gallery"];
const json = (body, status = 200, headers = {}) => Response.json(body, { status, headers });
const error = (msg, code = 400) => json({ error: msg }, code);
const random = () => crypto.randomUUID() + crypto.randomUUID();
const cookie = (name, value, seconds) =>
  `__Host-${name}=${value}; Max-Age=${seconds}; Secure; HttpOnly; SameSite=Lax; Path=/`;
async function hash(input) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    typeof input === "string" ? new TextEncoder().encode(input) : input,
  );
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function readState(db) {
  const [head, rows] = await db.batch([
    db.prepare("SELECT version,active FROM head"),
    db.prepare("SELECT kind,data FROM entries ORDER BY position"),
  ]);
  const state = { ...head.results[0], projects: [], templates: [], gallery: [] };
  for (const row of rows.results) state[row.kind].push(JSON.parse(row.data));
  return state;
}
async function cleanup({ DB, MEDIA }) {
  // Every upload has its own object key. Reuploading a hash cannot race deletion of an old key.
  await DB.prepare("DELETE FROM media WHERE staged < unixepoch()-86400").run();
  const rows = await DB.prepare("SELECT object_key FROM retired LIMIT 500").all();
  const keys = rows.results.map((r) => r.object_key);
  if (!keys.length) return;
  await MEDIA.delete(keys);
  await DB.prepare("DELETE FROM retired WHERE object_key IN (SELECT value FROM json_each(?))")
    .bind(JSON.stringify(keys))
    .run();
}
async function writeState(ctx, body) {
  const db = ctx.env.DB;
  const result = cloudState.safeParse(body);
  if (!result.success) return error("项目数据格式不正确");
  const state = result.data;
  if (state.active !== null && !state.projects.some((p) => p.id === state.active))
    return error("找不到所选项目");
  const refs = references([...state.projects, ...state.templates].map((p) => p.doc));
  const assets = new Set(state.gallery.map((p) => p.id));
  if ([...refs].some((id) => !assets.has(id))) return error("缺少项目照片");
  const media = new Set(state.projects.flatMap((p) => (p.preview ? [p.preview] : [])));
  for (const a of state.gallery) {
    if (a.removed && !refs.has(a.id)) return error("存在未引用的照片");
    media.add(a.id);
    media.add(a.thumb);
  }
  const ids = JSON.stringify([...media]);
  const batch = [];
  // Claim the revision and verify all media in a single statement. The NOT NULL
  // constraint on head.version aborts the entire D1 batch on a stale write.
  batch.push(
    db
      .prepare(
        `UPDATE head SET active=?, version=CASE WHEN version=? AND
      (SELECT count(*) FROM media WHERE id IN (SELECT value FROM json_each(?)))=?
      THEN version+1 ELSE NULL END`,
      )
      .bind(state.active, state.version, ids, media.size),
  );
  for (const kind of groups) {
    const records = state[kind].map((item, position) => ({ id: item.id ?? item.name, position, item }));
    if (new Set(records.map((r) => r.id)).size !== records.length) return error("存在重复记录");
    batch.push(
      db
        .prepare("DELETE FROM entries WHERE kind=? AND id NOT IN (SELECT value FROM json_each(?))")
        .bind(kind, JSON.stringify(records.map((r) => r.id))),
    );
    let chunk = [],
      size = 0;
    const add = () =>
      batch.push(
        db
          .prepare(
            `INSERT INTO entries(kind,id,data,position)
      SELECT ?,value->>'id',value->'item',value->>'position' FROM json_each(?) WHERE true
      ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,position=excluded.position
      WHERE entries.data!=excluded.data OR entries.position!=excluded.position`,
          )
          .bind(kind, JSON.stringify(chunk)),
      );
    for (const row of records) {
      const n = new TextEncoder().encode(JSON.stringify(row)).length;
      if (n > 1800000) return error("单个项目过大", 413);
      if (size + n > 1800000) {
        add();
        chunk = [];
        size = 0;
      }
      chunk.push(row);
      size += n + 1;
    }
    if (chunk.length) add();
  }
  batch.push(
    db
      .prepare(
        "UPDATE media SET staged=NULL WHERE staged IS NOT NULL AND id IN (SELECT value FROM json_each(?))",
      )
      .bind(ids),
  );
  batch.push(
    db
      .prepare("DELETE FROM media WHERE staged IS NULL AND id NOT IN (SELECT value FROM json_each(?))")
      .bind(ids),
  );
  try {
    await db.batch(batch);
  } catch (e) {
    if (/head.version/.test(e.message)) return error("工作区已更新或图片需要重新上传", 409);
    throw e;
  }
  ctx.waitUntil(cleanup(ctx.env));
  return json({ version: state.version + 1 });
}
async function handle(ctx) {
  const {
    request: req,
    env: { DB: db, MEDIA: bucket },
  } = ctx;
  const url = new URL(req.url),
    path = url.pathname.slice(5),
    get = req.method === "GET",
    post = req.method === "POST";
  if (!db || !bucket) return error("未启用云端", 503);
  const cookies = Object.fromEntries((req.headers.get("Cookie") || "").split(/; */).map((c) => c.split("=")));
  const bearer = req.headers.get("Authorization")?.match(/^Bearer ([a-f0-9-]{72})$/)?.[1];
  if (!get && !bearer && (req.headers.get("Origin") !== url.origin || req.headers.get("X-Img-Maker") !== "1"))
    return error("拒绝跨站请求", 403);
  if (path === "login" && post) {
    const login = await db.prepare("SELECT value FROM config WHERE name='login'").first("value");
    if (!login) return error("私人云端尚未开放登录，仍可使用本地工作区。", 503);
    const state = crypto.randomUUID();
    return json({ url: login + "/?state=" + state }, 200, { "Set-Cookie": cookie("state", state, 300) });
  }
  if (path === "exchange" && post) {
    const state = cookies["__Host-state"];
    if (!state) return error("登录已过期，请重试", 401);
    const { code } = await req.json();
    const ticket = await db
      .prepare(
        "DELETE FROM identity WHERE kind='ticket' AND digest=? AND state=? AND expires>unixepoch() RETURNING digest",
      )
      .bind(await hash(code), state)
      .first();
    if (!ticket) return error("登录已过期，请重试", 401);
    const token = random();
    await db.batch([
      db.prepare("DELETE FROM identity WHERE expires<=unixepoch()"),
      db.prepare("INSERT INTO identity VALUES (?,'session',unixepoch()+604800,NULL)").bind(await hash(token)),
    ]);
    return json({ ok: true }, 200, { "Set-Cookie": cookie("session", token, 604800) });
  }
  const token = bearer || cookies["__Host-session"];
  const digest = token && (await hash(token));
  const auth =
    digest &&
    (await db
      .prepare("SELECT kind FROM identity WHERE digest=? AND kind=? AND expires>unixepoch()")
      .bind(digest, bearer ? "agent" : "session")
      .first());
  if (!auth) return error("请重新登录", 401);
  if (path === "logout" && post && !bearer) {
    await db.prepare("DELETE FROM identity WHERE digest=?").bind(digest).run();
    const login = await db.prepare("SELECT value FROM config WHERE name='login'").first("value");
    return json({ logout: login ? login + "/cdn-cgi/access/logout" : null }, 200, {
      "Set-Cookie": cookie("session", "", 0),
    });
  }
  if (path === "token" && post && !bearer) {
    const value = (await req.json()).revoke ? null : random();
    const ops = [db.prepare("DELETE FROM identity WHERE kind='agent'")];
    if (value)
      ops.push(
        db
          .prepare("INSERT INTO identity VALUES (?,'agent',unixepoch()+7776000,NULL)")
          .bind(await hash(value)),
      );
    await db.batch(ops);
    return json({ token: value });
  }
  if (path === "state" && get) return json(await readState(db));
  if (path === "state" && post) return writeState(ctx, await req.json());
  if (path.startsWith("file/") && assetId.safeParse(path.slice(5)).success) {
    const id = path.slice(5);
    const existing = await db.prepare("SELECT object_key FROM media WHERE id=?").bind(id).first();
    if (get) {
      const file = existing && (await bucket.get(existing.object_key));
      if (!file) return error("找不到照片", 404);
      return new Response(file.body, { headers: { "Content-Type": "image/webp" } });
    }
    if (req.method === "PUT") {
      if (existing) return json({ id });
      if (
        req.headers.get("Content-Type") !== "image/webp" ||
        !(Number(req.headers.get("Content-Length")) <= 64 * 1024 * 1024)
      )
        return error("仅接受压缩的 WebP");
      const data = await req.arrayBuffer();
      const tag = new TextDecoder().decode(data.slice(0, 12));
      if (!tag.startsWith("RIFF") || !tag.endsWith("WEBP") || (await hash(data)) !== id)
        return error("图片校验失败");
      const key = "private/" + crypto.randomUUID();
      await bucket.put(key, data);
      const inserted = await db
        .prepare("INSERT OR IGNORE INTO media VALUES (?,?,unixepoch())")
        .bind(id, key)
        .run();
      if (!inserted.meta.changes) await bucket.delete(key);
      return json({ id });
    }
  }
  return error("未找到接口", 404);
}
export async function onRequest(ctx) {
  let res;
  try {
    res = await handle(ctx);
  } catch (e) {
    console.error(e.name, e.message?.split(":")[0]);
    res = error("云端操作失败，请稍后重试", 500);
  }
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return res;
}
