import { dimensions, type Doc, type TextLayer } from "./model.ts";
export const poems = [
  ["森林", "木漏れ日の午後", "树影斑驳的午后"],
  ["森林", "森の奥で、風がひとつ、深呼吸をした。", "在森林深处，风轻轻做了一次深呼吸。"],
  ["森林", "葉のすきまから、光が一枚、肩に落ちた。", "一片光从叶缝间落在肩上。"],
  ["海边", "夏の余白", "夏日的留白"],
  ["海边", "波が消した足跡を、ふたりでもう一度描く。", "浪花抹去的脚印，我们一起再画一遍。"],
  ["海边", "海までの坂道。青い空が近くなる。", "通向海边的坡道上，蓝天越来越近。"],
  ["青春", "放課後の約束", "放学后的约定"],
  ["青春", "制服のポケットに、春の切符をしまった。", "把春天的车票放进校服口袋。"],
  ["青春", "帰り道だけ、時計がゆっくり進めばいいのに。", "要是放学路上的时间能走慢些就好了。"],
  ["日常", "窓辺の珈琲", "窗边的咖啡"],
  ["日常", "読みかけの本に、午後の光が差し込む。", "午后的光照进读到一半的书。"],
  ["日常", "珈琲が冷めるまで、今日は何もしない。", "今天，先什么也不做，等咖啡慢慢凉下来。"],
  ["胶片", "光のかけら", "光的碎片"],
  ["胶片", "ピントの合わない一枚に、君の笑い声が残った。", "那张失焦的照片里，留下了你的笑声。"],
  ["胶片", "色あせた写真ほど、あの日の匂いがする。", "照片越褪色，越能闻到那天的气息。"],
  ["街头", "路地裏の旅", "小巷之旅"],
  ["街头", "知らない駅で降りて、風の吹く方へ。", "在陌生车站下车，向风吹去的地方走。"],
  ["街头", "信号が変わるまで、夕暮れは私のもの。", "在信号灯变色前，黄昏属于我。"],
  ["四季", "季節の便り", "季节来信"],
  ["四季", "雪の朝、町は小さな声で目を覚ます。", "落雪的早晨，小镇轻声醒来。"],
  ["四季", "秋の風が、昨日の続きのページを開いた。", "秋风翻开了昨天未读完的那一页。"],
];

export const palettes = [
  ["纯白", "#ffffff"],
  ["墨黑", "#1a1a1a"],
  ["奶油白", "#fff6e5"],
  ["复古红", "#bc3f36"],
  ["芥末黄", "#e8c547"],
  ["雾霾蓝", "#66859a"],
  ["抹茶绿", "#75866a"],
  ["咖啡棕", "#795548"],
];
// Shared by the editor and local CLI. Position is in %; type is in short-edge design units.
type Layer = Omit<TextLayer, "id">;
const sans = { font: 15 },
  heavy = { ...sans, bold: true },
  roman = { italic: true },
  red = { color: "#bc3f36", autoInk: false },
  blue = { color: "#1756aa", autoInk: false };
function h(text: string, x: number, y: number, size: number, space = 2, opts: Partial<Layer> = {}): Layer {
  return { text, x, y, size, space, font: 14, align: 1, color: "#1a1a1a", autoInk: true, ...opts };
}
function v(
  text: string,
  x: number,
  y: number,
  size: number,
  perColumn = 14,
  columnGap = 10,
  opts: Partial<Layer> = {},
): Layer {
  return h(text, x, y, size, 2, { vertical: true, perColumn, columnGap, align: 0, ...opts });
}
function mark(
  shape: number,
  text: string,
  x: number,
  y: number,
  size: number,
  stretch = 1,
  opts: Partial<Layer> = {},
) {
  return h(text, x, y, size, 0, { shape, stretch, ...opts });
}
const rule = (x: number, y: number, width: number, angle = 0) =>
  mark(2, "细线", x, y, width / 5, 5, { angle });
