// One cell can hold a grapheme, a short upright number or a sideways Latin letter.
const segments = new Intl.Segmenter("ja", { granularity: "grapheme" });
const head = /^[、。，．！？：；」』】〉》）ぁぃぅぇぉっゃゅょァィゥェォッャュョー]/;
const tail = /^[「『【〈《（]/;
export function verticalColumns(text: string, limit: number) {
  const columns: string[][] = [];
  for (const paragraph of text.split("\n")) {
    const chars = Array.from(segments.segment(paragraph), (s) => s.segment);
    let column: string[] = [];
    for (let i = 0; i < chars.length; i++) {
      let c = chars[i];
      if (
        /^\d$/.test(c) &&
        /^\d$/.test(chars[i + 1]) &&
        !/^\d$/.test(chars[i - 1]) &&
        !/^\d$/.test(chars[i + 2])
      )
        c += chars[++i];
      if (column.length && (column.length >= limit || (column.length === limit - 1 && tail.test(c)))) {
        // Keep a closing mark with its preceding character where possible.
        const carry = head.test(c) && column.length > 1 ? [column.pop()!] : [];
        columns.push(column);
        column = carry;
      }
      column.push(c);
    }
    columns.push(column);
  }
  return columns;
}
export function verticalLayout(
  text: string,
  limit: number,
  size: number,
  spacing: number,
  gap: number,
  ltr: boolean,
  align: number,
) {
  const columns = verticalColumns(text, limit);
  const step = size + spacing,
    rows = Math.max(1, ...columns.map((c) => c.length));
  const width = columns.length * (size + gap) - gap,
    height = rows * step - spacing;
  const glyphs = columns.flatMap((col, i) =>
    col.map((value, j) => {
      let x = size / 2 + (ltr ? i : columns.length - 1 - i) * (size + gap),
        y = size / 2 + (j + ((rows - col.length) * align) / 2) * step;
      if (/^[。、，．]/.test(value)) {
        x += size * 0.54;
        y -= size * 0.52;
      }
      if (/^[ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/.test(value)) {
        x += size * 0.1;
        y -= size * 0.09;
      }
      const rotate = /^[A-Za-zー―…—「」『』【】〈〉《》（）()\[\]〜～：]/.test(value);
      return { value, x, y, rotate };
    }),
  );
  return { width, height, glyphs };
}
