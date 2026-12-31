import { cells, dimensions, type Doc, type TextLayer } from "./model";
export type Pictures = Record<string, HTMLImageElement>;
export function background(ctx: CanvasRenderingContext2D, d: Doc, images: Pictures, transparent = false) {
  const [, , w, h] = dimensions(d);
  if (!transparent) {
    ctx.fillStyle = d.background;
    ctx.fillRect(0, 0, w, h);
  }
  for (const [i, cell] of cells(d).entries()) {
    const f = d.photo[i];
    if (!f.id) continue;
    const img = images[f.id];
    if (!img?.naturalWidth) continue;
    ctx.save();
    ctx.translate(cell.x, cell.y);
    ctx.beginPath();
    ctx.roundRect(0, 0, cell.w, cell.h, d.radius);
    ctx.clip();
    const k = Math.max(cell.w / img.naturalWidth, cell.h / img.naturalHeight) * f.scale;
    const dw = img.naturalWidth * k,
      dh = img.naturalHeight * k;
    const left = -(dw - cell.w) * f.x,
      top = -(dh - cell.h) * f.y;
    if (f.flip) {
      ctx.translate(2 * left + dw, 0);
      ctx.scale(-1, 1);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, left, top, dw, dh);
    ctx.restore();
  }
  if (d.shade) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#081b2945");
    g.addColorStop(0.28, "#081b2900");
    g.addColorStop(0.47, "#0c1e2511");
    g.addColorStop(1, "#071d2878");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
}
// Sample a small, opaque version of the actual crop, never the UI or other lettering.
// Keep this resolution independent of screen zoom and export size.
let cached: { key: string; data: ImageData } | undefined;
export function inkPicker(d: Doc, images: Pictures) {
  const [, , w, h] = dimensions(d);
  const key = JSON.stringify([
    w,
    h,
    d.layout,
    d.photo,
    d.margin,
    d.gap,
    d.paper,
    d.background,
    d.radius,
    d.shade,
    d.photo.map((f) => f.id && images[f.id]?.naturalWidth),
  ]);
  if (cached?.key !== key) {
    const canvas = document.createElement("canvas");
    const k = 240 / Math.max(w, h);
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    const ctx = canvas.getContext("2d")!;
    ctx.scale(canvas.width / w, canvas.height / h);
    background(ctx, d, images);
    cached = { key, data: ctx.getImageData(0, 0, canvas.width, canvas.height) };
  }
  const { data, width, height } = cached.data;
  return (t: TextLayer, x: number, y: number, bw: number, bh: number) => {
    if (!t.autoInk) return t.color;
    const angle = ((t.angle || 0) * Math.PI) / 180,
      cos = Math.cos(angle),
      sin = Math.sin(angle);
    let total = 0,
      count = 0;
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) {
        const a = (bw * i) / 11,
          b = (bh * j) / 11;
        const u = Math.floor(((x + a * cos - b * sin) * width) / w),
          v = Math.floor(((y + a * sin + b * cos) * height) / h);
        if (u < 0 || v < 0 || u >= width || v >= height) continue;
        const n = 4 * (u + v * width);
        total += data[n] * 0.2126 + data[n + 1] * 0.7152 + data[n + 2] * 0.0722;
        count++;
      }
    return total > count * 137 ? "#1a1a1a" : "#ffffff";
  };
}
