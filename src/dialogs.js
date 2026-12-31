function fail(e) {
  const message = e.name === "ZodError" ? "文件内容不符合设计格式，无法读取" : e.message;
  if (dialog.open) $("#dialogError").textContent = message;
  else toast(message);
}
function showDialog(head, html) {
  dialog.className = "";
  dialog.innerHTML = `<div class="head"><h2>${esc(head)}</h2><button aria-label="关闭" onclick="dialog.close()">${icon("x")}</button></div>${html}<div role="alert" id="dialogError"></div>`;
  dialog.showModal();
}
function modal(type) {
  const name = esc((coverTitle(s)?.text.split("\n")[0] || "未命名封面").slice(0, 80));
  const [, , w, h] = dimensions(s);
  if (type === "ratio") {
    return showDialog(
      "画布尺寸",
      ["小红书", "抖音", "B 站", "视频号", "通用"]
        .map(
          (p) =>
            `<h3 style="margin:15px 0 6px">${p}</h3><div class="row" style="flex-wrap:wrap">${presets.map(([platform, r], i) => (platform === p ? `<button class="line ${active(!s.custom && i === s.ratio)}" onclick="chooseRatio(${i})">${r}</button>` : "")).join("")}</div>`,
        )
        .join("") +
        `<h3>自定义像素</h3><div class="row"><input aria-label="宽度" type="number" id="customW" value="${w}">×<input aria-label="高度" type="number" id="customH" value="${h}"><button class="line" onclick="chooseRatio()">应用</button></div>`,
    );
  }
  if (type === "file" || type === "about") {
    if (cloud) return accountPanel();
    return showDialog(
      "本地工作区",
      `<p>照片、画布和模板保存在当前浏览器，不上传。清除站点数据会删除本地内容，建议连接文件夹备份。</p>
  <div class="row"><button class="line" onclick="newCanvas()">新建画布</button><button class="line" onclick="dialog.close();$('#upload').click()">导入照片</button></div>
  <h3>Agent 工作文件夹</h3><p>${directory ? "正在同步到 " + esc(directory.name) + "。删除图库照片不会删除文件夹内的原图。" : "选择一个专用目录，将图库原图、模板和当前画布复制到本地，供 Codex 或 Claude Code 使用。"}</p>
  ${window.showDirectoryPicker ? `<div class="row">${directory ? '<button class="line" onclick="disconnect()">断开同步</button>' : `${previousDirectory ? '<button class="line" onclick="connectFolder(true)">重新授权</button>' : ""}<button class="line" onclick="connectFolder()">连接工作文件夹</button>`}</div>` : "<p>此浏览器不支持文件夹授权，请使用桌面版 Chrome 或 Edge。</p>"}
  <div class="row"><button class="line" onclick="$('#recipeFile').click()">打开设计文件</button><button class="line" onclick="downloadRecipe()">下载设计文件</button></div><p>.cover.json 仅存排版，重开时需使用同一图库或配套工作文件夹。</p>${saveFailure ? '<button class="line" onclick="dialog.close();flush()">重新保存</button>' : ""}`,
    );
  }
  if (type === "save")
    return showDialog(
      "存为模板",
      `<label>模板名称<input id="tplName" maxlength="100" class="full" style="margin-block:9px" value="${name}"></label><p>${s.texts.filter((t) => t.shape == null).length} 个文字框 · ${counts[s.layout]} 个图片位置，套用时可逐项替换。</p><button class="full primary" onclick="saveTemplate()">保存模板</button>`,
    );
  const fmt = localStorage.getItem("format") || "jpeg",
    scale = Number(localStorage.getItem("scale")) || 1;
  showDialog(
    "导出图片",
    `<label class="row">文件名称<input id="fileName" maxlength="100" value="${name}"></label><label class="row">图片格式<select id="fmt" onchange="updateFormat()">${["jpeg", "png", "webp"].map((f) => `<option value="${f}" ${f === fmt ? "selected" : ""}>${f === "jpeg" ? "JPG" : f.toUpperCase()}</option>`).join("")}</select></label>
 <label class="row">分辨率<select id="resolution" onchange="updateFormat()">${["标准", "高清", "超高清"].map((t, i) => `<option value="${i + 1}" ${scale === i + 1 ? "selected" : ""}>${t} ${i + 1}× · ${w * (i + 1)} × ${h * (i + 1)}</option>`).join("")}<option value="0">自定义宽度</option></select></label>
 <label id="customResolution" class="row">宽度<input type="number" id="outputWidth" min="1" max="16384" value="${w}" oninput="updateFormat()"><small id="pxHeight"></small></label>
 <label class="row" id="qualityRow">图片质量<input type="range" min="10" max="100" value="${Number(localStorage.getItem("quality")) || 94}" id="quality" oninput="this.nextElementSibling.textContent=value+'%'"><small>${Number(localStorage.getItem("quality")) || 94}%</small></label>
 <label class="row" id="transRow"><input type="checkbox" id="transparent">透明画布底色</label>
 ${directory ? '<label class="row"><input type="checkbox" id="toFolder">保存到工作文件夹 exports/</label>' : ""}
 <p>${cloud ? "按云端压缩图" : "按原图"}渲染，不含选框和裁切参考线。${s.photo.slice(0, counts[s.layout]).some((p) => !p.id) ? "未填充的格子会留空。" : ""}</p><button id="download" class="primary full" onclick="exportImage()">${icon("download")}导出图片</button>`,
  );
  updateFormat();
}
function chooseRatio(i) {
  let custom = null;
  if (i == null) {
    custom = [+$("#customW").value, +$("#customH").value];
    if (custom.some((v) => !Number.isInteger(v) || v < 256 || v > 8192))
      return fail(new Error("宽高需为 256–8192 之间的整数"));
  }
  zoom = 1;
  crop = false;
  dialog.close();
  change({ ratio: i ?? s.ratio, custom });
}
function updateFormat() {
  const [, , w, h] = dimensions(s),
    png = $("#fmt").value === "png";
  $("#customResolution").style.display = +$("#resolution").value ? "none" : "flex";
  $("#pxHeight").textContent = "× " + Math.round((+$("#outputWidth").value * h) / w) + " px";
  $("#qualityRow").style.display = png ? "none" : "flex";
  $("#transRow").style.display = png ? "flex" : "none";
}
function cleanName(str) {
  return (
    str
      .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
      .trim()
      .slice(0, 100) || "封面"
  );
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function exportImage() {
  const button = $("#download");
  button.disabled = true;
  button.textContent = "正在渲染…";
  try {
    const format = $("#fmt").value,
      scale = +$("#resolution").value,
      quality = +$("#quality").value;
    const width = scale ? dimensions(s)[2] * scale : Math.round(+$("#outputWidth").value);
    const name = cleanName($("#fileName").value) + "." + (format === "jpeg" ? "jpg" : format);
    const toFolder = $("#toFolder")?.checked;
    const blob = await Maker.render(s, photos, {
      width,
      format,
      quality: quality / 100,
      transparent: format === "png" && $("#transparent").checked,
    });
    if (!dialog.open || !button.isConnected) return;
    if (toFolder) {
      await Maker.exportToFolder(directory, name, blob);
      toast("已保存到 exports/");
    } else download(blob, name);
    localStorage.setItem("format", format);
    localStorage.setItem("scale", scale);
    localStorage.setItem("quality", quality);
    dialog.close();
  } catch (e) {
    fail(e);
  } finally {
    button.disabled = false;
    button.textContent = "导出图片";
  }
}
function downloadRecipe() {
  const data = snapshot(),
    assets = data.gallery.filter((a) => s.photo.some((f) => f.id === a.id));
  download(
    new Blob([JSON.stringify({ doc: s, assets }, null, 2)], { type: "application/json" }),
    cleanName(coverTitle(s)?.text || "封面") + ".cover.json",
  );
  dialog.close();
}
$("#recipeFile").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    const { doc, assets } = Maker.recipe.parse(JSON.parse(await file.text()));
    if (doc.photo.some((f) => f.id && !photos[f.id] && !assets.some((a) => a.id === f.id)))
      throw new Error("设计文件缺少配套照片");
    await loadAssets(assets, directory);
    dialog.close();
    openDesign(doc);
  } catch (e) {
    fail(e);
  }
};
body.inert = true;
initialize();
