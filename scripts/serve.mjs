import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
const port = Number(process.env.PORT || 3000),
  base = path.resolve("dist");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
};
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost"),
        demo = url.pathname === "/demo" || url.pathname === "/demo/";
      if (url.pathname === "/dev/bridge.js") {
        res.writeHead(200, {
          "Content-Type": mime[".js"],
          "Cache-Control": "no-store",
        });
        res.end(await readFile("dev/bridge.js"));
        return;
      }
      const target = path.resolve(
        base,
        "." +
          (demo
            ? "/index.html"
            : url.pathname === "/"
              ? "/index.html"
              : decodeURIComponent(url.pathname)),
      );
      if (!target.startsWith(base + path.sep)) {
        res.writeHead(403);
        res.end();
        return;
      }
      let data = await readFile(target);
      if (demo)
        data = data
          .toString()
          .replace(
            '<script defer src="./app.js"></script>',
            '<script src="/dev/bridge.js"></script><script defer src="/app.js"></script>',
          )
          .replace('href="./style.css"', 'href="/style.css"');
      res.writeHead(200, {
        "Content-Type":
          mime[path.extname(target)] || "application/octet-stream",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(data);
    } catch (_) {
      res.writeHead(404);
      res.end("Not found");
    }
  })
  .listen(port, "0.0.0.0", () =>
    console.log(
      `Flower development server on port ${port}; /demo uses the separate browser adapter; / is production.`,
    ),
  );
