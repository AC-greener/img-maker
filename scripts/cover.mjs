import { openCloud } from "./cloud.mjs";
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { basename, resolve, join } from "node:path";
import { magazines, ornaments, palettes, poems, applyMagazine } from "../src/magazine.ts";
import { chromium } from "playwright";
import { design, workspace, counts, presets, dimensions, gridNames, typefaces } from "../src/model.ts";

const {
  positionals: [command],
  values: args,
} = parseArgs({
  allowPositionals: true,
  options: {
    dir: { type: "string" },
    cloud: { type: "boolean" },
    project: { type: "string" },
    save: { type: "string" },
    update: { type: "boolean" },
    ratio: { type: "string" },
    magazine: { type: "string" },
    palette: { type: "string" },
    ornament: { type: "string", multiple: true },
    template: { type: "string" },
    text: { type: "string", multiple: true },
    photo: { type: "string", multiple: true },
    layout: { type: "string" },
    output: { type: "string" },
    scale: { type: "string" },
    format: { type: "string" },
    batch: { type: "string" },
  },
});
if (!["list", "render", "upload"].includes(command)) {
  console.log(`pnpm cover list [--dir <工作文件夹>]
pnpm cover render --dir <工作文件夹> [--template <名称>] [--magazine <版式>] [--palette <配色>] [--ornament <编号>] [--text <标题>] [--photo <路径>] [--layout <编号>] [--output <不带后缀的名称>] [--scale 1|2|3] [--format png|jpg|webp]
云端：list --cloud；upload --cloud --photo <路径>；render --cloud --dir <导出目录> [--project <ID>] [--save <新项目名称> | --update] [--photo cloud:<ID>] [--ratio 3:4]
可重复 --photo 和 --text，按图片格及可见文字框的顺序替换。--batch jobs.json 接受相同字段的数组。`);
  process.exit(0);
}
const root = resolve(args.dir || ".");
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const json = async (file) => JSON.parse(await readFile(file, "utf8"));
args.upload = command === "upload";
if (!args.cloud && (args.project || args.save || args.update || args.upload))
  throw new Error("请明确指定 --cloud");
if (args.save !== undefined && (!args.save.trim() || args.save.length > 100))
  throw new Error("项目名需为 1–100 个字符");
if (args.update && (!args.project || args.save || args.batch))
  throw new Error("覆盖时必须指定 --project，不可与 --save 或 --batch 同时使用");
if (args.cloud && command === "render" && !args.dir) throw new Error("请用 --dir 指定本地导出目录");
if (args.upload && !args.photo?.length) throw new Error("请指定 --photo");
const remote = args.cloud ? await openCloud(args) : null;
const data = remote
  ? remote.data
  : args.dir
    ? workspace.parse(await json(join(root, "workspace.json")))
    : null;
