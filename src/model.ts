import { z } from "zod";
export const presets: [string, string, number, number][] = [
  ["小红书", "3:4", 1080, 1440],
  ["小红书", "1:1", 1080, 1080],
  ["小红书", "4:3", 1440, 1080],
  ["抖音", "9:16", 1080, 1920],
  ["抖音", "3:4", 1080, 1440],
  ["抖音", "4:3", 1440, 1080],
  ["B 站", "4:3", 1440, 1080],
  ["B 站", "16:9", 1920, 1080],
  ["视频号", "9:16", 1080, 1920],
  ["视频号", "3:4", 1080, 1440],
  ["视频号", "16:9", 1920, 1080],
  ["视频号", "6:7", 1080, 1260],
  ["通用", "2:3", 1080, 1620],
  ["通用", "3:2", 1620, 1080],
  ["通用", "4:5", 1080, 1350],
  ["通用", "5:4", 1350, 1080],
  ["通用", "21:9", 2520, 1080],
];
// Font indices are part of saved designs and templates. Append only.
export const typefaces = [
  ["站酷小薇体", "Xiao"],
  ["马善政毛笔", "Ma"],
  ["思源黑体 · Noto", "Hei"],
  ["思源宋体 · Noto", "Song"],
  ["站酷庆科黄油体", "Butter"],
  ["站酷快乐体", "Happy"],
  ["刘建毛草", "Liu"],
  ["志莽行书", "Zhi"],
  ["得意黑", "Smiley"],
  ["霞鹜文楷", "WenKai"],
  ["霞鹜漫黑", "Marker"],
  ["思源黑体 · 特粗", "Poster"],
  ["龙藏体", "LongCang"],
  ["缝合像素体", "FusionPixel"],
  ["日系 · しっぽり明朝", "Shippori"],
  ["日系 · Zen 角黑", "ZenKaku"],
];
export const gridNames = [
  "单图",
  "左右两格",
  "上下两格",
  "上大下二",
  "左大右二",
  "四宫格",
  "三列",
  "三行",
  "九宫格",
  "六格 · 横",
  "六格 · 竖",
];
export const counts = [1, 2, 2, 3, 3, 4, 3, 3, 9, 6, 6];
const idx = (n: number) => z.int().min(0).lt(n);
const percent = z.number().min(0).max(100);
const unit = z.number().min(0).max(1);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const assetId = z.string().regex(/^[a-f0-9]{64}$/);
const frame = z.object({
  id: assetId.nullable(),
  x: unit,
  y: unit,
  scale: z.number().min(1).max(4),
  flip: z.boolean().optional(),
});
const flag = z.boolean().optional();
export const decorations = [
  "矩形",
  "圆形",
  "线条",
  "箭头",
  "手绘圈",
  "取景框",
  "圆角条",
  "胶带",
  "装饰条码",
  "虚线",
  "十字",
  "圆环",
  "方框",
  "写真印章",
  "日之丸印",
];
const text = z.object({
  shape: idx(decorations.length).optional(),
  opacity: unit.optional(),
  stretch: z.number().min(0.2).max(5).optional(),
  id: z.int().positive(),
  text: z.string().max(2000),
  font: idx(typefaces.length),
  size: z.number().min(12).max(300),
  color,
  space: z.number().min(0).max(40),
  align: idx(3),
  x: percent,
  y: percent,
  shadow: flag,
  stroke: flag,
  bg: flag,
  hidden: flag,
  bold: flag,
  italic: flag,
  underline: flag,
  vertical: flag,
  perColumn: z.int().min(1).max(100).optional(),
  columnGap: z.number().min(0).max(120).optional(),
  leftToRight: flag,
  group: z.int().positive().optional(),
  autoInk: flag,
  magazine: z.string().max(50).optional(),
  glow: flag,
  hollow: flag,
  gradient: flag,
  highlight: flag,
  depth: flag,
  leading: z.number().min(1).max(2).optional(),
  angle: z.number().min(-180).max(180).optional(),
});
const dim = z.int().min(256).max(8192);
export const design = z
  .object({
    schemaVersion: z.literal(1),
    ratio: idx(presets.length),
    custom: z.tuple([dim, dim]).nullable(),
    layout: idx(counts.length),
    gap: z.int().min(0).max(100),
    margin: z.int().min(0).max(100),
    radius: z.int().min(0).max(200),
    background: color,
    // Paper above, beside and below the whole photo grid (percent).
    paper: z.tuple([percent.max(35), percent.max(25), percent.max(35)]).optional(),
    shade: z.boolean(),
    photo: z.array(frame).max(9),
    texts: z.array(text).max(200),
  })
  .refine(
    (d) => d.photo.length >= counts[d.layout] && new Set(d.texts.map((t) => t.id)).size === d.texts.length,
  );
