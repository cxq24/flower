import { readFile, readdir, stat } from "node:fs/promises";
import assert from "node:assert/strict";
const html = await readFile("dist/index.html", "utf8"),
  js = await readFile("dist/app.js", "utf8");
assert(
  !/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/i.test(html),
  "No inline scripts",
);
assert(!/\son\w+\s*=|javascript:/i.test(html), "No inline handlers");
assert(
  !/localStorage|sessionStorage|indexedDB|__SAVE_FAIL__|florist\.demo/.test(js),
  "No browser-storage fallback or test bridge in production",
);
assert(
  !/\beval\s*\(|new Function\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket/.test(
    js,
  ),
  "No prohibited external services/dynamic execution",
);
let bytes = 0,
  count = 0;
async function scan(dir) {
  for (const f of await readdir(dir, { withFileTypes: true })) {
    const p = `${dir}/${f.name}`;
    if (f.isDirectory()) await scan(p);
    else {
      assert(
        /\.(html|css|js|svg|png|jpe?g|webp|gif|woff2?|json)$/.test(p),
        `Allowed package file: ${p}`,
      );
      bytes += (await stat(p)).size;
      count++;
    }
  }
}
await scan("dist");
assert.equal((await readdir("dist/flowers")).length, 16);
console.log(
  `Package checks passed: ${count} files, ${bytes} uncompressed bytes. Official upload-page Skill validation remains required.`,
);
