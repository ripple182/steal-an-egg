// Tiny static server: `npm start`, then open http://localhost:5173
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
export const serve = port => new Promise((ok, no) => { const s = http.createServer(async (q, r) => {
  try { const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(root, p === '/' ? 'index.html' : p);
    if (!f.startsWith(root + path.sep)) throw 0;
    const b = await readFile(f); r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(b);
  } catch { r.writeHead(404); r.end('not found'); } }); s.on('error', no); s.listen(port, '127.0.0.1', () => ok(s)); });
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const port = +process.env.PORT || 5173; await serve(port); console.log(`Steal an Egg: http://localhost:${port}`); }
