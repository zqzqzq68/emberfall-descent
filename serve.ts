// A tiny static server for play-testing: `node serve.ts` serves game/ at
// http://localhost:8080 with no dependencies and no network beyond loopback.

import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), "game");
const port = Number(process.env.PORT || 8080);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer((request, response) => {
  const url = new URL(request.url || "/", "http://localhost");
  const relative = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(gameRoot, relative === "/" || relative === "." ? "index.html" : relative);
  try {
    if (!statSync(filePath).isFile()) throw new Error("not a file");
    const body = readFileSync(filePath);
    response.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("not found");
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log("Emberfall Descent at http://localhost:" + port + " (try ?scene=battle, ?scene=map, ?scene=reward, ?scene=boss)");
});
