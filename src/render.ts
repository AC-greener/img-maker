import { type Doc, type TextLayer, cells, dimensions, typefaces, design } from "./model";

export async function loadFonts(d: Doc) {
  const ids = new Set(d.texts.filter((t) => t.shape == null && t.text && !t.hidden).map((t) => t.font));
  await Promise.all(
    [...ids].map(async (i) => {
      const [name, family] = typefaces[i];
      try {
        if ((await document.fonts.load(`32px ${family}`)).length) return;
      } catch {
        /* report below */
      }
      throw new Error(`${name} 加载失败，请联网重试`);
    }),
  );
}
function prepare(canvas: HTMLCanvasElement, w: number, h: number, width: number) {
  const height = Math.round((width * h) / w);
  if (width < 1 || height < 1 || width * height > 48000000 || Math.max(width, height) > 16384)
    throw new Error("输出尺寸过大或过小，请调整分辨率（最多 4800 万像素）");
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("画布不可用，请减小输出尺寸");
  ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
function decorate(ctx: CanvasRenderingContext2D, kind: number, w: number, h: number) {
  ctx.lineWidth = Math.min(w, h) * 0.065;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  switch (kind) {
    case 0:
      ctx.fillRect(0, 0, w, h);
      break;
    case 1:
      ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 2 * Math.PI);
      ctx.fill();
      break;
    case 2:
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
      break;
    case 3:
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.moveTo(0.78 * w, 0.18 * h);
      ctx.lineTo(w, 0.5 * h);
      ctx.lineTo(0.78 * w, 0.82 * h);
      ctx.stroke();
      break;
    case 4:
      ctx.moveTo(w * 0.65, h * 0.11);
      ctx.bezierCurveTo(w * 0.25, -h * 0.18, -w * 0.18, h * 0.41, w * 0.13, h * 0.82);
      ctx.bezierCurveTo(w * 0.43, h * 1.17, w * 1.15, h * 0.92, w * 0.94, h * 0.29);
      ctx.bezierCurveTo(w * 0.83, -h * 0.02, w * 0.45, -h * 0.02, w * 0.28, h * 0.24);
      ctx.stroke();
      break;
    case 5:
      for (const x of [0, w])
        for (const y of [0, h]) {
          ctx.moveTo(x + (x ? -1 : 1) * w * 0.19, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + (y ? -1 : 1) * h * 0.25);
        }
      ctx.stroke();
      break;
    case 6:
      ctx.roundRect(0, 0, w, h, h / 2);
      ctx.fill();
      break;
    case 7:
      for (let i = 0; i <= 10; i++) ctx.lineTo(i % 2 ? w * 0.028 : 0, (h * i) / 10);
      for (let i = 10; i >= 0; i--) ctx.lineTo(i % 2 ? w * 0.97 : w, (h * i) / 10);
      ctx.closePath();
      ctx.fill();
      break;
  }
}
// Text layout always uses design pixels. Preview, export and local CLI share line breaks and baseline.
function paintLayer(ctx: CanvasRenderingContext2D, t: TextLayer, w: number, h: number) {
  ctx.save();
  const unit = Math.min(w, h) / 1080;
  const size = t.size * unit,
    leading = size * (t.leading ?? 1.25),
    spacing = t.space * unit;
  ctx.font = `${t.italic ? "italic " : ""}${t.bold ? "bold " : ""}${size}px ${typefaces[t.font][1]}`;
  ctx.letterSpacing = `${spacing}px`;
  ctx.textBaseline = "middle";
  const measure = (s: string) => ctx.measureText(s).width;
  const lines: string[] = [];
  const maxW = w * 0.94;
  for (const p of t.text.split("\n")) {
    let line = "";
    for (const c of p) {
      if (line && (t.vertical || measure(line + c) > maxW)) {
        lines.push(line);
        line = "";
      }
      line += c;
    }
    lines.push(line);
  }
  const width =
      t.shape == null ? Math.max(size * 0.7, ...lines.map(measure)) : Math.min(maxW, size * (t.stretch ?? 1)),
    height = t.shape == null ? leading * lines.length : size;
  const clamp = (v: number, length: number, box: number) =>
    box >= length ? length / 2 : Math.max(box / 2, Math.min(length - box / 2, (v * length) / 100));
  const x = clamp(t.x, w, width),
    y = clamp(t.y, h, height);
  ctx.translate(x, y);
  ctx.rotate(((t.angle || 0) * Math.PI) / 180);
  ctx.translate(-width / 2, -height / 2);
  const bounds = {
    x: (x * 100) / w,
    y: (y * 100) / h,
    width: (width * 100) / w,
    height: (height * 100) / h,
    id: t.id,
  };
  ctx.globalAlpha = t.opacity ?? 1;
  if (t.shape != null) {
    ctx.strokeStyle = ctx.fillStyle = t.color;
    decorate(ctx, t.shape, width, height);
    ctx.restore();
    return bounds;
  }
  if (t.bg && t.text) {
    ctx.fillStyle = "#10182499";
    ctx.fillRect(-size * 0.13, 0, width + size * 0.26, height);
  }
  ctx.lineJoin = "round";
  for (const [i, line] of lines.entries()) {
    if (!line) continue;
    const len = measure(line);
    const a = ((width - len) * t.align) / 2 + spacing / 2,
      b = (i + 0.5) * leading;
    ctx.save();
    if (t.highlight) {
      ctx.fillStyle = "#ffe151";
      ctx.fillRect(a - size * 0.05, b - size * 0.05, len + size * 0.1, size * 0.5);
    }
    if (t.shadow || t.glow) {
      ctx.shadowColor = t.glow ? t.color : "#091b2c99";
      ctx.shadowBlur = (t.glow ? 0.14 : 0.085) * size * ctx.getTransform().a;
      ctx.shadowOffsetY = t.glow ? 0 : size * 0.05 * ctx.getTransform().a;
    }
    if (t.depth) {
      ctx.fillStyle = "#141e30";
      ctx.fillText(line, a + size * 0.055, b + size * 0.07);
    }
    if (t.stroke || t.hollow) {
      ctx.strokeStyle = t.hollow ? t.color : "#172335";
      ctx.lineWidth = size * (t.hollow ? 0.021 : 0.08);
      ctx.strokeText(line, a, b);
    }
    ctx.fillStyle = t.color;
    if (t.gradient) {
      const g = ctx.createLinearGradient(0, b - size * 0.45, 0, b + size * 0.45);
      g.addColorStop(0, "white");
      g.addColorStop(1, t.color);
      ctx.fillStyle = g;
    }
    if (!t.hollow) ctx.fillText(line, a, b);
    if (t.underline) ctx.fillRect(a, b + size * 0.49, len, size * 0.045);
    ctx.restore();
  }
  ctx.restore();
  return bounds;
}
function layers(ctx: CanvasRenderingContext2D, d: Doc, w: number, h: number) {
  return d.texts.filter((t) => !t.hidden).map((t) => paintLayer(ctx, t, w, h));
}
export function preview(canvas: HTMLCanvasElement, d: Doc, width: number) {
  const [, , w, h] = dimensions(d);
  return layers(prepare(canvas, w, h, Math.max(1, Math.min(2500, Math.round(width)))), d, w, h);
}
export async function image(src: string) {
  const img = new Image();
  img.src = src;
  try {
    await img.decode();
  } catch {
    throw new Error("图片无法读取，请换用 JPG、PNG 或 WebP");
  }
  return img;
}
export async function render(
  doc: Doc,
  urls: Record<string, string>,
  options: { width?: number; transparent?: boolean; format?: string; quality?: number } = {},
) {
  const d = design.parse(doc),
    [, , w, h] = dimensions(d);
  const canvas = document.createElement("canvas");
  const ctx = prepare(canvas, w, h, options.width ?? w);
  await loadFonts(d);
  if (!options.transparent) {
    ctx.fillStyle = d.background;
    ctx.fillRect(0, 0, w, h);
  }
  for (const [i, cell] of cells(d).entries()) {
    const f = d.photo[i];
    if (!f.id) continue;
    if (!urls[f.id]) throw new Error(`第 ${i + 1} 张照片缺失，请重新选择`);
    const img = await image(urls[f.id]);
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
  layers(ctx, d, w, h);
  const mime = "image/" + (options.format ?? "png");
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, options.quality ?? 0.94),
  );
  canvas.width = canvas.height = 1;
  if (!blob || blob.type !== mime) throw new Error("图片编码失败，请降低尺寸或更换格式");
  return blob;
}