const label = (text: string, x: number, y: number, size = 19) => h(text, x, y, size, 3, sans);
const stamp = (x: number, y: number, size = 55) => mark(13, "写真印章", x, y, size, 1, red);
const barcode = (x: number, y: number) => mark(8, "装饰条码", x, y, 49, 3.2);
export const ornaments = [
  label("VOL. 08", 50, 50, 52),
  h("2026.08.16", 50, 50, 48, 4),
  barcode(50, 50),
  h("Photographed by …", 50, 50, 38, 1, roman),
  label("TOKYO / JAPAN", 50, 50, 38),
  label("FILM 35MM · 001", 50, 50, 35),
  rule(50, 50, 300),
  mark(9, "虚线", 50, 50, 64, 5),
  mark(1, "圆点", 50, 50, 45),
  mark(10, "十字", 50, 50, 84),
  mark(12, "方框", 50, 50, 145),
  mark(11, "圆环", 50, 50, 145),
  stamp(50, 50, 102),
  mark(14, "日之丸印", 50, 50, 106, 1, red),
  h("— 01 —", 50, 50, 45),
  label("35°41′N 139°41′E", 50, 50, 32),
  h("© 2026 All Rights Reserved", 50, 50, 28, 1),
  h("東京\n写真", 50, 50, 46, 4, { ...red, leading: 1.05, bold: true }),
];
export const magazines: { name: string; style: string; paper?: Doc["paper"]; layers: Layer[] }[] = [];
function issue(style: string, name: string, layers: Layer[], paper?: Doc["paper"]) {
  magazines.push({ name, style, layers, paper });
}
const wind = "木漏れ日の中に立つ。\n風がページをめくる。\n名前のない午後を、\nもう少しだけ歩こう。";
const sea = "波の音を聞きながら、\n青い空を見上げた。\n光の粒を集めて、\n夏の手紙を書こう。";
const days = "いつもより遠くまで。\n忘れたくない景色を、\n一枚ずつ、心の中に。";
const note = "小さな窓を開けると、\n朝の光が差し込んだ。\n今日の始まりの合図。";
const city = "知らない路地を曲がる。\n街の音が遠ざかり、\n足音だけが残った。";
const film = "シャッターを切るたび、\n過ぎていく時間が\n静かに色を取り戻す。";
const youth = "放課後の帰り道、\n夕焼けの向こうまで\n君と自転車を走らせた。";
const end = "風景の向こうに、\nまだ見ぬ物語がある。";
issue("森系", "森林来信", [
  v("木漏れ日の午後", 10, 78, 59),
  v("森から届いた、小さな手紙。", 17, 77, 23),
  v(wind, 82, 16, 21, 14, 20),
  label("08  /  25", 12, 96, 18),
  rule(12, 93, 94),
]);
issue("森系", "风经过的地方", [
  v("風の通り道", 87, 30, 76),
  v(wind, 71, 25, 23, 14, 14),
  h("Still green", 21, 89, 54, 1, roman),
  label("NOTES FROM THE WOODS", 21, 94, 16),
  stamp(87, 50),
]);
issue(
  "森系",
  "林间画报",
  [
    h("木の葉と、暮らす。", 26, 6, 49, 2, heavy),
    label("GREEN JOURNAL    /    06", 79, 7),
    v("緑の中で", 10, 73, 49),
    v("そっと深呼吸をする。", 17, 73, 20),
    h("森の音を聞きに行こう。", 27, 94, 29),
    label("A WALK IN THE FOREST", 66, 94, 16),
    h("06", 91, 94, 86, 0, heavy),
  ],
  [12, 0, 12],
);
issue("晴空", "晴空物语", [
  h("晴れたら、海へ。", 50, 10, 97, 13, sans),
  v(sea, 75, 25, 19, 14, 16),
  v("白い雲が流れて、\n遠い日の約束を\nふと思い出した。", 49, 24, 19, 14, 18),
  v("海辺の町で、\n君と過ごした夏。\nまた、ここで。", 28, 24, 19, 14, 18),
]);
issue("晴空", "夏日航线", [
  h("Seaside", 29, 12, 115, 0, roman),
  label("BLUE HOURS   /   08", 26, 19),
  v("青い季節", 88, 68, 76, 10, 8, sans),
  v(sea, 72, 70, 20, 15, 12),
  mark(11, "圆环", 12, 87, 62),
]);
issue(
  "晴空",
  "蓝色特辑",
  [
    h("EMOTION.", 47, 80, 153, 0, { ...blue, ...roman, bold: true }),
    v("空の色は、\nあの日と同じ。", 82, 17, 29, 14, 23),
    v(sea, 55, 19, 18, 14, 23),
    v(days, 27, 19, 18, 14, 25),
    h("あの夏の光を、もう一度。", 48, 89, 21, 5, blue),
    label("BLUE ISSUE     Nº 03", 76, 96, 16),
    mark(10, "十字", 91, 95, 42),
  ],
  [3, 3, 20],
);
issue("青春", "放学以后", [
  h("放課後", 24, 15, 106, 8, heavy),
  label("AFTER SCHOOL", 22, 22),
  v(youth, 83, 73, 23, 15, 16),
  h("17:30", 83, 87, 43, 3, roman),
]);
issue("青春", "樱花信笺", [
  v("春のしおり", 14, 25, 61),
  v("桜の花びらを\nノートに挟んだ。", 24, 24, 24),
  h("Dear April,", 74, 85, 70, 1, roman),
  rule(74, 90, 360),
  label("SCHOOL DAYS   04", 74, 93),
]);
issue(
  "青春",
  "青春纪念册",
  [
    h("青春ノート", 49, 8, 92, 12, heavy),
    h("あの日、校庭にて。", 27, 91, 40),
    h("春の制服、風の匂い。", 25, 96, 20, 4),
    h("04", 84, 93, 118, 1, red),
    v(youth, 84, 30, 18, 15, 9),
  ],
  [15, 5, 15],
);
issue("文艺", "风的页码", [
  v("遠い日の\n記憶", 83, 25, 75, 12, 21),
  v(days, 57, 21, 20, 14, 15),
  v("旅の途中で。\n君の声を聞いた。", 39, 19, 19, 12, 12),
  h("—  021  —", 50, 95, 21),
]);
issue("文艺", "海边短篇", [
  h("海辺の短編", 50, 79, 93, 13),
  h("小さな町と、午後の記憶。", 50, 86, 27, 4),
  rule(50, 90, 230),
  label("CHAPTER   /   07", 50, 93),
  v("光の行方", 90, 14, 30),
]);
issue(
  "文艺",
  "生活月刊",
  [
    h("日々のこと。", 24, 95, 56, 4, { bold: true }),
    h("DAYS", 19, 10, 90, 8, heavy),
    label("THE LITTLE JOURNAL", 19, 4, 15),
    v(note, 49, 10, 17, 14, 11),
    v(days, 69, 10, 17, 14, 12),
    h("2", 91, 6, 73, 1, heavy),
    rule(91, 10, 90),
    label("08.25", 91, 13, 22),
    label("VOL. 02", 91, 16, 14),
    label("PHOTOGRAPHY    /    LIFE", 74, 95, 16),
    stamp(94, 95, 54),
  ],
  [20, 1, 10],
);
issue("胶片", "胶片档案", [
  h("光の記録", 26, 80, 72, 6),
  label("COLOR NEGATIVE    /    35 MM", 28, 86),
  v(film, 85, 19, 21),
  barcode(85, 89),
  label("FRAME  0036", 85, 93, 14),
]);
issue("胶片", "昨日底片", [
  h("Yesterday.", 34, 13, 103, 0, roman),
  h("昨日の光、明日の色。", 28, 20, 28, 3),
  mark(10, "十字", 92, 9, 39),
  label("36 EXP", 12, 94, 23),
  label("ISO   400    /    08.16", 79, 94, 22),
]);
issue(
  "胶片",
  "暗房手记",
  [
    h("NEGATIVE", 29, 6, 64, 4, heavy),
    label("DARKROOM    004", 81, 6),
    h("フィルムに残るもの", 31, 91, 43),
    h("記憶の中の、色と光。", 23, 96, 21),
    barcode(85, 93),
    v(film, 14, 32, 22),
  ],
  [11, 4, 15],
);
issue("极简", "微光", [
  v("余白", 50, 42, 75, 14, 10, { space: 16 }),
  v("光と影のあいだ", 42, 42, 20),
  rule(50, 55, 94, 90),
  label("01", 50, 62),
]);
issue("极简", "安静时刻", [
  h("静かな時間", 50, 88, 44, 17),
  h("In the stillness", 50, 93, 25, 3, roman),
  mark(1, "圆点", 50, 82, 13),
]);
issue(
  "极简",
  "留白画册",
  [
    h("白い朝。", 26, 83, 61, 8),
    h("朝の気配に耳を澄ます。", 26, 90, 24),
    label("SILENCE", 82, 85),
    rule(82, 88, 106),
    label("Nº 01", 82, 91, 16),
  ],
  [7, 8, 25],
);
issue("街头", "东京漫步", [
  h("東京散歩", 30, 11, 118, 4, heavy),
  label("TOKYO    STREET    NOTES", 27, 19, 22),
  mark(14, "日之丸印", 88, 11, 98, 1, red),
  v(city, 82, 78, 24),
  label("35°41′N   139°41′E", 22, 94),
]);
issue("街头", "街角观察", [
  v("街角観察", 13, 29, 93, 14, 10, heavy),
  label("CITY WALK", 13, 48, 17),
  h("Crossing", 68, 84, 103, 1, heavy),
  h("路地裏で見つけた光。", 69, 91, 27, 3, sans),
]);
issue(
  "街头",
  "都市周刊",
  [
    h("CITY", 21, 9, 116, 2, { ...red, ...heavy }),
    h("街を歩く。", 62, 8, 45, 4, heavy),
    label("LOCAL WEEKLY", 62, 13, 14),
    barcode(89, 9),
    v(city, 13, 70, 22),
    label("TOKYO     /     STREET PHOTOGRAPHY", 38, 95),
    h("012", 88, 95, 54, 2, heavy),
  ],
  [18, 0, 9],
);
issue("生活", "咖啡日记", [
  h("珈琲日和", 25, 76, 72, 7),
  h("Coffee and a book", 25, 82, 35, 0, roman),
  rule(25, 86, 262),
  h("いつもの席で、ひと休み。", 25, 90, 22),
  label("10:25 AM", 86, 10, 20),
]);
issue("生活", "窗边晨光", [
  v("窓辺の朝", 84, 23, 63),
  v(note, 68, 24, 22),
  stamp(84, 37, 48),
  h("Sunday", 23, 88, 71, 0, roman),
  label("MORNING LIGHT", 23, 93, 16),
]);
issue(
  "生活",
  "暮色手帖",
  [
    h("暮らしの手帖", 30, 6, 58, 5),
    label("SLOW DAYS", 84, 5, 22),
    label("AUG   /   16", 84, 9, 14),
    h("小さな幸せの集め方。", 25, 88, 32, 2, heavy),
    h("好きな器と、午後の紅茶。\n窓の向こう、風の音。", 24, 94, 20),
    h("Tea time", 76, 91, 65, 2, roman),
  ],
  [13, 4, 19],
);
issue("电影", "风的去向", [
  h("風の行方", 50, 70, 98, 18),
  h("Where the Wind Goes", 50, 77, 32, 5, roman),
  h("あの小さな駅で、もう一度会おう。", 50, 86, 25, 2),
  label("A SHORT FILM    •    ORIGINAL MOTION PICTURE", 50, 94, 15),
]);
issue("电影", "末班列车", [
  v("最終列車", 86, 48, 77, 13, 10, { space: 13 }),
  v(end, 73, 47, 21),
  h("LAST TRAIN", 28, 90, 60, 4, heavy),
  label("23:48    —    PLATFORM 02", 27, 95, 16),
]);
issue(
  "电影",
  "银幕之光",
  [
    h("光の向こう側", 50, 81, 71, 11),
    h("Beyond the Light", 50, 87, 29, 5, roman),
    label("A FILM IN THREE CHAPTERS   /   16 MM   /   STEREO", 50, 94, 15),
    h("「昨日の続きは、明日じゃなくてもいい。」", 50, 6, 24, 3),
    v(end, 84, 29, 21),
  ],
  [12, 0, 27],
);
issue("画册", "人像研究", [
  h("Portraits", 29, 12, 97, 1, roman),
  label("LIGHT STUDIES    /    01", 27, 19),
  v("まなざし", 88, 78, 45),
  v("ポートレートの記録", 81, 78, 18),
  stamp(88, 89, 40),
]);
issue("画册", "拍摄手记", [
  h("光と、人。", 25, 85, 67, 6),
  label("PORTRAIT SERIES    /    02", 26, 91, 17),
  label("35mm    F2.0", 84, 90, 18),
  rule(84, 87, 175),
  mark(10, "十字", 9, 10, 41),
  mark(10, "十字", 91, 10, 41),
]);
issue(
  "画册",
  "摄影年鉴",
  [
    h("写真集", 21, 8, 74, 9),
    label("SELECTED WORKS", 62, 7, 20),
    label("PORTRAIT COLLECTION", 62, 11, 14),
    h("01", 88, 9, 78, 1),
    h("遠い季節の記憶。", 30, 89, 48),
    h("Photographs  /  Vol. 01", 28, 95, 22, 3, roman),
    barcode(83, 91),
    label("ARCHIVES   001", 83, 95, 13),
  ],
  [16, 6, 18],
);

export function applyMagazine(doc: Doc, index: number, firstId: number, replace?: number): Doc {
  const issue = magazines[index];
  if (!issue) throw new Error("找不到日杂版式");
  const keep = doc.texts.filter((t) => replace == null || t.group !== replace);
  // Presets are designed for 3:4. Fit their vertical rhythm on shorter canvases.
  const [, , w, h] = dimensions(doc);
  const k = Math.min(1, (0.75 * h) / Math.min(w, h));
  const layers = issue.layers.map((layer, i) => ({
    ...layer,
    group: firstId,
    id: firstId + i,
    magazine: issue.name,
    size: Math.max(12, layer.size * k),
    space: layer.space * k,
    ...(layer.columnGap != null ? { columnGap: layer.columnGap * k } : {}),
  }));
  if (keep.length + layers.length > 200) throw new Error("图层总数不能超过 200");
  return {
    ...doc,
    texts: [...keep, ...layers],
    ...(issue.paper ? { paper: issue.paper, background: "#ffffff", shade: false, margin: 0, radius: 0 } : {}),
  };
}
