# img-maker · 桌面封面制作

正式入口：**[https://img-maker.pages.dev/](https://img-maker.pages.dev/)**，建议桌面 Chrome / Edge。`prototype/index.html` 是旧的交互演示，不是正式入口，不能保存或下载。

## 制作与复用

1. 导入照片，或把多张原图拖进页面。空格自动填充；有图时可直接拖入指定格子替换。更换布局保留已有构图。拖动照片调整位置，滚轮缩放，拖进另一格交换，拖到外部松开取消。布局面板调间距（默认 0）、外边距、圆角及底色。
2. 在文字面板添加独立文字框，右侧输入标题。字体列表按当前内容预览，悬停试用，点击应用。右侧字号滑杆与数字框双向同步（12–300），拖动滑杆只产生一次撤销记录。拖动文字或形状时，粉色虚线标出画布中心，靠近任一中轴 6 屏幕像素内自动吸附并变成实线。松开后辅助线消失，不参与导出。可从图层面板更改叠放顺序、隐藏或删除。左侧元素提供形状和渐变蒙版。
3. 「存为模板」保存一份独立快照。下次在模板面板点选，更换照片和文字，预览后应用。模板不会随实例改变。底栏的参考比例只用于预览，不出现在成品中。
4. 导出 JPG / PNG / WebP，可选 1–3 倍或自定义宽度，PNG 可选透明底。访客模式按原图渲染，单张上限 4800 万像素、长边 16384 像素；内存不足时请降低尺寸。

## 日杂排版

导入照片、确定画布比例后，点左侧 **日杂排版**。缩略图使用当前照片和裁切，10 种风格各有 2 组文字和 1 套整版。

- **文字组合**直接叠加；**整版模板**保留照片和拼图，加入刊头与留白，并将底色设为白色、关闭蒙版、清零外边距与圆角。选中已有日杂组合时，套用新版式默认替换这组，也可勾选叠加。留白属于画布，可单独移除。
- 单击选整组，拖动定位，右侧可相对缩放、旋转、选 8 种颜色或按各层背景明暗自动选黑白。双击单独编辑文字或装饰，点「返回组合」恢复整组编辑。解组后可在「图层」勾选多个独立图层重新组合。
- 竖排可调每列字数、列间距、字间距和换列方向，换行手动分列。短双位数字合排，拉丁字母侧排。文案库提供 7 个主题、21 条带中文释义的日语文案，选中文字后点文案可保留样式替换内容，否则新建竖排文字。长文案请检查是否需要调小字号或分列。
- **装饰**提供 18 个选项。署名、地点、日期都是示例文字，手动修改，不读取 EXIF，也无需个人资料。条码仅装饰用。修改后可「存为模板」复用。

## 项目与数据保存

再次打开时恢复上次编辑的项目。点击 **我的项目** 查看缩略图、重命名、复制或永久删除；点击 **新建画布**，可从平台尺寸、自定义尺寸、我的模板、日杂模板或已有项目开始。移出图库不会破坏引用照片的项目和模板，取消最后一个引用后清理。撤销只在当前编辑会话内有效，请勿同时在多个标签页编辑。

- **访客**：不需要登录，项目、模板和导入的原图仅保存在当前浏览器的 IndexedDB，不发送到服务器。不同浏览器或域名不互通，清除站点数据可能丢失作品。
- **私人云端（需先[启用登录](docs/CLOUD.md)）**：仅允许指定邮箱登录。与访客数据隔离，不自动上传历史作品。访客可在「我的项目」选择单个项目保存到云端，复制项目及其关联照片，保留本地副本。云端照片在浏览器转 WebP（质量 92%、长边最多 4096 像素，不放大），另存最长边 400 像素缩略图，按内容去重。云端导出使用压缩图，请自行保管原片。
- 云端编辑先存本机，停下约 2 秒后同步。离线时可继续编辑已缓存的项目，恢复网络后自动同步；未缓存的照片和字体仍需要联网。不同设备对同一项目的更改以后保存到服务器的版本为准，无版本历史。退出将清除本机私人缓存并恢复访客工作区，退出前先确认同步成功。

### 本地文件夹备份

需要长期备份或让 Agent 操作时，在 **文件 → 连接工作文件夹** 选择一个专用空目录，等待「已同步到文件夹」。网页将把现有图库原图、模板、画布复制进去并在编辑时更新。请勿选择站点发布目录、公共目录或不希望同步的网盘。`workspace.json` 是工作区清单，`gallery/` 下的文件名为原图内容摘要，`exports/` 为成品和可重开设计。浏览器图库删除不删除工作文件夹内已复制的原图。权限过期可重新授权。打开已有工作区若有版本差异，确认后使用其当前画布并合并模板和图库；建议操作前备份整个目录。

## Codex / Claude Code

仅使用网页无需安装任何工具。Agent 操作指南和批量示例见 [docs/AGENT.md](docs/AGENT.md)。使用者自行决定向 Agent 授权哪些文件。CLI 默认不改母版或当前画布；云端写入需显式指定。可复用的 [Agent Skill](skills/img-maker/SKILL.md) 随仓库提供。选择「文件 → 打开设计文件」载入生成的 `.cover.json`，需同一图库或关联工作文件夹；设计文件本身不含原图。

## 开发与测试

Node 24、pnpm 10。`pnpm install --frozen-lockfile`，`pnpm test`（TypeScript、构建和单元测试），`pnpm preview`（仅在本机 5173 端口预览构建产物）。修改源码后需重新构建。已安装 Chrome、uv 时，可在预览期间运行：

```sh
uv run --with playwright --with pillow python tests/browser.py
uv run --with playwright --with pillow python tests/magazine.py
uv run --with playwright --with pillow python tests/projects.py
# 或针对指定的正式站点，在临时无头浏览器中测试
uv run --with playwright --with pillow python tests/browser.py https://img-maker.pages.dev/
uv run --with playwright --with pillow python tests/magazine.py https://img-maker.pages.dev/
```

测试用独立临时浏览器和浏览器私有文件系统目录模拟系统目录选择结果，不访问真实用户工作文件夹。示例照片仅用于原型与测试。`pnpm build` 生成 `dist/`；在仓库根目录连同 `functions/` 一并发布：`wrangler pages deploy dist --project-name img-maker --branch main`。不在项目内保存 Cloudflare 凭据。

## 实现范围

前端采用 HTML/CSS/JS、TypeScript 共享模型、Canvas 2D、Zod 和 IndexedDB。可选私人云端采用 Pages Functions、D1（项目和元数据）、私有 R2（照片和缩略图）和独立登录 Worker。CLI 运行本机无头 Chrome，调用同一渲染器。`docs/PRD.md`、`docs/ARCHITECTURE.md` 是需求与候选方案，不是已交付清单。尚未实现任意拆分/合并格子、自由图片叠层、局部富文本与弧形字、网页批量生成、外部变更请求队列和自动冲突合并。

## 字体来源

字体随站点以 WOFF2 分发，预览按需加载，无第三方字体请求。SIL OFL 1.1 许可与版权声明随字体发布在 `fonts/`。原有 0–7 号字体来自 Google Fonts（站酷小薇、马善政、Noto Sans SC、Noto Serif SC、站酷庆科黄油、站酷快乐、刘建毛草、志莽行书），Noto 取 400 字重。下表为追加的选项；编号用于模板与 Agent 设计文件，已保存的编号不变。

| 编号 | 编辑器名称 | 原始项目及版本 | 分发说明 |
| --- | --- | --- | --- |
| 8 | 得意黑 | [Smiley Sans 2.0.1](https://github.com/atelier-anchor/smiley-sans/releases/tag/v2.0.1) | 原版 `SmileySans-Oblique.ttf.woff2` |
| 9 | 霞鹜文楷 | [LXGW WenKai Lite 1.531](https://github.com/lxgw/LxgwWenKai-Lite) | Regular，仅转网页格式，见 `wenkai-LICENSE.txt` 附加授权 |
| 10 | 霞鹜漫黑 | [LXGW Marker Gothic 1.001](https://github.com/google/fonts/tree/main/ofl/lxgwmarkergothic) | Regular，TTF 转 WOFF2 |
| 11 | 思源黑体 · 特粗 | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | 900 字重，和 2 号共用 `notosanssc-LICENSE.txt` |
| 12 | 龙藏体 | [Long Cang 2.001](https://github.com/google/fonts/tree/main/ofl/longcang) | Regular，TTF 转 WOFF2 |
| 13 | 缝合像素体 | [Fusion Pixel 2026.11.10](https://github.com/TakWolf/fusion-pixel-font/releases/tag/2026.11.10) | 12px 比例简中原版 WOFF2，附各上游授权 |
| 14 | 日系 · しっぽり明朝 | [Shippori Mincho](https://github.com/google/fonts/tree/main/ofl/shipporimincho) | Regular，TTF 转 WOFF2 |
| 15 | 日系 · Zen 角黑 | [Zen Kaku Gothic New](https://github.com/google/fonts/tree/main/ofl/zenkakugothicnew) | Medium，TTF 转 WOFF2 |

图标来自 Lucide，附带许可文件。
