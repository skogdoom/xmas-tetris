// Minimal static server for local play. Listens on this computer only,
// unless HOST=0.0.0.0 is set to let a phone on the same network in.
// Usage: node tools/serve.js [folder]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { images } from './images.js';

const project = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(project, process.argv[2] ?? '.') + sep;
const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '127.0.0.1';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = normalize(join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)));
    if (!file.startsWith(root) || file.includes(`${sep}.`)) throw new Error('outside root');
    // The icons are painted on request here, and saved as files by the build.
    const body = images[file.slice(root.length)]?.() ?? await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).listen(port, host, () => console.log(`X-tris: http://localhost:${port}`));