export const asset = z.object({
  id: assetId,
  name: z.string().max(512),
  favorite: flag,
  removed: flag,
  thumb: assetId.optional(),
});
export const project = z.object({
  id: z.uuid(),
  name: z.string().min(1).max(100),
  updated: z.int().nonnegative(),
  doc: design,
  preview: assetId.optional(),
});
export const template = z.object({ name: z.string().max(100), doc: design });
export const cloudState = z.object({
  version: z.int().nonnegative(),
  active: z.uuid().nullable(),
  projects: z.array(project),
  templates: z.array(template),
  gallery: z.array(asset.extend({ thumb: assetId })),
});
export const workspace = z.object({
  schemaVersion: z.literal(1),
  revision: z.uuid(),
  current: design,
  templates: z.array(template),
  pending: flag,
  projects: z.array(project).optional(),
  active: z.uuid().optional(),
  gallery: z.array(asset),
});
export const recipe = z.object({ doc: design, assets: z.array(asset) });
export type Doc = z.infer<typeof design>;
export type Workspace = z.infer<typeof workspace>;
export type TextLayer = z.infer<typeof text>;
export function dimensions(d: Doc): [string, string, number, number] {
  if (!d.custom) return presets[d.ratio];
  const [w, h] = d.custom;
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const g = gcd(w, h);
  return ["自定义", `${w / g}:${h / g}`, w, h];
}
export function cells(d: Doc) {
  const [, , w, h] = dimensions(d),
    l = d.layout;
  const cols = [1, 2, 1, 2, 2, 2, 3, 1, 3, 3, 2][l],
    rows = [1, 1, 2, 2, 2, 2, 1, 3, 3, 2, 3][l];
  const [topPct, sidePct, bottomPct] = d.paper ?? [0, 0, 0];
  const side = Math.round((w * sidePct) / 100),
    header = Math.round((h * topPct) / 100);
  const photoW = w - 2 * side,
    photoH = h - header - Math.round((h * bottomPct) / 100);
  const margin = Math.min(d.margin, Math.floor(Math.min(photoW, photoH) * 0.25));
  const innerW = photoW - 2 * margin,
    innerH = photoH - 2 * margin;
  const gap = Math.min(d.gap, Math.floor(Math.min(innerW / cols, innerH / rows) * 0.9));
  const stepX = (innerW + gap) / cols,
    stepY = (innerH + gap) / rows;
  return Array.from({ length: counts[l] }, (_, i) => {
    const n = l === 3 && i > 0 ? i + 1 : l === 4 && i === 2 ? 3 : i;
    const x = n % cols,
      y = Math.floor(n / cols);
    const left = Math.round(x * stepX),
      top = Math.round(y * stepY);
    return {
      x: side + margin + left,
      y: header + margin + top,
      w: l === 3 && !i ? innerW : Math.round((x + 1) * stepX) - gap - left,
      h: l === 4 && !i ? innerH : Math.round((y + 1) * stepY) - gap - top,
    };
  });
}
