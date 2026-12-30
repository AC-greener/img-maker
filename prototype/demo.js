// Standalone interaction study. Everything, including imported previews, stays in this tab.
const $ = (s) => document.querySelector(s),
  body = document.body,
  dialog = $("dialog");
const icon = (k) =>
  `<svg class="ico icon-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
const esc = (t) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
document.querySelectorAll("[data-i]").forEach((el) => (el.innerHTML = icon(el.dataset.i)));
const library = $("#library"),
  props = $("#props"),
  stage = $("#stage"),
  cover = $("#cover"),
  pictures = $("#pictures"),
  lettering = $("#lettering");
const tools = [
  ["模板", "layout-dashboard"],
  ["布局", "grid-2x2"],
  ["图库", "images"],
  ["文字", "type"],
  ["元素", "shapes"],
  ["图层", "layers"],
];
const photos = ids.map((id) => "photos/" + id + ".jpg"),
  names = ["木船", "雾山", "山谷", "碧湖", "山湖", "朝阳", "林涧", "峡谷", "星夜", "公路", "雪山", "日落"];
let order = [4, 0, 2, 6, 3, 1, 10, 9, 5, 8, 7, 11];
const typefaces = [
  ["站酷小薇体", "Xiao"],
  ["马善政毛笔", "Ma"],
  ["黑体", "sans-serif"],
  ["宋体", "serif"],
];
const styles = [
  ["文艺宋体", 0, "#ffffff", false],
  ["手写笔记", 1, "#ffffff", false],
  ["醒目标题", 2, "#ffdc57", true],
  ["经典黑体", 2, "#ffffff", true],
];
const presets = [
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
let nextTextId = 1;
function makeText(text, options = {}) {
  return {
    text,
    font: 0,
    size: 88,
    color: "#ffffff",
    space: 4,
    align: 1,
    x: 50,
    y: 50,
    shadow: true,
    ...options,
    id: nextTextId++,
  };
}
const makePhoto = (id) => ({ id, x: 0.5, y: 0.5, scale: 1 });
let s = {
  texts: [
    makeText("山湖之间", { size: 182, space: 10, y: 70 }),
    makeText("A Journey Through the Alps", { font: 3, italic: true, size: 45, space: 1, y: 84 }),
    makeText("FIELD NOTES", { font: 2, size: 24, space: 5, x: 20, y: 7, mountain: true }),
    makeText("VOL. 01", { font: 2, size: 24, space: 5, x: 87, y: 7 }),
  ],
  layout: 0,
  gap: 0,
  photo: order.slice(0, 4).map(makePhoto),
  ratio: 0,
  shade: true,
};
const samples = ["山湖之间", "走进旷野", "落日余晖", "山野来信", "沿途风光", "星空日记"].map((text, i) => ({
  ...s,
  texts: [{ ...s.texts[0], text, font: i % 3 }, ...s.texts.slice(1)],
  photo: [
    [4, 0, 6],
    [2, 10, 3],
    [11, 5, 2],
    [6, 1, 2],
    [9, 1, 3],
    [8, 0, 4],
  ][i].map(makePhoto),
  layout: [0, 2, 0, 3, 1, 0][i],
}));
let tab = 2,
  mode = 0,
  selection = "text",
  textId = s.texts[0].id,
  slot = 0,
  zoom = 1,
  crop = false,
  historyIndex = 0,
  states = [structuredClone(s)],
  timer;
const label = (txt, side = "left", action = "") =>
  `<div class="head"><h2>${txt}</h2>${action}<button title="收起面板" onclick="togglePanel('${side}')">${icon("panel-" + side + "-close")}</button></div>`;
const active = (x) => (x ? "on" : "");
function toast(text) {
  clearTimeout(timer);
  $("output").textContent = text;
  timer = setTimeout(() => ($("output").textContent = ""), 2500);
}
function change(p, update = true, merge = false) {
  Object.assign(s, p);
  if (!merge) historyIndex++;
  states.splice(historyIndex);
  states.push(structuredClone(s));
  if (update) render();
  else {
    $("#undo").disabled = false;
    $("#redo").disabled = true;
  }
}
function currentText() {
  return selection === "text" ? s.texts.find((t) => t.id === textId) : null;
}
function updateText(patch, id = textId, redraw = true) {
  change({ texts: s.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) }, redraw);
}
function addText(options = {}) {
  const t = makeText("输入文字", { ...options, hidden: false });
  // Stagger new boxes without changing any existing layer's position.
  if (options.id) t.x += t.x > 85 ? -4 : 4;
  const y = t.y;
  for (const dy of [0, 10, -10, 20, -20, 30, -30, 40, -40]) {
    if (y + dy < 5 || y + dy > 95) continue;
    t.y = y + dy;
    if (
      !s.texts.some((other) => !other.hidden && Math.abs(other.y - t.y) < 9 && Math.abs(other.x - t.x) < 25)
    )
      break;
  }
  selection = "text";
  textId = t.id;
  body.classList.remove("no-right");
  change({ texts: [...s.texts, t] });
  props.scrollTop = 0;
  $("#copy").select();
}
function duplicateText() {
  addText(currentText());
}
function deleteText(id = textId) {
  if (textId === id) {
    textId = null;
    if (selection === "text") selection = "none";
  }
  change({ texts: s.texts.filter((t) => t.id !== id) });
}
function finishCopy(el) {
  if (el.value !== currentText().text) updateText({ text: el.value }, textId, false);
}
function historyMove(delta) {
  s = structuredClone(states[(historyIndex += delta)]);
  slot = 0;
  if (selection === "text" && !currentText()) selection = "none";
  render();
}
function choose(i) {
  if (tab === i && !body.classList.contains("no-left")) return togglePanel("left");
  openTab(i);
}
function openTab(i, m = 0) {
  tab = i;
  library.scrollTop = 0;
  library.scrollLeft = 0;
  mode = m;
  body.classList.remove("no-left");
  if (i === 3) {
    if (!currentText()) {
      textId = s.texts.find((t) => !t.hidden)?.id;
      selection = textId ? "text" : "none";
    }
    body.classList.remove("no-right");
  }
  render();
}
function togglePanel(side) {
  body.classList.toggle("no-" + side);
  render();
}
function selectLayer(key, i = 0) {
  body.classList.remove("no-right");
  selection = key;
  if (key === "text") textId = i;
  else slot = i;
  props.scrollTop = 0;
  render();
}
function fit() {
  const [, , w, h] = presets[s.ratio],
    factor = Math.min((stage.clientWidth - 64) / w, (stage.clientHeight - 68) / h) * zoom;
  cover.style.width = w * factor + "px";
  cover.style.height = h * factor + "px";
  $("#percent").textContent = Math.round(factor * 100) + "%";
  for (const box of lettering.children) {
    const t = s.texts.find((t) => t.id === +box.dataset.id);
    if (t) positionText(box, t.x, t.y);
  }
  const r = $("footer").getBoundingClientRect();
  $("#switcher").style.left = r.left + r.width * 0.46 + "px";
  $("#switcher").style.bottom = innerHeight - r.bottom + 9 + "px";
}
new ResizeObserver(fit).observe(stage);
document.fonts.addEventListener("loadingdone", fit);
function zoomBy(k) {
  zoom = Math.min(2.5, Math.max(0.4, zoom * k));
  fit();
}
function resetZoom() {
  zoom = 1;
  fit();
}
function previewCrop() {
  crop = !crop;
  draw();
  if (crop) toast("裁切参考 · " + targetRatio()[0] + "（仅预览）");
}
function targetRatio() {
  const r = presets[s.ratio][1];
  return r === "16:9"
    ? ["4:3", 4 / 3]
    : ["9:16", "2:3"].includes(r)
      ? ["3:4", 0.75]
      : r === "4:3"
        ? ["16:9", 16 / 9]
        : r === "1:1"
          ? ["3:4", 0.75]
          : ["1:1", 1];
}
const counts = [1, 2, 2, 3, 3, 4, 3, 3],
  gridNames = ["单图", "左右两格", "上下两格", "上大下二", "左大右二", "四宫格", "三列", "三行"];
function positionText(box, x, y) {
  // Keep the entire box reachable, also after changing the aspect ratio or font.
  const clamp = (value, margin) => Math.min(100 - margin, Math.max(margin, value));
  const mx = Math.min(50, 2 + (50 * box.offsetWidth) / cover.clientWidth);
  const my = Math.min(50, 2 + (50 * box.offsetHeight) / cover.clientHeight);
  box.style.left = clamp(x, mx) + "%";
  box.style.top = clamp(y, my) + "%";
}
function paintText(box, t) {
  const [, , w, h] = presets[s.ratio];
  const size = Math.min((t.size * 100) / Math.max(w, h * 0.75), (19 * h) / w);
  const spacing = (t.space * 100) / w;
  box.style.cssText = `font-family:${typefaces[t.font][1]};font-size:${size}cqw;letter-spacing:${spacing}cqw;padding-left:${spacing}cqw;color:${t.color};font-weight:${t.bold ? 750 : 400};font-style:${t.italic ? "italic" : "normal"};text-decoration:${t.underline ? "underline" : "none"};text-shadow:${t.shadow ? "0 .3cqw 1.2cqw #091b2c44" : "none"};-webkit-text-stroke:${t.stroke ? ".32cqw #202928" : "0"};text-align:${["left", "center", "right"][t.align]};background:${t.bg && t.text ? "#10182488" : "none"}`;
  box.innerHTML = (t.mountain && t.text ? icon("mountain-snow") : "") + esc(t.text);
  positionText(box, t.x, t.y);
}
function previewText(patch) {
  const t = currentText();
  const box = $(".text-box.selected");
  if (box && t) paintText(box, { ...t, text: $("#copy").value, ...patch });
}
function markSelection() {
  const t = currentText();
  for (const box of lettering.children) box.classList.toggle("selected", +box.dataset.id === t?.id);
  $("#quickText").hidden = !t;
}
function drawTexts() {
  lettering.replaceChildren();
  for (const t of s.texts) {
    if (t.hidden) continue;
    const box = document.createElement("div");
    box.className = "text-box";
    box.dataset.id = t.id;
    box.onpointerdown = (e) => startTextDrag(e, box, t.id);
    box.ondblclick = () => {
      selectLayer("text", t.id);
      $("#copy").select();
    };
    lettering.append(box);
    paintText(box, t);
  }
  markSelection();
}
function setGap(gap) {
  $("#pictures").style.gap = (gap / presets[s.ratio][2]) * 100 + "cqw";
}
function previewGap(input, commit = false) {
  const gap = Math.min(42, Math.max(0, Math.round(+input.value)));
  if (commit || input.id !== "gapNumber") $("#gapNumber").value = gap;
  $("#gapSlider").value = gap;
  setGap(gap);
  if (commit && gap !== s.gap) change({ gap }, false);
}
function gapControls() {
  return `<div class="gap-controls">
    <div class="row"><h3>拼图间距</h3><span class="grow"></span>
      <button class="link" onclick="if(s.gap) change({gap:0})">无缝</button>
      <label class="field"><input id="gapNumber" aria-label="拼图间距（像素）" type="number" min="0" max="42" value="${s.gap}" oninput="previewGap(this)" onchange="previewGap(this,true)"><small>px</small></label>
    </div>
    <input id="gapSlider" aria-label="拼图间距" class="full" type="range" min="0" max="42" value="${s.gap}" oninput="previewGap(this)" onchange="previewGap(this,true)">
  </div>`;
}
function draw() {
  const [platform, r, w, h] = presets[s.ratio];
  $("#ratio").innerHTML = `${platform} ${r} <small>${w} × ${h}</small> ${icon("chevron-down")}`;
  pictures.className = "photos l" + s.layout;
  setGap(s.gap);
  pictures.replaceChildren();
  s.photo.slice(0, counts[s.layout]).forEach((frame, i) => {
    const cell = document.createElement("div");
    cell.dataset.slot = i;
    cell.classList.toggle("selected", selection === "photo" && slot === i);
    cell.innerHTML = `<img draggable="false" alt="" src="${photos[frame.id]}">`;
    cell.onpointerdown = startPhotoDrag;
    cell.addEventListener("wheel", wheelPhoto, { passive: false });
    cell.ondragover = (e) => e.preventDefault();
    cell.ondrop = (e) => dropPhoto(e, i);
    paintPhoto(cell, frame);
    pictures.append(cell);
  });
  $("#shade").hidden = !s.shade;
  $("#crop").className = active(crop);
  const t = targetRatio()[1];
  $("#guide").style.cssText =
    `display:${crop ? "block" : "none"};inset:${Math.max(0, 50 - (50 * w) / h / t)}% ${Math.max(0, 50 - (50 * t * h) / w)}%;border:1px dashed white`;
  fit();
  drawTexts();
}
// A photo keeps its own framing. x/y describe the fraction of the cropped
// width/height on the left/top, so changing cell size never exposes a gap.
function paintPhoto(cell, frame) {
  cell.style.setProperty("--focus", `${100 * frame.x}% ${100 * frame.y}%`);
  cell.style.setProperty("--scale", frame.scale);
}
function framePhoto(cell, frame, scale, dx = 0, dy = 0, anchorX = 0.5, anchorY = 0.5) {
  const img = cell.querySelector("img");
  if (!img.naturalWidth) return frame;
  const { width, height } = cell.getBoundingClientRect();
  const fill = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  function axis(size, full, fraction, delta, anchor) {
    const overflow = full * scale - size;
    if (overflow < 0.01) return 0.5;
    const original = (full * frame.scale - size) * fraction + anchor * size;
    const offset = (original * scale) / frame.scale - anchor * size - delta;
    return Math.max(0, Math.min(1, offset / overflow));
  }
  return {
    id: frame.id,
    scale,
    x: axis(width, img.naturalWidth * fill, frame.x, dx, anchorX),
    y: axis(height, img.naturalHeight * fill, frame.y, dy, anchorY),
  };
}
function focusPhoto(cell) {
  const i = +cell.dataset.slot;
  if (selection === "photo" && slot === i) return;
  document.activeElement.blur();
  selection = "photo";
  slot = i;
  $("#pictures .selected")?.classList.remove("selected");
  cell.classList.add("selected");
  markSelection();
  showProps();
  props.scrollTop = 0;
  if ([2, 3, 5].includes(tab)) showLibrary();
}
function startPhotoDrag(e) {
  if (e.button !== 0 || !e.isPrimary) return;
  const cell = e.currentTarget;
  focusPhoto(cell);
  const index = slot,
    frame = s.photo[index];
  let moved = false,
    target = null,
    preview = frame;
  cell.setPointerCapture(e.pointerId);
  function move(a) {
    const dx = a.clientX - e.clientX,
      dy = a.clientY - e.clientY;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true;
    cell.classList.add("moving");
    // Pointer capture keeps events on the source. Hit-test beneath the lettering.
    const hit = document.elementsFromPoint(a.clientX, a.clientY).find((el) => el.parentElement === pictures);
    if (target !== hit) {
      target?.classList.remove("swap-target");
      target = hit;
      if (hit && hit !== cell) hit.classList.add("swap-target");
    }
    preview = hit === cell ? framePhoto(cell, frame, frame.scale, dx, dy) : frame;
    paintPhoto(cell, preview);
  }
  function finish(a) {
    const commit = a.type === "pointerup";
    if (commit) move(a);
    cell.onpointermove = cell.onpointerup = cell.onpointercancel = cell.onlostpointercapture = null;
    window.removeEventListener("blur", finish);
    cell.classList.remove("moving");
    target?.classList.remove("swap-target");
    if (!commit || !cell.isConnected) return paintPhoto(cell, frame);
    if (!moved) return selectLayer("photo", index);
    if (!target) return;
    if (target === cell) {
      if (Math.abs(frame.x - preview.x) + Math.abs(frame.y - preview.y) > 1e-6) {
        change({ photo: s.photo.with(index, preview) });
      } else if (frame.scale === 1) toast("这个方向已铺满，放大照片后可继续移动");
      return;
    }
    const photo = [...s.photo];
    slot = +target.dataset.slot;
    [photo[index], photo[slot]] = [photo[slot], photo[index]];
    change({ photo });
  }
  cell.onpointermove = move;
  cell.onpointerup = cell.onpointercancel = cell.onlostpointercapture = finish;
  window.addEventListener("blur", finish);
}
let lastWheel;
function zoomPhoto(scale, commit, wheel) {
  const cell = pictures.children[slot];
  const r = cell.getBoundingClientRect();
  const frame = framePhoto(
    cell,
    s.photo[slot],
    scale,
    0,
    0,
    wheel ? (wheel.clientX - r.left) / r.width : 0.5,
    wheel ? (wheel.clientY - r.top) / r.height : 0.5,
  );
  paintPhoto(cell, frame);
  $("#photoZoom").value = Math.round(frame.scale * 100);
  $("#photoPercent").textContent = Math.round(frame.scale * 100) + "%";
  if (!commit || frame.scale === s.photo[slot].scale) return;
  // Combine consecutive wheel events over the same photo into one undo step.
  const merge =
    wheel &&
    lastWheel?.snapshot === states[historyIndex] &&
    lastWheel.slot === slot &&
    wheel.timeStamp - lastWheel.time < 350;
  change({ photo: s.photo.with(slot, frame) }, false, merge);
  lastWheel = wheel ? { snapshot: states[historyIndex], slot, time: wheel.timeStamp } : null;
}
function wheelPhoto(e) {
  if (e.ctrlKey || e.metaKey || e.buttons || !e.deltaY) return;
  e.preventDefault();
  focusPhoto(e.currentTarget);
  const dy = e.deltaY * (e.deltaMode ? 16 : 1);
  const percent =
    Math.round(s.photo[slot].scale * 100) - Math.sign(dy) * Math.max(1, Math.round(Math.abs(dy) / 8));
  zoomPhoto(Math.max(100, Math.min(400, percent)) / 100, true, e);
}
function photoControls() {
  const percent = Math.round(s.photo[slot].scale * 100);
  const hint =
    counts[s.layout] > 1
      ? "格内拖动调整构图，滚轮缩放。<br>拖到另一格松手，交换两张照片。"
      : "拖动照片调整构图，滚轮缩放。";
  return `<div class="block photo-controls">
    <div class="row"><h3>照片缩放</h3><small id="photoPercent">${percent}%</small><span class="grow"></span>
      <button class="link" onclick="replacePhoto(s.photo[slot].id)">${icon("rotate-ccw")}重置构图</button>
    </div>
    <input id="photoZoom" aria-label="照片缩放" type="range" min="100" max="400" value="${percent}" oninput="zoomPhoto(value/100,false)" onchange="zoomPhoto(value/100,true)">
    <p class="hint">${hint}</p>
  </div>`;
}
function replacePhoto(i) {
  change({ photo: s.photo.with(slot, makePhoto(i)) });
}
function dropPhoto(e, i) {
  e.preventDefault();
  let id = e.dataTransfer.getData("photo");
  if (id !== "" && photos[+id]) {
    slot = i;
    replacePhoto(+id);
  }
}
function tiles(query = "") {
  return (
    order
      .filter((i) => names[i].includes(query))
      .map(
        (i) =>
          `<button draggable="true" ondragstart="event.dataTransfer.setData('photo',${i})" title="替换为${esc(names[i])}" class="tile ${i === s.photo[slot].id ? "active" : ""}" onclick="replacePhoto(${i})"><img src="${photos[i]}" draggable="false" alt="${esc(names[i])}">${i === s.photo[slot].id ? `<span class="tick">${icon("check")}</span>` : ""}</button>`,
      )
      .join("") || "<small>没有匹配的照片</small>"
  );
}
function filterGallery(q) {
  $("#grid").innerHTML = tiles(q);
}
$("#upload").onchange = (e) => {
  const files = [...e.target.files].filter((f) => f.type.startsWith("image/"));
  files.forEach((f) => {
    order.unshift(photos.length);
    names.push(f.name);
    photos.push(URL.createObjectURL(f));
  });
  if (files.length) {
    openTab(2);
    replacePhoto(order[0]);
    toast("仅在本次原型预览中可用");
  }
  e.target.value = "";
};
function sampleStyles() {
  return `<div class="grid styles">${styles.map(([name, f, c, b], i) => `<button class="styleSample" onclick="applyStyle(${i})" style="font-family:${typefaces[f][1]};font-weight:${b ? 750 : 400};color:${i === 2 ? c : "#242d3a"};background:${i === 2 ? "#252c37" : "#f3f5f8"}">${name}</button>`).join("")}</div>`;
}
function applyStyle(i) {
  const [, font, color, bold] = styles[i];
  if (!currentText()) return addText({ font, color, bold });
  updateText({ font, color, bold, hidden: false });
}
function fontList() {
  const t = currentText();
  if (!t) return '<p class="hint">先添加或选中一个文字框，再预览字体。</p>';
  return (
    `<div class="search"><span>${icon("search")}</span><input placeholder="搜索字体名称" oninput="document.querySelectorAll('.fontrow').forEach((b,i)=>b.style.display=typefaces[i][0].includes(value)?'':'none')"></div><h3 style="margin-bottom:12px">选中文字预览</h3>` +
    typefaces
      .map(
        ([name, f], i) =>
          `<button class="fontrow ${active(t.font === i)}" onclick="updateText({font:${i},hidden:false})" onmouseenter="previewText({font:${i}})" onmouseleave="previewText({})"><span style="font-family:${f}">${esc(t.text)}</span><small>${name}</small></button>`,
      )
      .join("")
  );
}
const addButton = `<button class="primary full" onclick="addText()">${icon("plus")}添加文字框</button>`;
function textRow(t) {
  return `<div class="layer-row ${active(t.id === currentText()?.id)}">
    <button onclick="selectLayer('text',${t.id})">${icon("type")}<span data-layer="${t.id}">${esc(t.text || "空文字框")}</span></button>
    <button title="${t.hidden ? "显示" : "隐藏"}文字框" onclick="updateText({hidden:${!t.hidden}},${t.id})">${icon(t.hidden ? "eye-off" : "eye")}</button>
    <button class="remove" title="删除文字框" onclick="deleteText(${t.id})">${icon("trash-2")}</button>
  </div>`;
}
function coverTitle(item) {
  return item.texts.find((t) => !t.hidden && t.text.trim());
}
function templateTile(item, i) {
  const t = coverTitle(item);
  return `<button class="tile template" onclick="useTemplate(${i})"><img alt="" src="${photos[item.photo[0].id]}">${t ? `<strong style="font-family:${typefaces[t.font][1]}">${esc(t.text)}</strong>` : ""}<em>${esc(item.name || "模板 " + String(i + 1).padStart(2, "0"))}</em></button>`;
}
function showLibrary() {
  $("nav").innerHTML =
    tools
      .map(
        ([name, i], n) =>
          `<button class="${active(tab === n && !body.classList.contains("no-left"))}" onclick="choose(${n})">${icon(i)}${name}</button>`,
      )
      .join("") + `<div class="grow"></div><button onclick="modal('about')">${icon("settings")}设置</button>`;
  let content = "";
  if (tab === 2)
    content = `<button class="primary full" onclick="$('#upload').click()">${icon("upload")} 导入照片</button><div class="search">${icon("search")}<input placeholder="搜索照片" oninput="filterGallery(this.value)"></div><div class="row filters"><h3>全部照片　<small>${photos.length}</small></h3><button title="倒序排列" onclick="order.reverse();showLibrary()">${icon("list-filter")}</button></div><div class="grid" id="grid">${tiles()}</div>`;
  if (tab === 1)
    content = `<div class="grid">${counts.map((n, i) => `<button class="layout l${i} ${active(i === s.layout)}" title="${gridNames[i]}" onclick="slot=0;change({layout:${i}})">${"<span></span>".repeat(n)}</button>`).join("")}</div>${gapControls()}`;
  if (tab === 0) content = `<div class="grid">${samples.map(templateTile).join("")}</div>`;
  if (tab === 3)
    content = `${addButton}<div class="tabs"><button class="${active(!mode)}" onclick="openTab(3,0)">字体</button><button class="${active(mode)}" onclick="openTab(3,1)">文字样式</button></div>${mode ? sampleStyles() : fontList()}`;
  if (tab === 4)
    content = `<button class="line full" onclick="change({shade:!s.shade})">${icon("sun")} ${s.shade ? "移除" : "添加"}渐变蒙版</button><p style="margin:20px 0 10px">文字装饰</p>${sampleStyles()}`;
  if (tab === 5)
    content =
      addButton +
      s.texts.slice().reverse().map(textRow).join("") +
      s.photo
        .slice(0, counts[s.layout])
        .map(
          (v, i) =>
            `<button class="fontrow" onclick="selectLayer('photo',${i})"><img width="48" height="34" src="${photos[v.id]}"> 图片 ${i + 1}</button>`,
        )
        .join("");
  library.innerHTML = label(tools[tab][0]) + content;
}
function useTemplate(i) {
  slot = 0;
  const item = structuredClone(samples[i]);
  textId = item.texts.find((t) => !t.hidden)?.id;
  selection = textId ? "text" : "none";
  change({ ...item, photo: [...item.photo, ...order.map(makePhoto)].slice(0, 4) });
}
function effect(name, k) {
  const global = k === "shade";
  const enabled = !!(global ? s : currentText())[k];
  return `<div class="row effect">${name}<button aria-label="${name}" role="switch" aria-checked="${enabled}" class="switch ${active(enabled)}" onclick="${global ? "change" : "updateText"}({${k}:${!enabled}})"></button></div>`;
}
function showProps() {
  if (selection === "photo") {
    props.innerHTML =
      label("图片属性", "right") +
      `<div class="block"><img class="full" style="border-radius:7px;max-height:210px;object-fit:cover" src="${photos[s.photo[slot].id]}"></div>${photoControls()}<div class="block"><button class="line" onclick="openTab(2)">${icon("replace")}从图库替换</button><button class="line" onclick="openTab(1)">更换布局</button>${effect("渐变蒙版", "shade")}${addButton}</div>`;
    return;
  }
  const t = currentText();
  if (!t) {
    props.innerHTML =
      label("文字", "right") +
      `<div class="block">${addButton}<p class="hint">${s.texts.length ? "点击画布上的文字或在图层中选中一个文字框。" : "画布上没有文字，可以直接保留纯图片。"}</p></div>`;
    return;
  }
  props.innerHTML =
    label(
      "文字属性",
      "right",
      `<button class="link add-text" onclick="addText()">${icon("plus")}添加文字框</button>`,
    ) +
    `<div class="block"><div class="row text-actions"><h3>内容</h3><span class="grow"></span><button onclick="duplicateText()">${icon("copy")}复制</button><button class="remove" onclick="deleteText()">${icon("trash-2")}删除</button></div>
    <textarea id="copy" rows="2" placeholder="输入文字" aria-label="文字内容" class="full" oninput="liveCopy(value)" onchange="finishCopy(this)"></textarea>
    ${t.hidden ? '<button class="line" onclick="updateText({hidden:false})">已隐藏 · 显示文字框</button>' : ""}</div>
 <div class="block"><div class="row"><h3>字体</h3><span class="grow"></span><button class="link" onclick="openTab(3,1)">文字样式 ${icon("chevron-right")}</button></div>
 <button class="field" onclick="openTab(3)">${typefaces[t.font][0]}${icon("chevron-down")}</button>
 <div class="duo"><select aria-label="字重" onchange="updateText({bold:value==='bold'})"><option>常规</option><option value="bold" ${t.bold ? "selected" : ""}>加粗</option></select><label class="field">${icon("type")}<input type="number" aria-label="字号" value="${t.size}" min="12" max="300" onchange="updateText({size:Math.max(12,Math.min(+value,300))})"></label></div>
 <div class="seg">${["bold", "italic", "underline"].map((k, i) => `<button title="${["加粗", "斜体", "下划线"][i]}" class="${active(t[k])}" onclick="updateText({${k}:${!t[k]}})">${icon(k)}</button>`).join("")}<i></i>${["align-left", "align-center", "align-right"].map((k, i) => `<button title="${["左对齐", "居中", "右对齐"][i]}" class="${active(t.align === i)}" onclick="updateText({align:${i},x:${[30, 50, 70][i]}})">${icon(k)}</button>`).join("")}</div>
 <div class="row"><span class="label">字间距</span><input style="width:55%;margin-left:auto;height:22px" type="range" min="0" max="40" value="${t.space}" oninput="previewText({space:+value})" onchange="updateText({space:+value})"><small>${t.space}</small></div></div>
 <div class="block"><h3>文字颜色</h3><label class="field"><input type="color" value="${t.color}" oninput="previewText({color:value})" onchange="updateText({color:value})">${t.color.toUpperCase()} <span class="grow"></span><small>100%</small></label>
 <div class="row" style="justify-content:space-between">${["#ffffff", "#18212c", "#ffda55", "#ff775c", "#71cbac", "#598eff", "#a78bf6"].map((c) => `<button title="${c}" class="swatch ${active(c === t.color)}" style="background:${c}" onclick="updateText({color:'${c}'})"></button>`).join("")}</div></div>
 <div class="block"><h3>文字效果</h3>${effect("描边", "stroke")}${effect("阴影", "shadow")}${effect("背景", "bg")}</div>`;
  $("#copy").value = t.text;
}
function liveCopy(text) {
  previewText({});
  document.querySelectorAll(".fontrow span").forEach((el) => (el.textContent = text));
  const row = $(`[data-layer="${textId}"]`);
  if (row) row.textContent = text || "空文字框";
}
function render() {
  draw();
  showLibrary();
  showProps();
  $("#undo").disabled = !historyIndex;
  $("#redo").disabled = historyIndex === states.length - 1;
}
function modal(type) {
  const name = esc(coverTitle(s)?.text.split("\n")[0] || "未命名封面");
  const [, , w, h] = presets[s.ratio];
  let head = "",
    html = "";
  if (type === "ratio") {
    head = "画布尺寸";
    html = ["小红书", "抖音", "B 站", "视频号", "通用"]
      .map(
        (p) =>
          `<h3 style="margin:15px 0 6px">${p}</h3><div class="row" style="flex-wrap:wrap">${presets.map(([name, r], i) => (name === p ? `<button class="line ${active(i === s.ratio)}" onclick="dialog.close();resetZoom();change({ratio:${i}})">${r}</button>` : "")).join("")}</div>`,
      )
      .join("");
  } else if (type === "about" || type === "file") {
    head = "原型工作区";
    html = `<p>这是本地交互预览，不连接任何后端。照片与修改只在当前页面中使用，刷新后重置。导出面板仅演示参数。</p><div class="row"><button class="line" onclick="dialog.close();$('#upload').click()">导入照片</button><button class="line" onclick="dialog.close();openTab(0)">查看模板</button></div>`;
  } else if (type === "save") {
    head = "存为模板";
    html = `<p>当前页面内可复用，刷新后清空。</p><label>模板名称<input id="tplName" class="full" style="margin-block:9px" value="${name}"></label><p>可替换字段：${s.texts.length} 个文字框、${counts[s.layout]} 张照片</p><button class="full primary" onclick="saveDemo()">保存到演示模板</button>`;
  } else {
    head = "导出图片";
    html = `<p>原型仅预览导出设置，不会写入文件。</p><div class="row">文件名<input style="flex:1" value="${name}"></div><div class="row">图片格式<select style="flex:1"><option>JPG</option><option>PNG</option><option>WebP</option></select></div><div class="row">分辨率<select style="flex:1">${["标准", "高清", "超高清"].map((t, i) => `<option>${t} · ${w * (i + 1)} × ${h * (i + 1)}</option>`).join("")}</select></div><button class="primary full" onclick="dialog.close()">完成预览</button>`;
  }
  dialog.innerHTML = `<div class="head"><h2>${head}</h2><button aria-label="关闭" onclick="dialog.close()">${icon("x")}</button></div>${html}`;
  dialog.showModal();
}
function saveDemo() {
  samples.unshift({ ...structuredClone(s), name: $("#tplName").value });
  dialog.close();
  openTab(0);
  toast("已添加到本次预览的模板列表");
}
function startTextDrag(e, box, id) {
  if (e.button !== 0) return;
  document.activeElement.blur();
  selection = "text";
  textId = id;
  $("#pictures .selected")?.classList.remove("selected");
  markSelection();
  showProps();
  props.scrollTop = 0;
  if (tab === 3 || tab === 5) showLibrary();
  const x = parseFloat(box.style.left),
    y = parseFloat(box.style.top);
  const r = cover.getBoundingClientRect();
  box.setPointerCapture(e.pointerId);
  let moved = false;
  box.onpointermove = (a) => {
    const dx = a.clientX - e.clientX,
      dy = a.clientY - e.clientY;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
    moved = true;
    positionText(box, x + (100 * dx) / r.width, y + (100 * dy) / r.height);
  };
  box.onpointerup = box.onpointercancel = () => {
    box.onpointermove = null;
    if (moved) updateText({ x: parseFloat(box.style.left), y: parseFloat(box.style.top) });
  };
}
function variant(d = 0) {
  const url = new URL(location.href);
  let i = ["A", "B", "C"].indexOf(url.searchParams.get("variant"));
  i = (Math.max(0, i) + d + 3) % 3;
  const v = "ABC"[i];
  body.dataset.v = v;
  body.className = i === 2 ? "no-left no-right" : "";
  $("#switcher span").textContent = v + " · " + ["双侧面板", "底部胶片栏", "专注画布"][i];
  if (d) {
    url.searchParams.set("variant", v);
    try {
      history.replaceState(null, "", url);
    } catch {
      location.href = url.href;
    }
  }
  render();
}
addEventListener("keydown", (e) => {
  if (dialog.open || e.target.closest("input,select,textarea,[contenteditable]")) return;
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) variant(e.key === "ArrowRight" ? 1 : -1);
});
variant();

// Let a photo drop reach its grid cell even beneath the cover lettering.
library.addEventListener("pointerdown", (event) => {
  if (event.target.closest('[draggable="true"]')) cover.classList.add("dropping");
});
for (const event of ["pointerup", "drop", "dragend", "blur"]) {
  window.addEventListener(event, () => cover.classList.remove("dropping"));
}
