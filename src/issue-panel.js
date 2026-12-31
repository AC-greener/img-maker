// Editor-only panel state. The document contains ordinary layers, not references to mutable presets.
let issueFilter = "",
  poemFilter = "",
  stackIssue = false,
  groupPreview = null;
const poems = Maker.poems;
function loadIssueFonts() {
  return Maker.loadFonts({
    texts: [
      { font: 14, text: "日" },
      { font: 15, text: "本" },
    ],
  });
}
function sceneImages() {
  const images = {};
  for (const cell of pictures.children) {
    const img = cell.querySelector("img");
    if (img) images[s.photo[+cell.dataset.slot].id] = img;
  }
  return images;
}
function activeGroup() {
  return selection === "group" ? s.texts.find((t) => t.id === textId)?.group : undefined;
}
function members(group = activeGroup()) {
  return group ? s.texts.filter((t) => t.group === group) : [];
}
function groupName(group) {
  return members(group)[0]?.magazine || "自定义组合";
}
function replaceGroup() {
  return !stackIssue && members()[0]?.magazine ? activeGroup() : undefined;
}
function issueDoc(index) {
  const replacing = replaceGroup();
  const doc = Maker.applyMagazine(s, index, nextTextId, replacing);
  if (
    replacing &&
    !Maker.magazines[index].paper &&
    Maker.magazines.some((m) => m.name === groupName(replacing) && m.paper)
  )
    doc.paper = undefined;
  return doc;
}
function useIssue(index) {
  try {
    const doc = issueDoc(index);
    textId = nextTextId;
    nextTextId += Maker.magazines[index].layers.length;
    selection = "group";
    stackIssue = false;
    body.classList.remove("no-right");
    change(doc);
    props.scrollTop = 0;
  } catch (e) {
    toast(e.message);
  }
}
async function previewIssues() {
  const cards = [...library.querySelectorAll("[data-issue]")];
  if (!cards.length) return;
  const images = sceneImages();
  try {
    await Promise.all([...Object.values(images).map((img) => img.decode()), loadIssueFonts()]);
    for (const [i, canvas] of cards.entries()) {
      if (i && i % 4 === 0) await new Promise(requestAnimationFrame);
      if (!canvas.isConnected) return;
      const doc = issueDoc(+canvas.dataset.issue);
      const [, , w, h] = dimensions(doc);
      Maker.preview(canvas, doc, Math.min(300, Math.round((430 * w) / h)), images, true);
    }
  } catch (e) {
    if (cards[0].isConnected) toast(e.message);
  }
}
function issuePanel() {
  const tabs = `<div class="tabs issue-tabs">${["文字组合", "整版模板", "文案", "装饰"].map((n, i) => `<button class="${active(mode === i)}" onclick="openTab(6,${i})">${n}</button>`).join("")}</div>`;
  if (mode === 3) {
    loadIssueFonts()
      .then(() => {
        library.querySelectorAll("[data-ornament]").forEach((canvas) => {
          const t = Maker.ornaments[+canvas.dataset.ornament];
          Maker.preview(
            canvas,
            {
              ...blank(),
              custom: [1080, 480],
              texts: [
                { ...t, id: 1, size: t.shape == null ? Math.min(135, 1300 / t.text.length) : t.size * 1.6 },
              ],
            },
            260,
          );
        });
      })
      .catch((e) => toast(e.message));
    return (
      tabs +
      `<div class="grid issue-grid">${Maker.ornaments.map((t, i) => `<button onclick="addText({...Maker.ornaments[${i}],shadow:false})"><canvas data-ornament="${i}"></canvas><small>${esc(t.text)}</small></button>`).join("")}</div><p class="hint">日期、署名等均为示例，可双击手动编辑。条码仅用于装饰。</p>`
    );
  }
  if (mode === 2) {
    return (
      tabs +
      `<div class="row">${filterMenu(
        poems.map((p) => p[0]),
        "poemFilter",
        poemFilter,
      )}<button class="line" onclick="randomPoem()">换一条</button></div><p class="hint">${currentText()?.shape == null && currentText() ? "点击替换选中文字，保留排版。" : "点击添加文字，或双击画布中的文字再替换。"}</p>` +
      poems
        .map(([type, ja, cn], i) =>
          poemFilter && poemFilter !== type
            ? ""
            : `<button class="poem" onclick="usePoem(${i})"><span lang="ja">${ja}</span><small>${cn}</small></button>`,
        )
        .join("")
    );
  }
  queueMicrotask(previewIssues);
  const selected = members()[0]?.magazine;
  const cards = Maker.magazines
    .map(({ name, style, paper }, i) =>
      !!paper !== !!mode || (issueFilter && style !== issueFilter)
        ? ""
        : `<button title="${style} · ${name}" class="${active(name === selected)}" onclick="useIssue(${i})"><canvas data-issue="${i}"></canvas><span>${name}</span></button>`,
    )
    .join("");
  return (
    tabs +
    `<div class="row">${filterMenu(
      Maker.magazines.map((m) => m.style),
      "issueFilter",
      issueFilter,
    )}<small>${mode ? "10 套整版" : "20 组文字"}</small></div>` +
    (selected
      ? `<label class="row issue-stack"><input type="checkbox" ${stackIssue ? "checked" : ""} onchange="stackIssue=checked;showLibrary()">保留选中组合，叠加新版式</label>`
      : `<p class="hint">${mode ? "保留照片与拼图，套用刊头和留白。" : "直接叠加在照片上，双击可编辑单层。"}</p>`) +
    `<div class="grid issue-grid">${cards}</div>`
  );
}
function filterMenu(names, key, value) {
  return `<select aria-label="日杂分类" class="grow" onchange="${key}=value;showLibrary()"><option value="">全部主题</option>${[...new Set(names)].map((n) => `<option ${n === value ? "selected" : ""}>${n}</option>`).join("")}</select>`;
}
function usePoem(i) {
  const text = poems[i][1];
  if (currentText() && currentText().shape == null) updateText({ text });
  else
    addText({
      text,
      autoInk: true,
      font: 14,
      shadow: false,
      vertical: true,
      perColumn: 11,
      align: 0,
      size: 40,
      columnGap: 16,
    });
}
function randomPoem() {
  const pool = poems.filter(
    ([type, ja]) => (!poemFilter || type === poemFilter) && ja !== currentText()?.text,
  );
  usePoem(poems.indexOf(pool[Math.floor(Math.random() * pool.length)]));
}
function groupPatch(fn) {
  const group = activeGroup();
  return s.texts.map((t) => (group && t.group === group ? { ...t, ...fn(t) } : t));
}
function groupCenter() {
  const items = members().filter((t) => !t.hidden);
  const mid = (key) => (Math.min(...items.map((t) => t[key])) + Math.max(...items.map((t) => t[key]))) / 2;
  return items.length ? [mid("x"), mid("y")] : [50, 50];
}
// Freeze the visible bounds at pointer-down. Limit the whole group, not individual layers.
function groupDrag() {
  const starts = new Map();
  let left = 100,
    top = 100,
    right = 0,
    bottom = 0;
  for (const t of members()) {
    if (t.hidden) continue;
    const box = lettering.querySelector(`[data-id="${t.id}"]`).style;
    const x = parseFloat(box.left),
      y = parseFloat(box.top),
      hw = parseFloat(box.width) / 2,
      hh = parseFloat(box.height) / 2;
    starts.set(t.id, { x, y });
    left = Math.min(left, x - hw);
    right = Math.max(right, x + hw);
    top = Math.min(top, y - hh);
    bottom = Math.max(bottom, y + hh);
  }
  const x = (left + right) / 2,
    y = (top + bottom) / 2;
  function move(toX, toY) {
    const dx = Math.max(-Math.max(0, left), Math.min(Math.max(0, 100 - right), toX - x));
    const dy = Math.max(-Math.max(0, top), Math.min(Math.max(0, 100 - bottom), toY - y));
    groupPreview = groupPatch((t) => {
      const from = starts.get(t.id) ?? t;
      return { x: Math.max(0, Math.min(100, from.x + dx)), y: Math.max(0, Math.min(100, from.y + dy)) };
    });
    paintLabels();
    return [x + dx, y + dy];
  }
  return { x, y, move };
}
function transformGroup(scale, angle, commit = false) {
  const [cx, cy] = groupCenter(),
    [, , w, h] = dimensions(s),
    a = (angle * Math.PI) / 180;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const texts = groupPatch((t) => {
    const x = (t.x - cx) * w * scale,
      y = (t.y - cy) * h * scale;
    return {
      x: clamp(cx + (x * Math.cos(a) - y * Math.sin(a)) / w, 0, 100),
      y: clamp(cy + (x * Math.sin(a) + y * Math.cos(a)) / h, 0, 100),
      angle: (((t.angle || 0) + angle + 540) % 360) - 180,
      size: clamp(t.size * scale, 12, 300),
      space: Math.min(40, t.space * scale),
      columnGap: t.columnGap == null ? undefined : Math.min(120, t.columnGap * scale),
    };
  });
  if (commit) change({ texts });
  else {
    groupPreview = texts;
    paintLabels();
  }
}
function groupInk(color) {
  change({ texts: groupPatch(() => (color ? { color, autoInk: false } : { autoInk: true })) });
}
function releaseGroup(remove = false) {
  const group = activeGroup();
  const texts = remove
    ? s.texts.filter((t) => t.group !== group)
    : groupPatch(() => ({ group: undefined, magazine: undefined }));
  selection = remove ? "none" : "text";
  change({ texts });
}
function groupLayers() {
  const ids = new Set([...library.querySelectorAll("[data-join]:checked")].map((b) => +b.dataset.join));
  if (ids.size < 2) return toast("请至少选择两个未组合的图层");
  const group = nextTextId++;
  textId = [...ids][0];
  selection = "group";
  body.classList.remove("no-right");
  change({ texts: s.texts.map((t) => (ids.has(t.id) ? { ...t, group } : t)) });
}
function groupLink(t) {
  return t.group
    ? `<button class="line full" onclick="selectLayer('group',${t.id})">返回组合 · ${esc(groupName(t.group))}</button>`
    : "";
}
function groupProps() {
  const items = members();
  return (
    label("组合属性", "right") +
    `<div class="block"><div class="row"><h3>${esc(groupName(activeGroup()))}</h3><span class="grow"></span><small>${items.length} 层</small></div>
 <div class="duo"><button class="line" onclick="releaseGroup()">解除组合</button><button class="line remove" onclick="releaseGroup(true)">删除组合</button></div>
 <label class="row">相对缩放<input type="range" aria-label="组合缩放" min="40" max="180" value="100" oninput="transformGroup(value/100,0);nextElementSibling.textContent=value+'%'" onchange="transformGroup(value/100,0,true)"><small>100%</small></label>
 <label class="row">相对旋转<input type="range" aria-label="组合旋转" min="-180" max="180" value="0" oninput="transformGroup(1,+value);nextElementSibling.textContent=value+'°'" onchange="transformGroup(1,+value,true)"><small>0°</small></label></div>
 <div class="block"><div class="row"><h3>组合配色</h3><span class="grow"></span><button class="link" onclick="groupInk()">自动适配明暗</button></div>
 <div class="row inks">${Maker.palettes.map(([name, c]) => `<button title="${name}" style="background:${c}" class="swatch ${active(items.every((t) => !t.autoInk && t.color === c))}" onclick="groupInk('${c}')"></button>`).join("")}</div></div>
 ${paperControl()}<div class="block"><h3>单独编辑</h3>${items.map((t) => `<button class="field member" onclick="selectLayer('text',${t.id})">${icon(t.shape == null ? "type" : "shapes")}<span>${esc(t.text || "空文字框")}</span>${icon("chevron-right")}</button>`).join("")}</div>`
  );
}
function paperControl() {
  return s.paper
    ? '<div class="block"><button class="line" onclick="change({paper:undefined})">移除杂志留白</button></div>'
    : "";
}
function columnControls(t) {
  if (!t.vertical) return "";
  return `<label class="row">每列字数<input aria-label="每列字数" type="number" min="1" max="100" value="${t.perColumn ?? ""}" placeholder="自动" onchange="updateText({perColumn:value?Math.max(1,Math.min(100,Math.round(+value))):undefined})"></label>
 <label class="row">列间距<input aria-label="列间距" type="range" min="0" max="120" value="${t.columnGap ?? t.size * 0.4}" oninput="previewText({columnGap:+value});nextElementSibling.textContent=value" onchange="updateText({columnGap:+value})"><small>${Math.round(t.columnGap ?? t.size * 0.4)}</small></label>
 <label class="row">换列方向<select aria-label="换列方向" onchange="updateText({leftToRight:value==='ltr'})"><option value="rtl">从右往左</option><option value="ltr" ${t.leftToRight ? "selected" : ""}>从左往右</option></select></label>`;
}
