// Local development server for the "AI 글쓰기 교실" app.
//
// The app is designed for Vercel: a static frontend (index.html/script.js/style.css)
// plus serverless functions in ./api that export `default async function handler(req, res)`
// and rely on `req.body` being parsed and `res.status().json()` being available.
//
// Since there is no Vercel runtime locally, this zero-dependency harness (Node built-ins
// only) reproduces just enough of that contract: it serves the static files and maps
// POST /api/<name> to ./api/<name>.js, providing the parsed body and an Express-like
// response shim so the same serverless handlers run unmodified.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve(raw);
      }
    });
  });
}

function makeResShim(nodeRes) {
  const shim = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(obj) {
      const payload = JSON.stringify(obj);
      nodeRes.writeHead(this.statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
      nodeRes.end(payload);
      return this;
    },
    send(data) {
      nodeRes.writeHead(this.statusCode);
      nodeRes.end(data);
      return this;
    },
  };
  return shim;
}

async function handleApi(req, nodeRes, routeName) {
  const handlerPath = path.join(__dirname, 'api', `${routeName}.js`);
  if (!existsSync(handlerPath)) {
    nodeRes.writeHead(404, { 'Content-Type': 'application/json' });
    nodeRes.end(JSON.stringify({ message: `No API route: ${routeName}` }));
    return;
  }

  const mod = await import(pathToFileURL(handlerPath).href);
  const handler = mod.default;
  const body = await readBody(req);
  const reqShim = { method: req.method, headers: req.headers, body, url: req.url };
  const resShim = makeResShim(nodeRes);
  try {
    await handler(reqShim, resShim);
  } catch (err) {
    console.error('Handler error:', err);
    if (!nodeRes.headersSent) {
      nodeRes.writeHead(500, { 'Content-Type': 'application/json' });
      nodeRes.end(JSON.stringify({ message: `Internal Server Error: ${err.message}` }));
    }
  }
}

async function handleStatic(req, nodeRes, urlPath) {
  let filePath = urlPath === '/' ? '/index.html' : urlPath;
  filePath = path.join(__dirname, path.normalize(filePath).replace(/^(\.\.[/\\])+/, ''));
  if (!existsSync(filePath)) {
    nodeRes.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    nodeRes.end('Not Found');
    return;
  }
  const ext = path.extname(filePath);
  const data = await readFile(filePath);
  nodeRes.writeHead(200, { 'Content-Type': STATIC_TYPES[ext] || 'application/octet-stream' });
  nodeRes.end(data);
}

const server = http.createServer(async (req, nodeRes) => {
  const urlPath = decodeURIComponent(new URL(req.url, `http://${req.headers.host}`).pathname);
  if (urlPath.startsWith('/api/')) {
    const routeName = urlPath.slice('/api/'.length).replace(/\/+$/, '');
    await handleApi(req, nodeRes, routeName);
    return;
  }
  await handleStatic(req, nodeRes, urlPath);
});

server.listen(PORT, () => {
  console.log(`Dev server running at http://localhost:${PORT}`);
  console.log(`  Static: index.html, script.js, style.css`);
  console.log(`  API:    POST /api/generateStory, /api/generateImage, /api/getFeedback`);
  if (!process.env.GEMINI_API_KEY) {
    console.warn('  WARNING: GEMINI_API_KEY is not set — story/feedback generation will fail.');
  }
});
