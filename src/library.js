// Only revisioned JSON and original blobs go into storage, never transient URLs or selections.
const pendingAssets = new Map(),
  removedAssets = new Set();
let revision,
  directory,
  folderRevision,
  previousDirectory,
  dirty = false,
  saving = false,
  saveTimer,
  saveFailure;
let filter = "",
  starredOnly = false;
function status(message, mode = "") {
  const el = $("#status");
  el.textContent = message;
  el.dataset.mode = mode;
}
function snapshot() {
  return {
    schemaVersion: 1,
    revision: crypto.randomUUID(),
    ...(cloud ? { pending: true } : {}),
    ...(currentProject ? { active: currentProject.id } : {}),
    projects: structuredClone(projects),
    current: structuredClone(s),
    templates: structuredClone(samples),
    gallery: [...order, ...hiddenAssets].map((id) => ({
      id,
      name: names[id],
      ...(cloud && !favorites.has(id) ? {} : { favorite: favorites.has(id) }),
      ...(hiddenAssets.has(id) ? { removed: true } : {}),
      ...(thumbIds.has(id) ? { thumb: thumbIds.get(id) } : {}),
    })),
  };
}
function persist(capture = true) {
  if (capture) captureProject();
  tidyAssets();
  dirty = true;
  status("正在保存…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 140);
}
async function flush() {
  if (saving || !dirty) return;
  saving = true;
  saveFailure = null;
  try {
    while (dirty) {
      const data = snapshot(),
        added = new Map(pendingAssets),
        removed = [...removedAssets];
      dirty = false;
      await Maker.commit(data, added, removed, revision, cloud ? baseState : undefined);
      revision = data.revision;
      for (const [id, value] of added) if (pendingAssets.get(id) === value) pendingAssets.delete(id);
      for (const id of removed) removedAssets.delete(id);
      if (cloud) {
        queueSync();
        continue;
      }
      status("已保存到浏览器", "ok");
      if (directory) {
        status("正在同步文件夹…");
        try {
          await Maker.mirror(directory, data, folderRevision);
          folderRevision = revision;
          status("已同步到文件夹", "ok");
        } catch (e) {
          directory = null;
          status("浏览器已保存 · 同步暂停", "warning");
          toast(e.message);
        }
      } else if (previousDirectory) status("本机已保存 · 文件夹未连接", "warning");
    }
  } catch (e) {
    dirty = true;
    saveFailure = e;
    status("未保存 · 点击重试", "warning");
    toast(e.name === "QuotaExceededError" ? "浏览器存储空间不足，请先备份" : e.message);
  } finally {
    saving = false;
  }
}
window.addEventListener("beforeunload", (e) => {
  if (!leaving && (dirty || saving || importing)) {
    e.preventDefault();
    e.returnValue = true;
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) flush();
});
function register(info, asset) {
  const { id, name, favorite } = info;
  if (photos[id]) return;
  names[id] = name;
  photos[id] = asset.file.size ? URL.createObjectURL(asset.file) : "/api/file/" + id;
  if (info.thumb) thumbIds.set(id, info.thumb);
  thumbnails[id] = URL.createObjectURL(asset.thumb);
  if (info.removed) {
    hiddenAssets.add(id);
    return;
  }
  if (favorite) favorites.add(id);
  order.push(id);
}
function openDesign(doc, reset = false) {
  slot = 0;
  selection = "none";
  textId = null;
  crop = false;
  zoom = 1;
  nextTextId = Math.max(nextTextId, ...doc.texts.map((t) => Math.max(t.id, t.group || 0) + 1));
  if (reset) {
    s = structuredClone(doc);
    states = [structuredClone(s)];
    historyIndex = 0;
    render();
  } else change({ paper: undefined, ...structuredClone(doc) });
}
async function initialize() {
  // Register only after all editor scripts have loaded: fit() renders the active layers.
  new ResizeObserver(fit).observe(stage);
  document.fonts.addEventListener("loadingdone", fit);
  try {
    if (await initializeCloud()) return;
    const data = await Maker.getWorkspace();
    if (data) {
      const cached = await Promise.all(data.gallery.map((a) => Maker.getCached(a.id)));
      data.gallery.forEach((a, i) => {
        if (!cached[i]) throw new Error("本地图库文件缺失");
        register(a, cached[i]);
      });
      samples = data.templates;
      revision = data.revision;
      restoreProjects(data);
      status("已保存到浏览器", "ok");
    } else {
      render();
      status("仅保存在本机");
    }
    previousDirectory = await Maker.remembered();
    if (previousDirectory) {
      status("文件夹待连接", "warning");
      if ((await previousDirectory.queryPermission({ mode: "readwrite" })) === "granted") {
        const external = await Maker.readFolder(previousDirectory);
        if (external?.revision === revision) {
          directory = previousDirectory;
          folderRevision = revision;
          status("已同步到文件夹", "ok");
        }
      }
    }
  } catch (err) {
    status(cloud ? "云端读取失败 · 点击重试" : "本机存储读取失败", "warning");
    toast(err.message);
    render();
  } finally {
    body.inert = false;
  }
}
async function loadAssets(records, dir) {
  const staged = [];
  for (const a of records) {
    if (photos[a.id]) continue;
    if (!dir) throw new Error("缺少配套照片，请先连接 Agent 工作文件夹");
    const file = await Maker.readOriginal(dir, a.id);
    // Copy the bytes: a filesystem File may become unreadable after the user moves it.
    const asset = await Maker.cacheAsset(new Blob([await file.arrayBuffer()]));
    staged.push([a, asset]);
  }
  for (const [a, asset] of staged) {
    register(a, asset);
    pendingAssets.set(a.id, asset);
    removedAssets.delete(a.id);
  }
}
async function connectFolder(resume = false) {
  try {
    const dir = resume ? previousDirectory : await window.showDirectoryPicker({ mode: "readwrite" });
    if ((await dir.requestPermission({ mode: "readwrite" })) !== "granted")
      throw new Error("未获得文件夹写入权限");
    if (saving) throw new Error("请等待当前保存完成再连接");
    const external = await Maker.readFolder(dir);
    if (external && external.revision !== revision) {
      if (!confirm("此文件夹有不同版本。是否载入文件夹画布，并合并模板和图库？取消将保留两边原样。")) return;
      await loadAssets(external.gallery, dir);
      const existing = new Set(samples.map((t) => JSON.stringify(t)));
      samples.push(...external.templates.filter((t) => !existing.has(JSON.stringify(t))));
      for (const p of external.projects || []) if (!projects.some((v) => v.id === p.id)) projects.push(p);
      openDesign(external.current);
    }
    await Maker.remember(dir);
    previousDirectory = directory = dir;
    folderRevision = external?.revision;
    dialog.close();
    persist();
    await flush();
  } catch (e) {
    if (e.name !== "AbortError") fail(e);
  }
}
async function disconnect() {
  if (saving) return fail(new Error("请等待保存完成"));
  await Maker.remember();
  directory = previousDirectory = null;
  dialog.close();
  persist();
}
function replacePhoto(id) {
  if (!photos[id]) return;
  selection = "photo";
  change({ photo: s.photo.with(slot, makePhoto(id)) });
}
function clearPhoto() {
  selection = "none";
  change({ photo: s.photo.with(slot, makePhoto(null)) });
}
function flipPhoto() {
  const f = s.photo[slot];
  change({ photo: s.photo.with(slot, { ...f, flip: !f.flip }) });
}
function dropPhoto(e, i) {
  e.preventDefault();
  const id = e.dataTransfer.getData("photo");
  if (id && photos[id]) {
    slot = i;
    replacePhoto(id);
  }
}
let importing = false;
async function importPhotos(files, index) {
  if (importing) return toast("正在导入，请稍候");
  if (!files.length) return;
  importing = true;
  try {
    const ids = [];
    let invalid = 0,
      duplicates = 0;
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp|avif|gif|bmp)$/i.test(file.type)) {
        invalid++;
        continue;
      }
      try {
        const source = cloud ? await Maker.cloudPhoto(file) : file;
        const id = await Maker.fingerprint(source);
        hiddenAssets.delete(id);
        if (!photos[id]) {
          const data = await Maker.cacheAsset(source);
          if (cloud) thumbIds.set(id, await Maker.fingerprint(data.thumb));
          register({ id, name: file.name }, data);
          removedAssets.delete(id);
          pendingAssets.set(id, data);
        } else duplicates++;
        if (!ids.includes(id)) ids.push(id);
      } catch {
        invalid++;
      }
    }
    if (ids.length) {
      order = [...ids, ...order.filter((id) => !ids.includes(id))];
      filter = "";
      starredOnly = false;
      tab = 2;
      body.classList.remove("no-left");
      const photo = s.photo.slice();
      const targets = photo
        .map((_, i) => i)
        .slice(0, counts[s.layout])
        .filter((i) => !photo[i].id);
      if (index != null && index < counts[s.layout]) {
        targets.splice(0, targets.length, index, ...targets.filter((i) => i !== index));
      }
      targets.slice(0, ids.length).forEach((i, j) => (photo[i] = makePhoto(ids[j])));
      if (targets.length) {
        slot = targets[0];
        selection = "photo";
        change({ photo });
      } else {
        persist();
        render();
      }
      navigator.storage?.persist?.().catch(() => {});
    }
    toast(
      [
        `导入 ${files.length - invalid - duplicates} 张`,
        duplicates ? `重复 ${duplicates} 张` : "",
        invalid ? `不支持或损坏 ${invalid} 张` : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
  } finally {
    importing = false;
  }
}
$("#upload").onchange = (e) => {
  importPhotos([...e.target.files], selection === "photo" && !s.photo[slot]?.id ? slot : null);
  e.target.value = "";
};
window.addEventListener("dragover", (e) => {
  e.preventDefault();
  if (e.dataTransfer.types.includes("Files")) body.classList.add("stage-drop");
});
window.addEventListener("dragleave", (e) => {
  if (!e.relatedTarget) body.classList.remove("stage-drop");
});
window.addEventListener("drop", (e) => {
  e.preventDefault();
  body.classList.remove("stage-drop");
  if (dialog.open || body.inert) return;
  const cell = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.parentElement === pictures);
  if (e.dataTransfer.files.length) importPhotos([...e.dataTransfer.files], cell ? +cell.dataset.slot : null);
});
function emptyPanel(iconName, title, detail) {
  return `<div class="panel-message">${icon(iconName)}<b>${title}</b>${detail}</div>`;
}
function tiles() {
  return (
    order
      .filter(
        (id) => (!starredOnly || favorites.has(id)) && names[id].toLowerCase().includes(filter.toLowerCase()),
      )
      .map((id) => {
        const selected = s.photo[slot]?.id === id;
        return `<div class="asset"><button draggable="true" ondragstart="event.dataTransfer.setData('photo','${id}')" title="${esc(names[id])}" class="tile ${selected ? "active" : ""}" onclick="replacePhoto('${id}')"><img loading="lazy" src="${thumbnails[id]}" draggable="false" alt="${esc(names[id])}">${selected ? `<span class="tick">${icon("check")}</span>` : ""}</button><button class="manage ${favorites.has(id) ? "starred" : ""}" title="管理照片" onclick="manage('${id}')">${favorites.has(id) ? "★" : "•••"}</button></div>`;
      })
      .join("") ||
    (order.length
      ? emptyPanel("search", "没有匹配的照片", "试试其他关键词或取消收藏筛选")
      : emptyPanel(
          "images",
          "图库还是空的",
          "拖入多张照片放进图库<br>" + (cloud ? "仅同步压缩图，原图留在本机" : "原图只保存在你的设备上"),
        ))
  );
}
function galleryPanel() {
  return `<button class="primary full" onclick="$('#upload').click()">${icon("upload")}导入照片</button><div class="search">${icon("search")}<input placeholder="搜索照片" value="${esc(filter)}" oninput="filter=value;$('#grid').innerHTML=tiles()"></div><div class="row filters"><h3>${starredOnly ? "我的收藏" : "全部照片"}　<small>${starredOnly ? favorites.size : order.length}</small></h3><button class="${active(starredOnly)}" onclick="starredOnly=!starredOnly;showLibrary()">${starredOnly ? "查看全部" : "收藏"}</button><button title="倒序排列" onclick="order.reverse();persist(false);showLibrary()">${icon("list-filter")}</button></div><div class="grid" id="grid">${tiles()}</div>`;
}
function manage(id) {
  const used = Maker.references([...projects, ...samples].map((p) => p.doc)).has(id);
  showDialog(
    "管理照片",
    `<img class="full" height="180" style="object-fit:contain" src="${thumbnails[id]}"><label class="row">名称<input id="photoName" maxlength="200" value="${esc(names[id])}"></label><label class="row"><input id="fav" type="checkbox" ${favorites.has(id) ? "checked" : ""}>收藏照片</label><p>${used ? "移出图库后，使用这张照片的项目和模板会继续保留它。" : "删除会清除此照片的撤销记录，不会删除已复制到文件夹的原图。"}</p><button class="remove line" onclick="removeAsset('${id}')">移出图库</button><button class="primary full" onclick="saveAsset('${id}')">确定</button>`,
  );
}
function saveAsset(id) {
  names[id] = $("#photoName").value.trim() || names[id];
  if ($("#fav").checked) favorites.add(id);
  else favorites.delete(id);
  dialog.close();
  persist();
  showLibrary();
}
function removeAsset(id) {
  if (!confirm("从图库移除这张照片？项目和模板中使用的照片将保留。")) return;
  order = order.filter((a) => a !== id);
  favorites.delete(id);
  hiddenAssets.add(id);
  dialog.close();
  persist(false);
  render();
}
function chooseLayout(layout) {
  const photo = s.photo.slice(),
    used = new Set(photo.map((f) => f.id));
  const rest = order.filter((id) => !used.has(id));
  while (photo.length < counts[layout]) photo.push(makePhoto(rest.shift() ?? null));
  if (photo.slice(counts[layout]).some((f) => f.id)) toast("未显示的照片已保留，切回原布局即可查看");
  selection = "none";
  slot = 0;
  change({ layout, photo });
}
function backgroundControl() {
  return `<label class="field">画布底色<span class="grow"></span><input type="color" value="${s.background}" oninput="pictures.style.background=value" onchange="change({background:value})"></label>`;
}
function layoutPanel() {
  return `${paperControl()}<div class="grid layouts">${counts.map((n, i) => `<button class="layout l${i} ${active(i === s.layout)}" title="${gridNames[i]}" onclick="chooseLayout(${i})">${"<span></span>".repeat(n)}</button>`).join("")}</div>${gapControls()}${[
    ["外边距", "margin", 100],
    ["圆角", "radius", 200],
  ]
    .map(
      ([name, k, max]) =>
        `<label class="field">${name}<input type="range" aria-label="${name}" max="${max}" value="${s[k]}" oninput="s.${k}=+value;setGap(s.gap);this.nextElementSibling.textContent=value" onchange="change({${k}:+value})"><small>${s[k]}</small></label>`,
    )
    .join(
      "",
    )}${backgroundControl()}<p class="hint">点击格子再从图库选择照片。拖到另一格可交换照片和构图。</p>`;
}
const styles = [
  ["文艺宋体", 0, "#ffffff", { shadow: true }],
  ["手写笔记", 1, "#ffffff", { shadow: true }],
  ["醒目标题", 2, "#ffdc57", { bold: true, stroke: true }],
  ["经典黑体", 2, "#ffffff", { bold: true }],
  ["杂志封面", 3, "#ffffff", { italic: true }],
  ["复古标签", 4, "#ffc069", { bg: true }],
  ["可爱日常", 5, "#ffe2ed", { stroke: true }],
  ["随笔草书", 6, "#ffffff", { shadow: true }],
  ["国风行书", 7, "#ffc766", { gradient: true }],
  ["霓虹灯牌", 4, "#85ffeb", { glow: true }],
  ["立体海报", 2, "#ff735d", { depth: true, bold: true }],
  ["白色线稿", 2, "#ffffff", { hollow: true, bold: true }],
  ["重点标记", 2, "#192439", { highlight: true, bold: true }],
  ["落日渐变", 4, "#ff7453", { gradient: true, bold: true }],
  ["胶片日期", 3, "#ffb360", { bg: true, italic: true }],
  ["书页竖题", 0, "#ffffff", { vertical: true, shadow: true }],
];
function sampleStyles() {
  return `<div class="grid styles">${styles.map(([name, f, c, p], i) => `<button class="styleSample" onclick="applyStyle(${i})" style="font-family:${typefaces[f][1]};font-weight:${p.bold ? 750 : 400};font-style:${p.italic ? "italic" : "normal"};color:${c};background:${p.highlight ? "#ffe151" : p.bg ? "#48566d" : "#212b40"};text-shadow:${p.glow ? "0 0 7px " + c : p.depth ? "2px 2px #050e22" : "none"};${p.hollow ? "-webkit-text-stroke:.5px white;color:transparent" : ""}">${name}</button>`).join("")}</div>`;
}
function applyStyle(i) {
  const [, font, color, effects] = styles[i],
    patch = { font, color, hidden: false };
  for (const k of [
    "bold",
    "italic",
    "shadow",
    "stroke",
    "bg",
    "vertical",
    "underline",
    "glow",
    "hollow",
    "gradient",
    "highlight",
    "depth",
  ])
    patch[k] = !!effects[k];
  if (currentText() && currentText().shape == null) updateText(patch);
  else addText(patch);
}
const templateURLs = new WeakMap();
async function previewTemplate(item, img) {
  if (!img || !img.isConnected) return;
  try {
    if (!templateURLs.has(item)) {
      const blob = await Maker.render(item.doc, photos, { width: 280, format: "webp" });
      templateURLs.set(item, URL.createObjectURL(blob));
    }
    img.src = templateURLs.get(item);
  } catch {
    img.alt = "预览不可用";
  }
}
function templatePanel() {
  queueMicrotask(async () => {
    for (const [i, item] of samples.entries()) await previewTemplate(item, $(`#tpl${i}`));
  });
  return `<button class="line full" onclick="modal('save')">${icon("plus")}保存当前画布</button><p class="hint">${samples.length ? "选择模板，替换照片和文案。" : "模板会保留布局、构图和文字样式。"}</p><div class="grid">${samples.map(({ name }, i) => `<div class="asset"><button title="${esc(name)}" class="tile template" onclick="editTemplate(${i})"><img id="tpl${i}" alt=""><em>${esc(name)}</em></button><button class="manage" title="删除模板" onclick="deleteTemplate(${i})">${icon("trash-2")}</button></div>`).join("") || emptyPanel("bookmark", "暂无模板", "完成一张封面后，点击「存为模板」")}</div>`;
}
function saveTemplate() {
  const name = $("#tplName").value.trim();
  if (!name) return fail(new Error("请输入模板名称"));
  if (samples.some((t) => t.name === name)) return fail(new Error("模板已存在，请换一个名称"));
  const doc = structuredClone(s);
  doc.photo = doc.photo.slice(0, counts[doc.layout]);
  samples.unshift({ name, doc });
  dialog.close();
  persist();
  openTab(0);
}
function deleteTemplate(i) {
  if (confirm("删除这个模板？当前画布不会改变。")) {
    const [old] = samples.splice(i, 1);
    if (templateURLs.has(old)) URL.revokeObjectURL(templateURLs.get(old));
    persist();
    showLibrary();
  }
}
let draft,
  previewSequence = 0,
  draftURL;
