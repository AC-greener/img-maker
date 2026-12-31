import { createHash, randomUUID } from "node:crypto";
import { basename } from "node:path";
import { readFile } from "node:fs/promises";
import { cloudState } from "../src/model.ts";
import { reconcile } from "../src/sync.ts";

async function request(path, body) {
  const token = process.env.IMG_MAKER_TOKEN;
  if (!token) throw new Error("请在环境变量 IMG_MAKER_TOKEN 中设置私人云端的 Agent 令牌");
  const origin =
    process.env.IMG_MAKER_LOCAL === "1" ? "http://127.0.0.1:5173" : "https://img-maker.pages.dev";
  const binary = Buffer.isBuffer(body);
  const res = await fetch(`${origin}/api/${path}`, {
    method: binary ? "PUT" : body ? "POST" : "GET",
    redirect: "error",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": binary ? "image/webp" : "application/json" },
    body: binary ? body : JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error((await res.json()).error), { status: res.status });
  return res.headers.get("content-type") === "image/webp" ? Buffer.from(await res.arrayBuffer()) : res.json();
}
async function put(bytes) {
  const id = createHash("sha256").update(bytes).digest("hex");
  await request("file/" + id, bytes);
  return id;
}
async function state() {
  return cloudState.parse(await request("state"));
}
export async function openCloud(args) {
  let base = await state();
  const current = base.projects.find((p) => p.id === (args.project || base.active));
  if (args.project && !current) throw new Error("找不到云端项目");
  const data = {
    ...structuredClone(base),
    current: current?.doc ?? {
      schemaVersion: 1,
      ratio: 0,
      custom: null,
      layout: 0,
      gap: 0,
      margin: 0,
      radius: 0,
      background: "#ffffff",
      shade: false,
      photo: [{ id: null, x: 0.5, y: 0.5, scale: 1 }],
      texts: [],
    },
  };
  async function photo(page, path) {
    if (path.startsWith("cloud:")) {
      const id = path.slice(6);
      if (!data.gallery.some((a) => a.id === id)) throw new Error("图库中没有指定照片");
      return request("file/" + id);
    }
    const pair = await page.evaluate(
      async (encoded) => {
        const input = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
        const file = await Maker.cloudPhoto(new Blob([input]));
        const { thumb } = await Maker.cacheAsset(file);
        return Promise.all(
          [file, thumb].map(
            (blob) =>
              new Promise((resolve) => {
                const r = new FileReader();
                r.onload = () => resolve(r.result.split(",")[1]);
                r.readAsDataURL(blob);
              }),
          ),
        );
      },
      (await readFile(path)).toString("base64"),
    );
    const [file, thumb] = pair.map((x) => Buffer.from(x, "base64"));
    if (args.save || args.update || args.upload) {
      const id = await put(file);
      const known = data.gallery.find((v) => v.id === id);
      if (!known) data.gallery.unshift({ id, thumb: await put(thumb), name: basename(path) });
      else delete known.removed;
    }
    return file;
  }
  async function save(doc, preview) {
    if (doc) {
      const project = {
        id: args.update ? args.project : randomUUID(),
        name: args.save || current.name,
        doc,
        updated: Date.now(),
        preview: await put(preview),
      };
      data.projects = [project, ...data.projects.filter((p) => p.id !== project.id)];
      data.active = project.id;
    }
    for (let i = 0; i < 3; i++) {
      const latest = await state();
      const next = reconcile(base, data, latest);
      try {
        next.version = (await request("state", next)).version;
        base = structuredClone(next);
        Object.assign(data, next);
        console.log(doc ? "已同步云端项目 " + data.active : "已同步云端图库");
        return;
      } catch (e) {
        if (e.status !== 409 || i === 2) throw e;
      }
    }
  }
  return { data, photo, save, download: (id) => request("file/" + id) };
}
