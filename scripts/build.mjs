import { build } from "esbuild";
import { rm, mkdir, copyFile, cp } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/app.js"],
  outfile: "dist/app.js",
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2017", "chrome61"],
  minify: true,
  sourcemap: false,
  legalComments: "none",
});
await build({
  entryPoints: ["public/style.css"],
  outfile: "dist/style.css",
  target: ["chrome61"],
  minify: true,
  sourcemap: false,
  legalComments: "none",
});
await copyFile("index.html", "dist/index.html");
await cp("public/flowers", "dist/flowers", { recursive: true });
console.log(
  "Built dist/: ES2017 / Chrome 61, classic external script, 30 bundled illustrations.",
);
