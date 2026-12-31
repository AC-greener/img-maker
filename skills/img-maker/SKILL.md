---
name: img-maker
description: 使用 img-maker 仓库的 CLI，基于本地工作文件夹或经授权的私人云端项目、图库和模板制作、批量导出或更新封面。支持日杂排版。
---

1. 在 img-maker 仓库根目录执行。先读 `docs/AGENT.md`；缺少构建产物时使用 `pnpm install --frozen-lockfile && pnpm build`。如果无法定位仓库或工作目录，先询问用户。
2. 默认使用用户指定的本地文件夹。仅当用户明确要求使用云端时才传 `--cloud`。云端需要运行环境已设置 `IMG_MAKER_TOKEN`，不要打印、记录、索取明文或把它写入文件。不要把照片、设计或输出放进仓库发布目录。
3. 用 `pnpm cover list --dir "$WORK"` 或 `pnpm cover list --cloud` 确认所需项目、模板、照片及替换顺序。避免在回复中列出无关私人信息。禁止直接修改数据库和工作区清单。
4. 用 `pnpm cover render --dir "$WORK" ...` 生成成品和 `.cover.json`。云端使用 `--cloud --project <ID>` 或 `--template <名称>`，以 `--photo cloud:<ID>` 引用已有图库照片。默认只导出，不改云端。仅按明确授权上传照片或使用 `--save <名称>` 新建。原地覆盖必须明确指定 `--project <ID> --update`，先确认用户确实要覆盖该项目。
5. 核对成品比例、裁切、文字及可读性，交付成品和设计文件路径；云端写入成功时附项目 ID。若同步失败，区分已成功的本地导出和未完成的写入。