function editTemplate(i) {
  const { name, doc } = samples[i];
  draft = structuredClone(doc);
  showDialog(
    "套用 · " + name,
    `<img id="template-preview" alt="模板预览">${doc.photo.map((p, k) => `<label class="row">图片 ${k + 1}<select onchange="draft.photo[${k}]=makePhoto(value||null);refreshDraft()"><option value="">空白</option>${(p.id && hiddenAssets.has(p.id) ? [p.id, ...order] : order).map((id) => `<option value="${id}" ${id === p.id ? "selected" : ""}>${esc(names[id])}</option>`).join("")}</select></label>`).join("")}${doc.texts.map((t, k) => (t.hidden || t.shape != null ? "" : `<label>文字 ${k + 1}<textarea maxlength="2000" rows="2" oninput="draft.texts[${k}].text=value;refreshDraft()">${esc(t.text)}</textarea></label>`)).join("")}<button class="primary full" onclick="dialog.close();openDesign(draft);openTab(2)">应用到画布</button>`,
  );
  refreshDraft();
}
async function refreshDraft() {
  const seq = ++previewSequence;
  try {
    const blob = await Maker.render(draft, photos, { width: 400, format: "webp" });
    if (seq !== previewSequence || !$("#template-preview")) return;
    if (draftURL) URL.revokeObjectURL(draftURL);
    draftURL = URL.createObjectURL(blob);
    $("#template-preview").src = draftURL;
  } catch (e) {
    fail(e);
  }
}
function moveLayer(id, step) {
  const texts = s.texts.slice(),
    i = texts.findIndex((t) => t.id === id),
    j = i + step;
  if (!texts[j]) return;
  [texts[i], texts[j]] = [texts[j], texts[i]];
  change({ texts });
}
function shapePanel() {
  return `<div class="grid decorations">${Maker.decorations
    .slice(0, 8)
    .map(
      (name, i) =>
        `<button onclick="addShape(${i})"><span>${["▬", "●", "━", "⟶", "◯", "⛶", "▰", "▱"][i]}</span>${name}</button>`,
    )
    .join("")}</div><p class="hint">拖动元素调整位置，在图层中排列前后顺序。</p>`;
}
function addShape(shape) {
  addText({
    shape,
    text: Maker.decorations[shape],
    size: [180, 180, 80, 120, 160, 260, 86, 96][shape],
    stretch: [1.5, 1, 5, 3, 2, 1.5, 4, 4][shape],
    color: ["#ffcf58", "#ff765c", "#ffcf58", "#ffcf58", "#ff6856", "#ffffff", "#4151b8", "#ffdda3"][shape],
    angle: shape === 7 ? -8 : 0,
    opacity: shape === 7 ? 0.8 : 1,
  });
}
function shapeProperties(t) {
  return (
    label("元素属性", "right") +
    `<div class="block"><div class="row text-actions"><h3>${Maker.decorations[t.shape]}</h3><span class="grow"></span><button onclick="duplicateText()">${icon("copy")}复制</button><button class="remove" onclick="deleteText()">${icon("trash-2")}删除</button></div>${groupLink(t)}${effect("自动适配明暗", "autoInk")}<label class="field">颜色<span class="grow"></span><input type="color" value="${t.color}" oninput="previewText({color:value})" onchange="updateText({color:value})"></label>${[
      ["大小", "size", 12, 300, 1],
      ["宽高比", "stretch", 0.2, 5, 0.05],
      ["不透明度", "opacity", 0, 1, 0.01],
      ["旋转", "angle", -180, 180, 1],
    ]
      .map(
        ([name, k, min, max, step]) =>
          `<label class="field">${name}<input type="range" aria-label="${name}" min="${min}" max="${max}" step="${step}" value="${t[k] ?? (k === "angle" ? 0 : 1)}" oninput="previewText({${k}:+value})" onchange="updateText({${k}:+value})"></label>`,
      )
      .join(
        "",
      )}</div><div class="row"><button class="line" onclick="moveLayer(${t.id},1)">上移一层</button><button class="line" onclick="moveLayer(${t.id},-1)">下移一层</button></div><button class="line full" onclick="openTab(5)">打开图层面板</button>`
  );
}
