# 用 Agent 生成封面

## 本地模式（默认）

先在正式站点「文件 → 连接工作文件夹」选专用目录，等顶栏显示「已同步到文件夹」。需要套用模板时，先存一个模板。将该目录和用于替换的照片路径提供给 Codex 或 Claude Code。无需另启网页或本地服务。

示例指令：**使用 img-maker 工作文件夹里的「街头」模板，把前三格换成我选的三张照片，标题改为「街头人像的三个构图技巧」，输出两倍 PNG 和可编辑设计。不要改当前画布。**

### Agent 操作约定

- 在此仓库下执行。依赖 Node 24、pnpm 10 和本机 Google Chrome。缺少依赖或构建产物时运行 `pnpm install --frozen-lockfile && pnpm build`。不要将图库、工作文件夹、用户照片或输出放进 `dist/`。不上传任何内容。
- 先 `pnpm cover list --dir "$WORK"`，确认模板名、图片槽数量、文字顺序。`WORK` 为用户指定的工作文件夹绝对路径。只使用已授权的文件。不要直接编辑 `workspace.json`。
- `--template` 省略时基于最近落盘的当前画布创建副本；`--layout` 为 list 返回数组的从零开始索引。`--photo` 按格子顺序替换并居中裁切，未指定的位置保留原图；`--text` 按可见文字层的创建/排列顺序替换，超出数量则新建文字框。多次传参可替换多个位置。`--scale` 取 1/2/3，`--format` 取 png/jpg/webp。`--output` 只填不带扩展名的文件名，重名拒绝覆盖。

```sh
pnpm cover render --dir "$WORK" --template '街头' \
  --photo '/path/1.jpg' --photo '/path/2.jpg' --photo '/path/3.jpg' \
  --text '街头人像的三个构图技巧' --scale 2 --format png --output '街头-01'
```

### 日杂排版

`pnpm cover list` 无需工作文件夹也可查看 `magazines`（版式名、风格、是否整版及可替换文字顺序）、`poems`（主题、日语和中文释义）、`palettes`（颜色名）、`ornaments`（装饰列表）。

```sh
pnpm cover render --dir "$WORK" --magazine '生活月刊' \
  --photo '/path/lake.jpg' --text '風の中で。' --output '湖畔月刊'
```

- `--magazine` 保留当前画布或 `--template` 指定模板的照片、比例与布局，**只在输出副本中清空原文字、装饰和杂志留白**，再套用内置版式。如果只是换图改字，保留已编辑的日杂图层，请省略 `--magazine`。
- 用 `--text` 按列表顺序替换文字，可直接传 `poems` 中的日文。日期、地点和署名是普通文字，不解析 EXIF，不推测或编造拍摄信息。
- `--ornament 12` 追加写真印章（编号从 0 开始，可重复传参，在画布中间竖向排列）。`--palette '墨黑'` 统一设置输出副本的文字和装饰颜色；省略则保留自动明暗或预设颜色。检查浅色留白上的对比度。
- 批量任务同样支持 `"magazine":"生活月刊"`、`"palette":"墨黑"`、`"ornament":[12]`。

### 批量和交付

- 批量：用 `pnpm cover render --dir "$WORK" --batch /path/jobs.json`，参数文件为以下形式。先向用户说明份数和输出位置。图片路径相对于命令执行目录或使用绝对路径。

```json
[
  {"template":"街头", "photo":["/path/a.jpg"], "text":["街头人像"], "output":"街头-A"},
  {"template":"街头", "photo":["/path/b.jpg"], "text":["自然光人像"], "output":"街头-B", "scale":2}
]
```

- 命令把新增原图按内容摘要放入 `gallery/`，在 `exports/` 创建成品和 `.cover.json`，不改浏览器选区、当前画布或模板。检查成品后交付两个文件的路径。需要精修时，网页连接同一工作文件夹后打开 `.cover.json`。跨设备请复制整个工作文件夹。


## 私人云端（需明确授权）

登录后从「我的账号 → Agent 授权」生成令牌（只显示一次，90 天有效，重发或撤销后旧令牌立即失效）。由用户通过安全的环境配置注入 `IMG_MAKER_TOKEN`，不要打印令牌、写进仓库或放进聊天和 CLI 参数。令牌拥有整个私人工作区的读写权限；网页退出不会撤销令牌。可复用说明见 [SKILL.md](../skills/img-maker/SKILL.md)。

```sh
pnpm cover list --cloud
# 只导出，基于指定项目，不修改云端
pnpm cover render --cloud --dir "$WORK" --project "$PROJECT_ID" --output '封面预览'
# 将用户授权的图片压缩并加入图库
pnpm cover upload --cloud --photo '/path/a.jpg'
# 新建云端项目，使用图库照片和模板，同时生成本地成品和设计文件
pnpm cover render --cloud --dir "$WORK" --template '街头' --ratio 3:4 \
  --photo "cloud:$PHOTO_ID" --text '街头人像' --save '街头人像第一期'
# 仅在明确授权覆盖时使用
pnpm cover render --cloud --dir "$WORK" --project "$PROJECT_ID" --update --text '新标题'
```

`--cloud` 默认读当前项目；`--dir` 在云端模式只决定本地 `exports/` 的位置。指定 `--save` 或 `--update` 时，传入的本地照片也会压缩并加入云端图库。仅导出时传入的新照片不会上传，`.cover.json` 不嵌入图像，未保存到图库的照片需另行保留。涉及同一项目的同步以最后一次写入为准。不要把图库列表或用户照片发送给无关服务。
