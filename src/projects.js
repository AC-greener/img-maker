let projects = [],
  currentProject,
  hiddenAssets = new Set();
const byRecent = (a, b) => b.updated - a.updated;
function projectFor(doc, name = "未命名作品") {
  return { id: crypto.randomUUID(), name, doc: structuredClone(doc), updated: Date.now() };
}
function projectTitle() {
  const el = $("#projectName");
  el.textContent = currentProject?.name || "未命名作品";
  el.title = el.textContent + " · 点击重命名";
}
function captureProject() {
  if (!currentProject) {
    currentProject = projectFor(s);
    projects.unshift(currentProject);
  }
  if (JSON.stringify(currentProject.doc) !== JSON.stringify(s)) {
    currentProject.doc = structuredClone(s);
    currentProject.updated = Date.now();
    delete currentProject.preview;
  }
  projects.sort(byRecent);
  projectTitle();
}
function restoreProjects(data) {
  projects =
    data?.projects ??
    (data ? [projectFor(data.current, coverTitle(data.current)?.text.slice(0, 100) || "未命名作品")] : []);
  currentProject = projects.find((p) => p.id === data?.active) ?? projects[0];
  projectTitle();
  openDesign(currentProject?.doc ?? blank(), true);
}
function selectProject(p) {
  dialog.close();
  currentProject = p;
  projectTitle();
  openDesign(p?.doc ?? blank(), true);
  openTab(2);
  persist(false);
}
function addProject(doc, name) {
  const p = projectFor(doc, name.trim().slice(0, 100) || "未命名作品");
  projects.unshift(p);
  selectProject(p);
}
function renameProject(p = currentProject) {
  const value = prompt("项目名称", p?.name || "未命名作品")
    ?.trim()
    .slice(0, 100);
  if (!value) return;
  if (!p) return addProject(s, value);
  p.name = value;
  p.updated = Date.now();
  projects.sort(byRecent);
  projectTitle();
  persist(false);
  if (dialog.open) myProjects();
}
function deleteProject(p) {
  if (!confirm(`永久删除「${p.name}」？此操作无法撤销。`)) return;
  projects = projects.filter((v) => v !== p);
  if (p === currentProject) selectProject(projects[0]);
  else {
    persist(false);
    myProjects();
  }
}
function tidyAssets() {
  const refs = Maker.references([...projects, ...samples].map((p) => p.doc));
  for (const id of hiddenAssets) {
    if (refs.has(id)) continue;
    hiddenAssets.delete(id);
    for (const map of [photos, thumbnails]) {
      URL.revokeObjectURL(map[id]);
      delete map[id];
    }
    delete names[id];
    thumbIds.delete(id);
    pendingAssets.delete(id);
    removedAssets.add(id);
    if (states.some((d) => d.photo.some((f) => f.id === id))) {
      states = [structuredClone(s)];
      historyIndex = 0;
      $("#undo").disabled = $("#redo").disabled = true;
    }
  }
}
function projectGrid(items, action, manage = false) {
  queueMicrotask(async () => {
    const cards = [...dialog.querySelectorAll(".project-thumb")];
    for (const [i, card] of cards.entries()) {
      if (!card.isConnected) return;
      const item = items[i];
      if (item.preview && cloud && navigator.onLine) {
        card.src = "/api/file/" + item.preview;
        continue;
      }
      try {
        const blob = await previewBlob(item.doc);
        const url = URL.createObjectURL(blob);
        card.onload = card.onerror = () => URL.revokeObjectURL(url);
        card.src = url;
      } catch {
        card.alt = "预览暂不可用";
      }
    }
  });
  return `<div class="project-grid">${items
    .map((p, i) => {
      const [, ratio, w, h] = dimensions(p.doc);
      return `<article class="project-card ${p === currentProject ? "selected" : ""}">
      <button class="project-open" onclick="${action}(${i})"><span><img class="project-thumb" alt=""></span><strong>${esc(p.name)}</strong><small>${ratio} · ${w} × ${h}${p.updated ? "　" + new Date(p.updated).toLocaleDateString("zh-CN") : ""}</small></button>
      ${manage ? `<div class="row"><button title="重命名" onclick="renameProject(projects[${i}])">重命名</button><button title="复制项目" onclick="copyProject(${i})">${icon("copy")}</button>${cloud ? "" : `<button title="保存到云端" onclick="login(projects[${i}])">${icon("upload")}</button>`}<button title="永久删除" class="remove" onclick="deleteProject(projects[${i}])">${icon("trash-2")}</button></div>` : ""}
    </article>`;
    })
    .join("")}</div>`;
}
function previewBlob(doc) {
  const [, , w, h] = dimensions(doc);
  return Maker.render(doc, thumbnails, {
    width: Math.max(1, Math.min(400, Math.round((400 * w) / h))),
    format: "webp",
  });
}
function copyProject(i) {
  const p = projects[i];
  addProject(p.doc, p.name + " · 副本");
}
function openProject(i) {
  selectProject(projects[i]);
}
function myProjects() {
  showDialog(
    "我的项目",
    `<div class="row project-toolbar"><small>${cloud ? "私人云端" : "此浏览器"} · ${projects.length} 个项目，按最近编辑排序</small><span class="grow"></span><button class="on" onclick="newCanvas()">${icon("plus")}新建画布</button></div>${projects.length ? projectGrid(projects, "openProject", true) : emptyPanel("folder-open", "还没有项目", "编辑画布后会自动保存在这里。")}`,
  );
  dialog.className = "project-dialog";
}
const issueTemplates = Maker.magazines.map((m, i) => ({
  name: m.name,
  doc: Maker.applyMagazine(blank(), i, 1),
}));
let newName = "",
  newRatio = 0;
