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
  ["日杂排版", "journal"],
];
const { typefaces, presets, dimensions, counts, gridNames } = Maker;
const photos = Object.create(null),
  thumbnails = Object.create(null),
  names = Object.create(null);
let order = [],
  samples = [],
  favorites = new Set();
let nextTextId = 1;
function makeText(text, options = {}) {
  return {
    text,
    font: 0,
    size: 88,
    color:
      s.photo.slice(0, counts[s.layout]).some((f) => f.id) || s.background !== "#ffffff"
        ? "#ffffff"
        : "#18212c",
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
function blank() {
  return {
    schemaVersion: 1,
    texts: [],
    layout: 0,
    gap: 0,
    margin: 0,
    radius: 0,
    background: "#ffffff",
    photo: [makePhoto(null)],
    ratio: 0,
    custom: null,
    shade: false,
  };
}
let s = blank();
let tab = 2,
  mode = 0,
  selection = "none",
  textId = null,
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
  if (s.paper === undefined) delete s.paper;
  if (!merge) historyIndex++;
  states.splice(historyIndex);
  states.push(structuredClone(s));
  if (states.length > 100) {
    states.shift();
    historyIndex--;
  }
  persist();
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
  if (patch.color && patch.autoInk == null) patch = { ...patch, autoInk: false };
  change({ texts: s.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)) }, redraw);
}
function addText(options = {}) {
  if (s.texts.length >= 200) return toast("最多支持 200 个文字框");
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
  $("#copy")?.select();
}
function duplicateText() {
  addText({ ...currentText(), group: undefined, magazine: undefined });
}
function deleteText(id = textId) {
  if (textId === id) {
    textId = null;
    if (selection === "text" || selection === "group") selection = "none";
  }
  change({ texts: s.texts.filter((t) => t.id !== id) });
}
function finishCopy(el) {
  el.editing = false;
  if (currentText() && el.value !== currentText().text) updateText({ text: el.value }, textId, false);
}
function historyMove(delta) {
  s = structuredClone(states[(historyIndex += delta)]);
  slot = 0;
  persist();
  if (selection === "text" && !currentText()) selection = "none";
  if (selection === "group" && !activeGroup()) selection = "none";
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
    if (!currentText() || currentText().shape != null) {
      textId = s.texts.find((t) => !t.hidden && t.shape == null)?.id;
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
  if (key === "text" || key === "group") textId = i;
  else slot = i;
  props.scrollTop = 0;
  render();
}
function fit() {
  const [, , w, h] = dimensions(s),
    factor = Math.min((stage.clientWidth - 64) / w, (stage.clientHeight - 68) / h) * zoom;
  cover.style.width = w * factor + "px";
  cover.style.height = h * factor + "px";
  $("#percent").textContent = Math.round(factor * 100) + "%";
  paintLabels();
}
// Keep an in-progress edit visible when a web font finishes loading mid-drag.
let textPreview = {},
  cancelTextDrag;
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
  const requested = $("#cropTarget").value;
  if (requested) {
    const [w, h] = requested.split(":");
    return [requested, w / h];
  }
  const r = dimensions(s)[1];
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
function paintLabels() {
  const doc = {
    ...s,
    texts: groupPreview ?? s.texts.map((t) => (t.id === textId ? { ...t, ...textPreview } : t)),
  };
  if (!cover.clientWidth) return;
  const bounds = Maker.preview(
    $("#ink"),
    doc,
    cover.clientWidth * Math.min(devicePixelRatio, 2),
    sceneImages(),
  );
  for (const b of bounds) {
    const box = lettering.querySelector(`[data-id="${b.id}"]`);
    if (!box) continue;
    const t = doc.texts.find((t) => t.id === b.id);
    Object.assign(box.style, {
      left: `${b.x}%`,
      top: `${b.y}%`,
      width: `${b.width}%`,
      height: `${b.height}%`,
      transform: `translate(-50%,-50%) rotate(${t.angle || 0}deg)`,
    });
    box.dataset.ink = b.color;
    if (b.id === currentText()?.id && $("#autoColor")) {
      $("#autoColor").textContent = b.color.toUpperCase();
      if (t.autoInk) $("#autoColor").previousElementSibling.value = b.color;
    }
    box.style.pointerEvents = t.text || b.id === textId ? "auto" : "none";
  }
}
function previewText(patch) {
  textPreview = patch.color ? { ...patch, autoInk: false } : patch;
  if (currentText()) paintLabels();
}
function previewSize(input, commit = false) {
  const t = currentText();
  const size = input.value === "" ? t.size : Math.max(12, Math.min(300, Math.round(input.valueAsNumber)));
  if (commit || input.type === "range") $("#sizeNumber").value = size;
  $("#sizeSlider").value = size;
  if (commit && size !== t.size) updateText({ size }, t.id, false);
  previewText(commit ? {} : { size });
}
function markSelection() {
  const t = currentText();
  const ids = new Set(members().map((m) => m.id));
  for (const box of lettering.children) {
    box.classList.toggle("selected", +box.dataset.id === t?.id);
    box.classList.toggle("group-selected", ids.has(+box.dataset.id));
  }
  $("#quickText").hidden = !t;
}
function drawTexts() {
  cancelTextDrag?.();
  lettering.replaceChildren();
  for (const t of s.texts) {
    if (t.hidden) continue;
    const box = document.createElement("div");
    box.className = "text-box";
    box.dataset.id = t.id;
    box.onpointerdown = (e) => startTextDrag(e, box, t.id);
    box.ondblclick = () => {
      selectLayer("text", t.id);
      $("#copy")?.select();
    };
    lettering.append(box);
    box.setAttribute("aria-label", t.text);
  }
  markSelection();
  paintLabels();
  Maker.loadFonts(s)
    .then(() => paintLabels())
    .catch((e) => toast(e.message));
}
function setGap(gap) {
  pictures.style.background = s.background;
  const [, , w, h] = dimensions(s);
  Maker.cells({ ...s, gap }).forEach((rect, i) => {
    const cell = pictures.children[i];
    if (!cell) return;
    Object.assign(cell.style, {
      left: (rect.x / w) * 100 + "%",
      top: (rect.y / h) * 100 + "%",
      width: (rect.w / w) * 100 + "%",
      height: (rect.h / h) * 100 + "%",
      borderRadius: (s.radius / w) * 100 + "cqw",
    });
  });
}
function previewGap(input, commit = false) {
  const gap = Math.min(100, Math.max(0, Math.round(+input.value)));
  if (commit || input.id !== "gapNumber") $("#gapNumber").value = gap;
  $("#gapSlider").value = gap;
  setGap(gap);
  if (commit && gap !== s.gap) change({ gap }, false);
}
function gapControls() {
  return `<div class="gap-controls">
    <div class="row"><h3>拼图间距</h3><span class="grow"></span>
      <button class="link" onclick="if(s.gap) change({gap:0})">无缝</button>
      <label class="field"><input id="gapNumber" aria-label="拼图间距（像素）" type="number" min="0" max="100" value="${s.gap}" oninput="previewGap(this)" onchange="previewGap(this,true)"><small>px</small></label>
    </div>
    <input id="gapSlider" aria-label="拼图间距" class="full" type="range" min="0" max="100" value="${s.gap}" oninput="previewGap(this)" onchange="previewGap(this,true)">
  </div>`;
}
function draw() {
  const [platform, r, w, h] = dimensions(s);
  $("#ratio").innerHTML = `${platform} ${r} <small>${w} × ${h}</small> ${icon("chevron-down")}`;
  pictures.className = "photos l" + s.layout;

  pictures.replaceChildren();
  s.photo.slice(0, counts[s.layout]).forEach((frame, i) => {
    const cell = document.createElement("div");
    cell.dataset.slot = i;
    cell.classList.toggle("selected", selection === "photo" && slot === i);
    if (frame.id && photos[frame.id]) {
      cell.innerHTML = `<img draggable="false" alt="" src="${photos[frame.id]}">`;
      cell.querySelector("img").onload = () => {
        if (cell.isConnected && s.texts.some((t) => t.autoInk)) paintLabels();
      };
      cell.onpointerdown = startPhotoDrag;
      cell.addEventListener("wheel", wheelPhoto, { passive: false });
    } else {
      cell.classList.add("empty");
      if (s.texts.some((t) => !t.hidden && t.text)) cell.classList.add("quiet");
      cell.innerHTML = `<button class="placeholder">${icon("images")}<strong>${frame.id ? "照片缺失，点击替换" : counts[s.layout] === 1 ? (order.length ? "点击选择图库照片" : "拖入照片，或点击导入") : "添加照片"}</strong>${counts[s.layout] === 1 ? "<small>支持 JPG、PNG、WebP</small>" : ""}</button>`;
      cell.onclick = () => {
        slot = i;
        selection = "photo";
        openTab(2);
        if (!order.length) $("#upload").click();
      };
    }
    cell.ondragover = (e) => e.preventDefault();
    cell.ondrop = (e) => dropPhoto(e, i);
    paintPhoto(cell, frame);
    pictures.append(cell);
  });
  setGap(s.gap);
  $("#shade").hidden = !s.shade;
  $("#crop").className = active(crop);
  const t = targetRatio()[1];
  $("#crop span").textContent = crop ? `参考 ${targetRatio()[0]}` : "裁切预览";
  $("#guide").style.cssText =
    `display:${crop ? "block" : "none"};inset:${Math.max(0, 50 - (50 * w) / h / t)}% ${Math.max(0, 50 - (50 * t * h) / w)}%;border:1px dashed white`;
  fit();
  drawTexts();
}
// A photo keeps its own framing. x/y describe the fraction of the cropped
// width/height on the left/top, so changing cell size never exposes a gap.
function paintPhoto(cell, frame) {
  cell.style.setProperty("--position", `${100 * (frame.flip ? 1 - frame.x : frame.x)}% ${100 * frame.y}%`);
  cell.style.setProperty("--shift", frame.flip ? `${(2 * frame.x - 1) * 100}%` : "0px");
  cell.style.setProperty("--scale", frame.scale);
  cell.style.setProperty("--flip", frame.flip ? -1 : 1);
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
    ...frame,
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
  if ([2, 3, 5, 6].includes(tab)) showLibrary();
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
  if (s.texts.some((t) => t.autoInk)) paintLabels();
  if (tab === 6 && mode < 2) previewIssues();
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
      <button class="link" onclick="change({photo:s.photo.with(slot,makePhoto(s.photo[slot].id))})">${icon("rotate-ccw")}重置构图</button>
    </div>
    <input id="photoZoom" aria-label="照片缩放" type="range" min="100" max="400" value="${percent}" oninput="zoomPhoto(value/100,false)" onchange="zoomPhoto(value/100,true)">
    <p class="hint">${hint}</p>
  </div>`;
}
// Only request the large Chinese web fonts as their samples come into view.
const fontPreviews = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || !target.isConnected) continue;
      target.style.fontFamily = target.dataset.face;
      fontPreviews.unobserve(target);
    }
  },
  { root: library, rootMargin: "64px 0px" },
);
function fontList() {
  const t = currentText();
  if (!t || t.shape != null) return '<p class="hint">先添加或选中一个文字框，再预览字体。</p>';
  return (
    `<div class="search"><span>${icon("search")}</span><input placeholder="搜索字体名称" oninput="document.querySelectorAll('.fontrow').forEach((b,i)=>b.style.display=typefaces[i][0].includes(value)?'':'none')"></div><h3 style="margin-bottom:12px">选中文字预览</h3>` +
    typefaces
      .map(
        ([name, f], i) =>
          `<button class="fontrow ${active(t.font === i)}" onclick="updateText({font:${i},hidden:false})" onmouseenter="previewText({font:${i}})" onmouseleave="previewText({})"><span data-face="${f}">${esc(t.text)}</span><small>${name}</small></button>`,
      )
      .join("")
  );
}
const addButton = `<button class="primary full" onclick="addText()">${icon("plus")}添加文字框</button>`;
function textRow(t) {
  return `<div class="layer-row ${active(t.id === currentText()?.id)}">
    ${t.group ? `<button title="选择组合" onclick="selectLayer('group',${t.id})">${icon("layers")}</button>` : `<input aria-label="勾选图层 ${t.id}" data-join="${t.id}" type="checkbox">`}
    <button onclick="selectLayer('text',${t.id})">${icon(t.shape == null ? "type" : "shapes")}<span data-layer="${t.id}">${esc(t.text || "空文字框")}</span></button>
    <button title="上移一层" onclick="moveLayer(${t.id},1)" ${s.texts.at(-1) === t ? "disabled" : ""}>↑</button><button title="下移一层" onclick="moveLayer(${t.id},-1)" ${s.texts[0] === t ? "disabled" : ""}>↓</button>
    <button title="${t.hidden ? "显示" : "隐藏"}文字框" onclick="updateText({hidden:${!t.hidden}},${t.id})">${icon(t.hidden ? "eye-off" : "eye")}</button>
    <button class="remove" title="删除文字框" onclick="deleteText(${t.id})">${icon("trash-2")}</button>
  </div>`;
}
function coverTitle(item) {
  return item.texts.find((t) => !t.hidden && t.shape == null && t.text.trim());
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
  if (tab === 2) content = galleryPanel();
  if (tab === 1) content = layoutPanel();
  if (tab === 0) content = templatePanel();
  if (tab === 3)
    content = `${addButton}<div class="tabs"><button class="${active(!mode)}" onclick="openTab(3,0)">字体</button><button class="${active(mode)}" onclick="openTab(3,1)">文字样式</button></div>${mode ? sampleStyles() : fontList()}`;
  if (tab === 4)
    content =
      shapePanel() +
      `<button class="line full" onclick="change({shade:!s.shade})">${icon("sun")} ${s.shade ? "移除" : "添加"}渐变蒙版</button>`;
  if (tab === 6) content = issuePanel();
  if (tab === 5)
    content =
      addButton +
      `<button class="line full join" onclick="groupLayers()">组合勾选的图层</button>` +
      s.texts.slice().reverse().map(textRow).join("") +
      s.photo
        .slice(0, counts[s.layout])
        .map(
          (v, i) =>
            `<button class="fontrow" onclick="selectLayer('photo',${i})">${v.id ? `<img width="48" height="34" src="${thumbnails[v.id]}">` : icon("images")} 图片 ${i + 1}</button>`,
        )
        .join("");
  fontPreviews.disconnect();
  library.innerHTML = label(tools[tab][0]) + content;
  library.querySelectorAll("[data-face]").forEach((el) => {
    // Don't flash the fallback face on every selection or edit.
    if (document.fonts.check(`23px ${el.dataset.face}`)) el.style.fontFamily = el.dataset.face;
    else fontPreviews.observe(el);
  });
}
function effect(name, k) {
  const global = k === "shade";
  const enabled = !!(global ? s : currentText())[k];
  return `<div class="row effect">${name}<button aria-label="${name}" role="switch" aria-checked="${enabled}" class="switch ${active(enabled)}" onclick="${global ? "change" : "updateText"}({${k}:${!enabled}})"></button></div>`;
}
function showProps() {
  if (activeGroup()) {
    props.innerHTML = groupProps();
    return;
  }
  if (selection === "photo" && s.photo[slot]?.id) {
    props.innerHTML =
      label("图片属性", "right") +
      `<div class="block"><img class="full" style="border-radius:7px;max-height:210px;object-fit:cover" src="${photos[s.photo[slot].id]}"></div>${photoControls()}<div class="block"><button class="line" onclick="openTab(2)">${icon("replace")}从图库替换</button><button class="line" onclick="openTab(1)">更换布局</button><button class="line" onclick="flipPhoto()">水平翻转</button><button class="line remove" onclick="clearPhoto()">移除照片</button>${effect("渐变蒙版", "shade")}${addButton}</div>`;
    return;
  }
  const t = currentText();
  if (t?.shape != null) {
    props.innerHTML = shapeProperties(t);
    return;
  }
  if (!t) {
    props.innerHTML =
      label("画布属性", "right") +
      `<div class="block"><h3>画布尺寸</h3><button class="field" onclick="modal('ratio')">${dimensions(s).slice(2).join(" × ")} px ${icon("chevron-down")}</button></div><div class="block"><h3>拼图布局</h3><button class="field" onclick="openTab(1)">${gridNames[s.layout]} ${icon("chevron-right")}</button>${backgroundControl()}${effect("渐变蒙版", "shade")}</div>${paperControl()}<div class="block">${addButton}<p class="hint">${s.texts.length ? "选中文字可调整字体、颜色和效果。" : "可添加多个标题、说明或角标，也可以只保留照片。"}</p></div>`;
    return;
  }
  const shownColor = t.autoInk
    ? lettering.querySelector(`[data-id="${t.id}"]`)?.dataset.ink || t.color
    : t.color;
  props.innerHTML =
    label(
      "文字属性",
      "right",
      `<button class="link add-text" onclick="addText()">${icon("plus")}添加文字框</button>`,
    ) +
    `<div class="block"><div class="row text-actions"><h3>内容</h3><span class="grow"></span><button onclick="duplicateText()">${icon("copy")}复制</button><button class="remove" onclick="deleteText()">${icon("trash-2")}删除</button></div>
    ${groupLink(t)}<textarea id="copy" maxlength="2000" rows="2" placeholder="输入文字" aria-label="文字内容" class="full" oninput="liveCopy(value)" onchange="finishCopy(this)"></textarea>
    ${t.hidden ? '<button class="line" onclick="updateText({hidden:false})">已隐藏 · 显示文字框</button>' : ""}</div>
 <div class="block"><div class="row"><h3>字体</h3><span class="grow"></span><button class="link" onclick="openTab(3,1)">文字样式 ${icon("chevron-right")}</button></div>
 <button class="field" onclick="openTab(3)">${typefaces[t.font][0]}${icon("chevron-down")}</button>
 <div class="duo"><select aria-label="字重" onchange="updateText({bold:value==='bold'})"><option>常规</option><option value="bold" ${t.bold ? "selected" : ""}>加粗</option></select><label class="field">${icon("type")}<input id="sizeNumber" type="number" aria-label="字号" value="${t.size}" min="12" max="300" oninput="previewSize(this)" onchange="previewSize(this,true)"></label></div>
 <label class="row"><span class="label">字号</span><input id="sizeSlider" aria-label="字号滑杆" type="range" min="12" max="300" step="1" value="${t.size}" oninput="previewSize(this)" onchange="previewSize(this,true)"></label>
 <div class="seg">${["bold", "italic", "underline"].map((k, i) => `<button title="${["加粗", "斜体", "下划线"][i]}" class="${active(t[k])}" onclick="updateText({${k}:${!t[k]}})">${icon(k)}</button>`).join("")}<i></i>${["align-left", "align-center", "align-right"].map((k, i) => `<button title="${(t.vertical ? ["顶端对齐", "垂直居中", "底端对齐"] : ["左对齐", "居中", "右对齐"])[i]}" class="${active(t.align === i)}" style="${t.vertical ? "transform:rotate(90deg)" : ""}" onclick="updateText({align:${i}${t.vertical ? "" : `,x:${[30, 50, 70][i]}`}})">${icon(k)}</button>`).join("")}</div>
 <div class="row"><span class="label">字间距</span><input style="width:55%;margin-left:auto;height:22px" type="range" min="0" max="40" value="${t.space}" oninput="previewText({space:+value})" onchange="updateText({space:+value})"><small>${t.space}</small></div></div>
 <div class="block"><h3>文字颜色</h3>${effect("自动适配明暗", "autoInk")}<label class="field"><input type="color" value="${shownColor}" oninput="previewText({color:value})" onchange="updateText({color:value})"><span id="autoColor">${shownColor.toUpperCase()}</span> <span class="grow"></span><small>${Math.round((t.opacity ?? 1) * 100)}%</small></label><label class="row">不透明度<input aria-label="不透明度" type="range" min="0" max="1" step=".01" value="${t.opacity ?? 1}" oninput="previewText({opacity:+value})" onchange="updateText({opacity:+value})"></label>
 <div class="row" style="justify-content:space-between">${["#ffffff", "#18212c", "#ffda55", "#ff775c", "#71cbac", "#598eff", "#a78bf6"].map((c) => `<button title="${c}" class="swatch ${active(!t.autoInk && c === t.color)}" style="background:${c}" onclick="updateText({color:'${c}'})"></button>`).join("")}</div></div>
 <div class="block"><h3>文字效果</h3>${effect("描边", "stroke")}${effect("阴影", "shadow")}${effect("背景", "bg")}${effect("渐变", "gradient")}${effect("空心", "hollow")}${effect("发光", "glow")}${effect("立体", "depth")}${effect("荧光笔", "highlight")}${effect("竖排", "vertical")}${columnControls(t)}
${t.vertical ? "" : `<label class="row">行高<input type="range" min="1" max="2" step="0.05" value="${t.leading || 1.25}" oninput="previewText({leading:+value})" onchange="updateText({leading:+value})"></label>`}
<label class="row">旋转<input type="range" min="-180" max="180" value="${t.angle || 0}" oninput="previewText({angle:+value})" onchange="updateText({angle:+value})">${t.angle || 0}°</label></div>`;
  $("#copy").value = t.text;
}
function liveCopy(text) {
  const merge = $("#copy").editing && historyIndex > 0;
  change({ texts: s.texts.map((t) => (t.id === textId ? { ...t, text } : t)) }, false, merge);
  $("#copy").editing = true;
  previewText({ text });
  document.querySelectorAll(".fontrow span").forEach((el) => (el.textContent = text));
  const row = $(`[data-layer="${textId}"]`);
  if (row) row.textContent = text || "空文字框";
}
function render() {
  groupPreview = null;
  textPreview = {};
  draw();
  showLibrary();
  showProps();
  $("#undo").disabled = !historyIndex;
  $("#redo").disabled = historyIndex === states.length - 1;
}
function startTextDrag(e, box, id) {
  if (e.button !== 0 || !e.isPrimary) return;
  document.activeElement.blur();
  if (!box.isConnected) return;
  cancelTextDrag?.();
  textPreview = {};
  const grouped = !!s.texts.find((t) => t.id === id)?.group && currentText()?.id !== id;
  selection = grouped ? "group" : "text";
  textId = id;
  $("#pictures .selected")?.classList.remove("selected");
  markSelection();
  showProps();
  props.scrollTop = 0;
  if (tab === 3 || tab === 5 || tab === 6) showLibrary();
  const drag = grouped ? groupDrag() : null;
  const [x, y] = drag ? [drag.x, drag.y] : [parseFloat(box.style.left), parseFloat(box.style.top)];
  const guides = $("#centerGuides");
  const r = cover.getBoundingClientRect();
  box.setPointerCapture(e.pointerId);
  let moved = false;
  // Measure the magnet in screen pixels, independent of zoom and aspect ratio.
  function snap(v, length) {
    return (Math.abs(v - 50) * length) / 100 <= 6 ? 50 : v;
  }
  function move(a) {
    const dx = a.clientX - e.clientX,
      dy = a.clientY - e.clientY;
    if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
    moved = true;
    let left = snap(x + (100 * dx) / r.width, r.width),
      top = snap(y + (100 * dy) / r.height, r.height);
    if (drag) [left, top] = drag.move(left, top);
    else previewText({ x: left, y: top });
    guides.hidden = false;
    guides.classList.toggle("snap-x", left === 50);
    guides.classList.toggle("snap-y", top === 50);
  }
  function finish(a) {
    const commit = a?.type === "pointerup" && box.isConnected;
    if (commit) move(a);
    box.onpointermove = box.onpointerup = box.onpointercancel = box.onlostpointercapture = null;
    window.removeEventListener("blur", finish);
    cancelTextDrag = null;
    guides.hidden = true;
    guides.className = "";
    textPreview = {};
    if (!moved) return;
    if (grouped) {
      const texts = groupPreview;
      groupPreview = null;
      if (commit && texts) change({ texts });
      else paintLabels();
      return;
    }
    const left = parseFloat(box.style.left),
      top = parseFloat(box.style.top);
    if (commit && (left !== x || top !== y)) updateText({ x: left, y: top }, id);
    else paintLabels();
  }
  cancelTextDrag = finish;
  box.onpointermove = move;
  box.onpointerup = box.onpointercancel = box.onlostpointercapture = finish;
  window.addEventListener("blur", finish);
}
// Let a photo drop reach its grid cell even beneath the cover lettering.
library.addEventListener("pointerdown", (event) => {
  if (event.target.closest('[draggable="true"]')) cover.classList.add("dropping");
});
for (const event of ["pointerup", "drop", "dragend", "blur"]) {
  window.addEventListener(event, () => cover.classList.remove("dropping"));
}
