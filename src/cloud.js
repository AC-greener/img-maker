// Guest documents and private caches never share an IndexedDB connection.
const thumbIds = new Map();
let cloud = false,
  baseState,
  syncing = false,
  syncTimer,
  pendingSync = false,
  locked = false,
  leaving = false;
const cloudKey = "img-maker:cloud-until";
const transferKey = "img-maker:copy-on-login";
async function api(path, body, method = body ? "POST" : "GET") {
  const binary = body instanceof Blob;
  const res = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: {
      "X-Img-Maker": "1",
      ...(body ? { "Content-Type": binary ? "image/webp" : "application/json" } : {}),
    },
    body: binary ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  if (res.ok && res.headers.get("Content-Type") === "image/webp") return res.blob();
  const result = await res.json().catch(() => null);
  if (!res.ok || !result)
    throw Object.assign(new Error(result?.error || "云端服务暂不可用"), { status: res.status });
  return result;
}
async function uploadBlob(blob) {
  const id = await Maker.fingerprint(blob);
  await api("file/" + id, blob, "PUT");
  return id;
}
async function remoteState() {
  return Maker.cloudState.parse(await api("state"));
}
function statusAction() {
  if (saveFailure) return flush();
  if (!cloud) return modal("file");
  if (locked) return login();
  syncCloud();
}
function accountPanel() {
  if (!cloud)
    return showDialog(
      "登录私人云端",
      `<p>仅指定邮箱可使用验证码登录。未登录也可以使用全部编辑功能，照片、项目和模板仅保存在此浏览器。</p><p>登录后将打开独立的云端工作区，不会自动上传本地数据。</p><button class="primary full" onclick="login()">邮箱验证码登录</button>${currentProject ? '<button class="line full" onclick="login(currentProject)">仅将当前项目保存到云端</button>' : ""}`,
    );
  showDialog(
    "私人云端",
    `<p>仅同步压缩后的照片、项目和模板。退出会清除此浏览器中的云端缓存，并恢复本地工作区。</p>
  <div class="row"><button class="line" onclick="dialog.close();syncCloud()">立即同步</button><button class="line" onclick="downloadRecipe()">下载设计文件</button><button class="line" onclick="$('#recipeFile').click()">打开设计</button></div>
  <h3>Agent 授权</h3><p>令牌可读写全部云端作品，90 天内有效。重新生成将立即撤销旧令牌，请勿分享。</p>
  <div class="row"><button class="line" onclick="agentToken(false)">生成令牌</button><button class="line remove" onclick="agentToken(true)">撤销令牌</button></div><div id="tokenResult"></div>
  <button class="line full" onclick="logout()">退出登录</button>`,
  );
}
async function agentToken(revoke) {
  if (!confirm(revoke ? "撤销当前 Agent 令牌？" : "生成新令牌并撤销旧令牌？")) return;
  try {
    const result = await api("token", { revoke });
    const box = $("#tokenResult");
    if (!box || !dialog.open) return;
    box.textContent = revoke ? "令牌已撤销" : "仅显示一次，请立即复制：";
    if (!revoke) {
      const el = document.createElement("input");
      el.readOnly = true;
      el.className = "full";
      el.value = result.token;
      box.append(el);
      el.select();
      dialog.addEventListener("close", () => box.replaceChildren(), { once: true });
    }
  } catch (e) {
    fail(e);
  }
}
async function login(project) {
  if (importing || saving) return toast("请等待保存完成");
  if (project && !confirm(`仅复制「${project.name}」和关联的压缩照片（含隐藏格子）到云端？本地项目将保留。`))
    return;
  try {
    if (project) persist(false);
    await flush();
    if (dirty || saving) throw new Error("请等待本地保存完成");
    const { url } = await api("login", {});
    if (project) sessionStorage.setItem(transferKey, project.id);
    else sessionStorage.removeItem(transferKey);
    location.assign(url);
  } catch (e) {
    fail(e);
  }
}
async function transferProject(id) {
  const guest = await Maker.getWorkspace();
  const p = guest?.projects?.find((v) => v.id === id);
  if (!p) throw new Error("本地项目不存在");
  const project = projectFor(p.doc, p.name),
    gallery = [],
    mapping = new Map(),
    thumbs = {};
  for (const old of Maker.references([p.doc])) {
    const original = await Maker.getCached(old);
    const file = await Maker.cloudPhoto(original.file);
    const { thumb } = await Maker.cacheAsset(file);
    const item = {
      id: await uploadBlob(file),
      thumb: await uploadBlob(thumb),
      name: guest.gallery.find((a) => a.id === old)?.name || "照片",
    };
    thumbs[item.id] = URL.createObjectURL(thumb);
    mapping.set(old, item.id);
    if (!gallery.some((a) => a.id === item.id)) gallery.push(item);
  }
  for (const f of project.doc.photo) if (f.id) f.id = mapping.get(f.id);
  const [, , w, h] = dimensions(project.doc);
  project.preview = await uploadBlob(
    await Maker.render(project.doc, thumbs, {
      width: Math.max(1, Math.min(400, Math.round((400 * w) / h))),
      format: "webp",
    }),
  );
  for (const url of Object.values(thumbs)) URL.revokeObjectURL(url);
  for (let attempt = 0; ; attempt++) {
    const state = await remoteState();
    state.projects.unshift(project);
    state.active = project.id;
    const copied = new Set(gallery.map((a) => a.id));
    for (const item of state.gallery) if (copied.has(item.id)) delete item.removed;
    state.gallery = [...gallery.filter((a) => !state.gallery.some((b) => a.id === b.id)), ...state.gallery];
    try {
      await api("state", state);
      return;
    } catch (e) {
      if (e.status !== 409 || attempt >= 2) throw e;
    }
  }
}
async function loginReturn() {
  const code = location.hash.slice(8);
  history.replaceState(null, "", location.pathname);
  const id = sessionStorage.getItem(transferKey);
  sessionStorage.removeItem(transferKey);
  try {
    await api("exchange", { code });
    localStorage.setItem(cloudKey, String(Date.now() + 604800000));
    if (id) {
      status("正在复制项目…");
      await transferProject(id);
    }
    location.replace(location.pathname);
  } catch (e) {
    alert((id ? "未能复制项目，本地作品不受影响。" : "登录失败。") + e.message);
    location.replace(location.pathname);
  }
}
async function logout() {
  if (syncing || importing || saving) return fail(new Error("请等当前操作结束再退出"));
  if ((pendingSync || dirty) && !confirm("仍有未同步的修改。退出将永久丢弃这些修改，确定退出？")) return;
  leaving = true;
  clearTimeout(syncTimer);
  clearTimeout(saveTimer);
  try {
    const out = await api("logout", {}).catch((e) => {
      if (e.status !== 401) throw e;
      return {};
    });
    await Maker.clearCloud();
    localStorage.removeItem(cloudKey);
    dirty = false;
    if (out.logout) {
      const signout = window.open(out.logout, "_blank");
      if (!signout) {
        location.replace(out.logout);
        return;
      }
      signout.opener = null;
    }
    location.replace("/");
  } catch (e) {
    leaving = false;
    fail(new Error("退出失败：" + e.message));
  }
}
window.addEventListener("storage", (e) => {
  if (e.key === cloudKey && !e.newValue && cloud) {
    leaving = true;
    dirty = false;
    body.replaceChildren();
    location.reload();
  }
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted && cloud) location.reload();
});
dialog.addEventListener("cancel", (e) => {
  if (locked) e.preventDefault();
});
function lockCloud() {
  if (locked || leaving) return;
  clearTimeout(syncTimer);
  locked = true;
  status("登录已过期", "warning");
  body.classList.add("locked");
  dialog.setAttribute("closedby", "none");
  showDialog(
    "请重新登录",
    '<p>本机未同步的修改仍在私人缓存中，登录后可继续同步。</p><button class="primary full" onclick="login()">重新登录</button><button class="line full" onclick="logout()">退出并清除缓存</button>',
  );
  dialog.querySelector('[aria-label="关闭"]').remove();
}
function queueSync() {
  pendingSync = true;
  clearTimeout(syncTimer);
  status(
    navigator.onLine ? "已保存到本地 · 等待同步" : "离线 · 已保存到本地",
    navigator.onLine ? "" : "warning",
  );
  syncTimer = setTimeout(syncCloud, 2000);
}
async function initializeCloud() {
  if (location.hash.startsWith("#ticket=")) {
    await loginReturn();
    return true;
  }
  const until = localStorage.getItem(cloudKey);
  if (!until) return false;
  cloud = true;
  Maker.useCloudCache();
  $("#account").textContent = "我的账号";
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  const data = await Maker.getWorkspace();
  baseState = await Maker.getBase();
  revision = data?.revision;
  pendingSync = !!data?.pending;
  if (!Number.isFinite(+until) || +until < Date.now()) {
    lockCloud();
    return true;
  }
  setTimeout(lockCloud, Math.min(604800000, +until - Date.now()));
  if (data) {
    for (const a of data.gallery) {
      const asset = await Maker.getCached(a.id);
      if (asset) register(a, asset);
    }
    samples = data.templates;
    restoreProjects(data);
  } else render();
  await syncCloud();
  return true;
}
async function collectAssets(state) {
  const added = new Map();
  const required = Maker.references(state.projects.filter((p) => p.id === state.active).map((p) => p.doc));
  let cursor = 0;
  async function load() {
    while (cursor < state.gallery.length) {
      const a = state.gallery[cursor++];
      const found = await Maker.getCached(a.id);
      if (found && (found.file.size || !required.has(a.id))) continue;
      const thumb = found?.thumb || (await api("file/" + a.thumb));
      const file = required.has(a.id) ? await api("file/" + a.id) : new Blob();
      added.set(a.id, { thumb, file });
    }
  }
  await Promise.all(Array.from({ length: 4 }, load));
  return added;
}
async function applyCloud(state, start) {
  const added = await collectAssets(state);
  const active = state.projects.find((p) => p.id === state.active) ?? state.projects[0];
  const next = {
    schemaVersion: 1,
    revision: crypto.randomUUID(),
    active: active?.id,
    current: active?.doc ?? blank(),
    gallery: state.gallery,
    projects: state.projects,
    templates: state.templates,
  };
  const remaining = new Set(state.gallery.map((a) => a.id));
  const removed = Object.keys(photos).filter((id) => !remaining.has(id));
  if (locked || leaving || dirty || saving || importing || start !== revision) return;
  saving = true;
  try {
    await Maker.commit(next, added, removed, revision, state);
    revision = next.revision;
    // An edit made during the IndexedDB write still belongs to the previous baseline.
    // Do not treat newly pulled projects as local deletions on the next sync.
    if (dirty || leaving || locked) return;
    baseState = structuredClone(state);
    pendingSync = false;
    const changed =
      currentProject?.id !== active?.id ||
      JSON.stringify(Maker.design.parse(s)) !== JSON.stringify(Maker.design.parse(next.current));
    for (const id of [...removed, ...added.keys()]) {
      URL.revokeObjectURL(photos[id]);
      URL.revokeObjectURL(thumbnails[id]);
      delete photos[id];
      delete thumbnails[id];
      delete names[id];
      thumbIds.delete(id);
    }
    order = [];
    hiddenAssets.clear();
    favorites.clear();
    for (const a of state.gallery) {
      if (added.has(a.id)) register(a, added.get(a.id));
      else {
        names[a.id] = a.name;
        if (a.removed) hiddenAssets.add(a.id);
        else {
          order.push(a.id);
          if (a.favorite) favorites.add(a.id);
        }
      }
    }
    samples = state.templates;
    projects = state.projects;
    currentProject = active;
    projectTitle();
    if (changed) openDesign(next.current, true);
    else if (added.size || removed.length) render();
    else if (tab === 2 || tab === 0) showLibrary();
    if (dialog.open && dialog.classList.contains("project-dialog") && !dialog.querySelector("#newName"))
      myProjects();
    status("已同步到云端", "ok");
  } finally {
    saving = false;
    if (dirty) flush();
  }
}
async function publish(local, remote) {
  const state = Maker.reconcile(
    baseState,
    Maker.cloudState.parse({ ...local, active: local.active ?? null, version: baseState.version }),
    remote,
  );
  for (const a of state.gallery) {
    if (remote.gallery.some((b) => b.id === a.id)) continue;
    const asset = await Maker.getCached(a.id);
    if (!asset?.file.size) throw new Error("未找到照片缓存");
    await uploadBlob(asset.file);
    await uploadBlob(asset.thumb);
  }
  for (const p of state.projects)
    if (!p.preview && p.id === local.active) {
      p.preview = await uploadBlob(await previewBlob(p.doc));
    }
  state.version = (await api("state", state)).version;
  return state;
}
async function syncCloud() {
  if (!cloud || locked || leaving || dirty || saving || syncing) return;
  if (importing) {
    if (pendingSync) queueSync();
    return;
  }
  clearTimeout(syncTimer);
  if (!navigator.onLine) {
    status("离线 · 已保存到本地", "warning");
    return;
  }
  syncing = true;
  status("正在同步…");
  const start = revision;
  try {
    const local = pendingSync ? snapshot() : null;
    let state = await remoteState();
    if (local) {
      if (!baseState) baseState = { version: 0, projects: [], templates: [], gallery: [], active: null };
      for (let i = 0; ; i++) {
        try {
          state = await publish(local, state);
          break;
        } catch (e) {
          if (e.status !== 409 || i >= 2) throw e;
          state = await remoteState();
        }
      }
    }
    if (!local && state.version === baseState?.version) status("已同步到云端", "ok");
    else await applyCloud(state, start);
  } catch (e) {
    if (e.status === 401) {
      lockCloud();
      return;
    }
    status("同步失败 · 点击重试", "warning");
    toast(e.message);
  } finally {
    syncing = false;
    if (pendingSync && !locked && !leaving && (start !== revision || importing)) queueSync();
  }
}
window.addEventListener("online", () => syncCloud());
window.addEventListener("offline", () => {
  if (cloud) status("离线 · 已保存到本地", "warning");
});
window.addEventListener("focus", () => {
  if (cloud && !body.inert && !pendingSync && !dialog.open) syncCloud();
});
