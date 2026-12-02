// Serveur local : node dev.js puis http://localhost:3000 (GEMINI_API_KEY facultative).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import analyse from './api/analyse.js';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.csv': 'text/csv; charset=utf-8', '.svg': 'image/svg+xml' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/analyse') {
    let b = ''; for await (const c of req) b += c;
    req.body = b ? JSON.parse(b) : {};
    res.status = (s) => { res.statusCode = s; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    return analyse(req, res);
  }
  try {
    const f = join('public', url.pathname === '/' ? 'index.html' : url.pathname);
    res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream');
    res.end(await readFile(f));
  } catch { res.statusCode = 404; res.end('404'); }
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
