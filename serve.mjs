import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".js": "text/javascript",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".gz": "application/gzip",
};
export const server = createServer(async (req, res) => {
  let path = req.url.split("?")[0].replace(/^\/carrier-tycoon\//, "/");
  if (path === "/") path = "/index.html";
  if (/^\/[\w.-]+$/.test(path))
    try {
      const data = await readFile("dist" + path);
      res.setHeader(
        "Content-Type",
        (types[extname(path)] || "text/plain") + "; charset=utf-8",
      );
      res.end(data);
      return;
    } catch {}
  res.writeHead(404).end();
}).listen(Number(process.env.PORT || 3000), "0.0.0.0");