if (command === "list") {
  console.log(
    JSON.stringify(
      {
        layouts: gridNames,
        magazines: magazines.map(({ name, style, paper, layers }) => ({
          name,
          style,
          full: !!paper,
          texts: layers.filter((t) => t.shape == null).map((t) => t.text),
        })),
        poems: poems.map(([theme, text, translation]) => ({ theme, text, translation })),
        palettes: palettes.map(([name]) => name),
        ornaments: ornaments.map((t) => t.text),
        fonts: typefaces.map(([name]) => name),
        templates: data?.templates.map(({ name, doc }) => ({
          name,
          photos: counts[doc.layout],
          texts: doc.texts.filter((t) => !t.hidden && t.shape == null).map((t) => t.text),
        })),
        gallery: data?.gallery.filter((a) => !a.removed),
        projects: data?.projects?.map(({ id, name, updated }) => ({ id, name, updated })),
        current: data?.current,
      },
      null,
      2,
    ),
  );
  process.exit(0);
}
if (!data) throw new Error("请使用 --dir 指定已连接的工作文件夹");
const jobs = args.upload ? [] : args.batch ? await json(args.batch) : [args];
if (!Array.isArray(jobs) || (!args.upload && !jobs.length)) throw new Error("批量文件应为非空数组");
const outputs = new Set();
const plans = jobs.map((job, i) => {
  let doc = structuredClone(
    job.template ? data.templates.find((t) => t.name === job.template)?.doc : data.current,
  );
  if (!doc) throw new Error("模板不存在：" + job.template);
  const scale = Number(job.scale ?? 1),
    format = job.format ?? "png";
  if (![1, 2, 3].includes(scale) || !["png", "jpg", "webp"].includes(format))
    throw new Error("无效的比例或格式");
  const name = job.output ?? `cover-${Date.now()}-${i}`;
  if (!/^[^\\/\x00-\x1f]{1,100}$/.test(name) || outputs.has(name)) throw new Error("文件名无效或重复");
  outputs.add(name);
  if (job.ratio) {
    const ratio = presets.findIndex((p) => p[1] === job.ratio);
    if (ratio === -1) throw new Error("无效的画布比例");
    doc.ratio = ratio;
    doc.custom = null;
  }
  if (job.layout != null) doc.layout = Number(job.layout);
  if (!Number.isInteger(doc.layout) || !counts[doc.layout]) throw new Error("布局不存在");
  const count = counts[doc.layout];
  doc.photo = doc.photo.slice(0, count);
  while (doc.photo.length < count) doc.photo.push({ id: null, x: 0.5, y: 0.5, scale: 1 });
  const images = job.photo ?? [],
    texts = job.text ?? [];
  if (!Array.isArray(images) || !Array.isArray(texts) || images.length > count)
    throw new Error("请检查替换字段和图片数量");
  let id = 1 + Math.max(0, ...doc.texts.map((t) => Math.max(t.id, t.group ?? 0)));
  if (job.magazine) {
    const index = magazines.findIndex((m) => m.name === job.magazine);
    doc = applyMagazine({ ...doc, texts: [], paper: undefined }, index, id);
    id += doc.texts.length;
  }
  const accents = job.ornament ?? [];
  if (!Array.isArray(accents)) throw new Error("装饰编号应为数组");
  for (const [n, index] of accents.entries()) {
    const item = ornaments[Number(index)];
    if (!item || !/^\d+$/.test(String(index))) throw new Error("装饰不存在");
    const step = Math.min(16, 84 / Math.max(1, accents.length - 1));
    doc.texts.push({ ...item, id: id++, y: 50 + (n - (accents.length - 1) / 2) * step });
  }
  const visible = doc.texts.filter((t) => !t.hidden && t.shape == null);
  for (const [j, text] of texts.entries()) {
    if (visible[j]) visible[j].text = text;
    else
      doc.texts.push({
        id: Math.max(0, ...doc.texts.map((t) => t.id)) + 1,
        text,
        font: 0,
        size: j ? 48 : 100,
        color: "#ffffff",
        space: 3,
        align: 1,
        x: 50,
        y: Math.min(95, 65 + j * 10),
        shadow: true,
      });
  }
  if (job.palette) {
    const palette = palettes.find(([name]) => name === job.palette);
    if (!palette) throw new Error("配色不存在");
    doc.texts = doc.texts.map((t) => ({ ...t, color: palette[1], autoInk: false }));
  }
  const base = join(root, "exports", name);
  return {
    doc: design.parse(doc),
    images,
    format,
    scale,
    filename: `${base}.${format}`,
    recipe: `${base}.cover.json`,
  };
});
for (const plan of plans) {
  for (const dest of [plan.filename, plan.recipe]) {
    try {
      await access(dest);
      throw new Error("不会覆盖现有文件：" + dest);
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
  }
  for (const file of plan.images) if (file && !(remote && file.startsWith("cloud:"))) await access(file);
  console.log("准备生成", plan.filename);
}
const browser = await chromium.launch({ headless: true, channel: process.env.CHROME_CHANNEL || "chrome" });
try {
  const page = await browser.newPage();
  await page.route(/^https?:/, (route) => route.abort());
  await page.addScriptTag({ path: join(dist, "core.js") });
  if (args.upload) {
    for (const file of args.photo) await remote.photo(page, file);
    await remote.save();
  }
  const css = await readFile(join(dist, "style.css"), "utf8");
  const fontIds = new Set(
    plans.flatMap(({ doc }) => doc.texts.filter((t) => !t.hidden && t.shape == null).map((t) => t.font)),
  );
  for (const i of fontIds) {
    const family = typefaces[i][1];
    const path = css.match(new RegExp(`font-family:\\s*${family};\\s*src:\\s*url\\(([^)]+)\\)`))[1];
    const src = (await readFile(join(dist, path))).toString("base64");
    await page.addStyleTag({
      content: `@font-face {font-family:${family};src:url(data:font/woff2;base64,${src})}`,
    });
  }
  if (!args.upload) await mkdir(join(root, "exports"), { recursive: true });
  if (!remote) await mkdir(join(root, "gallery"), { recursive: true });
  for (const { doc, images, scale, format, filename, recipe } of plans) {
    const assets = [],
      urls = {};
    for (const [i, frame] of doc.photo.entries()) {
      const file = images[i];
      if (!file && !frame.id) continue;
      const bytes = remote
        ? file
          ? await remote.photo(page, file)
          : await remote.download(frame.id)
        : await readFile(file || join(root, "gallery", frame.id));
      const id = createHash("sha256").update(bytes).digest("hex");
      if (!file && id !== frame.id) throw new Error("图库照片与工作区记录不匹配");
      if (file) {
        if (!remote)
          try {
            await writeFile(join(root, "gallery", id), bytes, { flag: "wx" });
          } catch (e) {
            if (e.code !== "EEXIST") throw e;
          }
        doc.photo[i] = { id, x: 0.5, y: 0.5, scale: 1 };
      }
      if (!urls[id]) {
        assets.push({
          id,
          name:
            file && !file.startsWith("cloud:")
              ? basename(file)
              : (data.gallery.find((a) => a.id === id)?.name ?? id),
        });
        urls[id] = "data:application/octet-stream;base64," + bytes.toString("base64");
      }
    }
    const result = await page.evaluate(
      async ({ doc, urls, format, width }) => {
        const blob = await Maker.render(doc, urls, { width, format });
        return new Promise((resolve) => {
          const fr = new FileReader();
          fr.onload = () => resolve(fr.result.split(",")[1]);
          fr.readAsDataURL(blob);
        });
      },
      { doc, urls, width: dimensions(doc)[2] * scale, format: format === "jpg" ? "jpeg" : format },
    );
    await writeFile(filename, Buffer.from(result, "base64"), { flag: "wx" });
    await writeFile(recipe, JSON.stringify({ doc, assets }, null, 2), { flag: "wx" });
    if (remote && (args.save || args.update)) {
      const preview = await page.evaluate(
        async ({ doc, urls }) => {
          const [, , w, h] = Maker.dimensions(doc);
          const blob = await Maker.render(doc, urls, {
            format: "webp",
            width: Math.max(1, Math.min(400, Math.round((400 * w) / h))),
          });
          return new Promise((r) => {
            const f = new FileReader();
            f.onload = () => r(f.result.split(",")[1]);
            f.readAsDataURL(blob);
          });
        },
        { doc, urls },
      );
      await remote.save(doc, Buffer.from(preview, "base64"));
    }
    console.log("已生成", filename, recipe);
  }
} finally {
  await browser.close();
}
