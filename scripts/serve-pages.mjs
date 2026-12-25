/** Serves out/ under its base path the way GitHub Pages does. For tests and local previews. */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const root = resolve("out");
const base = process.env.PAGES_BASE_PATH ?? "/punchlinevault-app";
const port = Number(process.env.PORT ?? 3200);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  let file = join(root, decodeURIComponent(pathname.slice(base.length)));
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!pathname.endsWith("/")) {
      response.writeHead(301, { Location: `${pathname}/` }).end();
      return;
    }
    file = join(file, "index.html");
  }
  const inside = pathname.startsWith(`${base}/`) && file.startsWith(root + sep);
  const found = inside && existsSync(file);
  if (!found) file = join(root, "404.html");
  response.writeHead(found ? 200 : 404, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}).listen(port, () => console.log(`http://localhost:${port}${base}/`));
