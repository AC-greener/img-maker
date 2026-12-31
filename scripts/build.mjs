import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist");
for (const file of [
  "index.html",
  "style.css",
  "app.js",
  "icons.js",
  "library.js",
  "dialogs.js",
  "projects.js",
  "cloud.js",
  "sw.js",
  "issue-panel.js",
  "fonts",
  "_headers",
])
  await cp("src/" + file, "dist/" + file, { recursive: true });
for (const file of ["fonts", "lucide-LICENSE.txt"])
  await cp("prototype/" + file, "dist/" + file, { recursive: true });
await build({
  entryPoints: ["src/core.ts"],
  bundle: true,
  format: "iife",
  globalName: "Maker",
  target: "es2022",
  minify: true,
  outfile: "dist/core.js",
});