function createFrom(i) {
  const p = canvasChoices[i];
  addProject(p.doc, newName || p.name + (projects.includes(p) ? " · 副本" : ""));
}
let canvasChoices = [];
function newCanvas(section = 0) {
  if (!dialog.querySelector("#newName") || !dialog.open) {
    newName = "";
    newRatio = 0;
  }
  canvasChoices = [[], samples, issueTemplates, projects][section];
  showDialog(
    "新建画布",
    `<label class="row">项目名称<input id="newName" maxlength="100" placeholder="未命名作品" value="${esc(newName)}" oninput="newName=value"></label>
    <div class="row project-tabs">${["空白画布", "我的模板", "日杂模板", "复制项目"].map((t, i) => `<button class="${active(section === i)}" onclick="newCanvas(${i})">${t}</button>`).join("")}</div>` +
      (section
        ? canvasChoices.length
          ? projectGrid(canvasChoices, "createFrom")
          : emptyPanel("bookmark", section === 1 ? "暂无模板" : "暂无项目", "先创建一张空白画布吧")
        : `<div class="ratio-list">${[...new Set(presets.map((p) => p[0]))].map((platform) => `<div class="row"><b>${platform}</b>${presets.map(([name, r, w, h], i) => (name === platform ? `<button class="${active(newRatio === i)}" onclick="pickSize(${i},this)"><span style="aspect-ratio:${w}/${h};height:${Math.min(20, (31 * h) / w)}px"></span>${r}</button>` : "")).join("")}</div>`).join("")}
    <div class="row"><b>自定义</b><input aria-label="新画布宽度" id="newWidth" type="number" oninput="pickSize(null)" value="${presets[newRatio ?? 0][2]}">×<input aria-label="新画布高度" id="newHeight" type="number" oninput="pickSize(null)" value="${presets[newRatio ?? 0][3]}">px</div></div><button class="full primary" onclick="createBlank()">创建画布</button>`),
  );
  dialog.className = "project-dialog";
}
function pickSize(index, el) {
  newRatio = index;
  dialog.querySelector(".ratio-list .on")?.classList.remove("on");
  if (el) {
    el.classList.add("on");
    $("#newWidth").value = presets[index][2];
    $("#newHeight").value = presets[index][3];
  }
}
function createBlank() {
  const custom = newRatio === null ? [+$("#newWidth").value, +$("#newHeight").value] : null;
  if (custom?.some((n) => !Number.isInteger(n) || n < 256 || n > 8192))
    return fail(new Error("宽高需为 256–8192 之间的整数"));
  addProject({ ...blank(), custom, ratio: newRatio ?? 0 }, newName);
}
