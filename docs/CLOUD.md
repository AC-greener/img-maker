# 私人云端部署

公开编辑器为 `img-maker.pages.dev`。只有独立的 `img-maker-login` Worker 被 Cloudflare Access 保护，不能给整个公开站加登录墙。此应用是**单用户**工作区，所有会话共享一个数据库和私有桶；不能通过添加其他邮箱来做多用户隔离。

## 部署与启用

1. 在项目根目录安装依赖并运行 `pnpm test`。检查 `wrangler.jsonc`、`login/wrangler.jsonc` 指向相同的 D1（`img-maker-workspace`），仅 Pages 正式环境绑定私有 R2 `img-maker-private`。保持桶的公开访问关闭。迁移：`wrangler d1 migrations apply img-maker-workspace --remote`。
2. `wrangler deploy --config login/wrangler.jsonc`，在独立 Worker 的 workers.dev 路由启用 Cloudflare Access，仅允许指定的一个邮箱使用 One-time PIN。确认无 Bypass 策略，记录团队域名和该应用的 AUD。若更换域名，需同时修改登录回跳、CLI 地址和下方配置。
3. 分别通过 `wrangler secret put OWNER_EMAIL --config login/wrangler.jsonc`、`wrangler secret put TEAM_DOMAIN --config login/wrangler.jsonc`、`wrangler secret put POLICY_AUD --config login/wrangler.jsonc` 交互配置。TEAM_DOMAIN 格式为 `https://<团队名>.cloudflareaccess.com`，不带尾斜杠。Worker 用团队公钥验证 Access JWT 的签名、有效期、签发方、受众和邮箱。不把这些配置或令牌放进 Git。
4. 在仓库根目录执行 `wrangler pages deploy dist --project-name img-maker --branch main`，一并部署 `functions/`。确认未登录请求 `/api/state` 返回 401、未认证访问登录 Worker 会进入 Access，而不是直接返回票据。确认身份保护和三项配置后，才执行：

```sh
wrangler d1 execute img-maker-workspace --remote --command="INSERT OR REPLACE INTO config(name,value) VALUES('login','https://img-maker-login.zhu15929774304.workers.dev')"
```

5. 用指定邮箱验证登录、退出和再次登录。回跳票据绑定发起浏览器，90 秒内仅可使用一次；会话有效期 7 天。登录未启用时公开编辑不受影响。删除 `config` 中的 `login` 只关闭新登录入口；如需紧急撤销所有已颁发会话和 Agent 令牌，另需清理 `identity`。云端离线缓存不是加密保险箱，共享电脑使用完请主动退出。

## 本地测试

`pnpm build` 后执行 `wrangler d1 migrations apply img-maker-workspace --local` 和 `wrangler pages dev dist --port 5173`（不使用远程绑定）。另开终端运行：

```sh
CHECK_CLI=1 uv run --with playwright --with pillow python -u tests/cloud.py
```

此测试向本地 D1 写测试票据，并在本地 R2 建立测试图片。只允许用独立本地开发数据，不能指向正式站。验证码投递和真实 Access 跳转需单独验收。
