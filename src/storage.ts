import { openDB, type DBSchema } from "idb";
import { workspace, type Workspace, assetId } from "./model";
import { image } from "./render";

interface Cached {
  file: Blob;
  thumb: Blob;
}
interface EditorDB extends DBSchema {
  data: { key: "workspace"; value: Workspace };
  originals: { key: string; value: Cached };
  settings: { key: "directory"; value: FileSystemDirectoryHandle };
}
let database: ReturnType<typeof openDB<EditorDB>>;
function db() {
  return (database ??= openDB<EditorDB>("img-maker", 1, {
    upgrade(db) {
      db.createObjectStore("data");
      db.createObjectStore("originals");
      db.createObjectStore("settings");
    },
  }));
}
export async function fingerprint(file: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (v) => v.toString(16).padStart(2, "0")).join("");
}
export async function cacheAsset(file: Blob) {
  const url = URL.createObjectURL(file);
  try {
    const img = await image(url);
    const thumb = document.createElement("canvas");
    const k = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    thumb.width = Math.max(1, Math.round(img.naturalWidth * k));
    thumb.height = Math.max(1, Math.round(img.naturalHeight * k));
    thumb.getContext("2d")!.drawImage(img, 0, 0, thumb.width, thumb.height);
    const blob = await new Promise<Blob | null>((r) => thumb.toBlob(r, "image/webp", 0.82));
    if (!blob) throw new Error("无法生成缩略图");
    return { file, thumb: blob };
  } finally {
    URL.revokeObjectURL(url);
  }
}
export async function getCached(id: string) {
  return (await db()).get("originals", id);
}
export async function getWorkspace() {
  const raw = await (await db()).get("data", "workspace");
  return raw ? workspace.parse(raw) : undefined;
}
// Commit the document and its newly imported blobs together. Failed writes leave the previous revision intact.
export async function commit(
  snapshot: Workspace,
  added: Map<string, Cached>,
  removed: string[],
  expected?: string,
) {
  const next = workspace.parse(snapshot);
  const tx = (await db()).transaction(["data", "originals"], "readwrite");
  if ((await tx.objectStore("data").get("workspace"))?.revision !== expected)
    throw new Error("另一标签页已修改，请先刷新");
  for (const [id, asset] of added) await tx.objectStore("originals").put(asset, id);
  for (const id of removed) await tx.objectStore("originals").delete(id);
  await tx.objectStore("data").put(next, "workspace");
  await tx.done;
}
export async function remember(dir?: FileSystemDirectoryHandle) {
  const store = await db();
  if (dir) await store.put("settings", dir, "directory");
  else await store.delete("settings", "directory");
}
export async function remembered() {
  return (await db()).get("settings", "directory");
}
export async function readFolder(dir: FileSystemDirectoryHandle) {
  try {
    const file = await (await dir.getFileHandle("workspace.json")).getFile();
    return workspace.parse(JSON.parse(await file.text()));
  } catch (e) {
    if (e instanceof DOMException && e.name === "NotFoundError") return;
    throw e;
  }
}
export async function readOriginal(dir: FileSystemDirectoryHandle, id: string) {
  assetId.parse(id);
  const gallery = await dir.getDirectoryHandle("gallery");
  const file = await (await gallery.getFileHandle(id)).getFile();
  if ((await fingerprint(file)) !== id) throw new Error("文件夹中有原图已被改动");
  return file;
}
async function write(dir: FileSystemDirectoryHandle, name: string, data: Blob | string) {
  const stream = await (await dir.getFileHandle(name, { create: true })).createWritable();
  await stream.write(data);
  await stream.close();
}
export async function mirror(dir: FileSystemDirectoryHandle, data: Workspace, prior?: string) {
  const verify = async () => {
    if ((await readFolder(dir))?.revision !== prior) throw new Error("文件夹版本冲突，已暂停同步");
  };
  await verify();
  const gallery = await dir.getDirectoryHandle("gallery", { create: true });
  for (const { id } of data.gallery) {
    try {
      await gallery.getFileHandle(id);
      continue;
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "NotFoundError")) throw e;
    }
    const asset = await getCached(id);
    if (!asset) throw new Error("缺少原图");
    await write(gallery, id, asset.file);
  }
  await verify();
  await write(dir, "workspace.json", JSON.stringify(data, null, 2));
}
export async function exportToFolder(dir: FileSystemDirectoryHandle, name: string, blob: Blob) {
  const exports = await dir.getDirectoryHandle("exports", { create: true });
  const fileName = name.replace(/(\.[a-z]+)$/i, `-${crypto.randomUUID().slice(0, 8)}$1`);
  await write(exports, fileName, blob);
  return fileName;
}
