/**
 * @file Local Node.js HTTP server composition root serving API routes and static assets.
 * @author Kishan Sah (Owner)
 */
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage } from 'node:http';
import { extname, resolve } from 'node:path';
import { createApp } from './app';
import { createGeminiAdapter } from './features/assistant/gemini-adapter';
import { logger } from './lib/logger';

const MIME_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

const PUBLIC_DIR = resolve(import.meta.dirname, '..', 'public');
const geminiKey = process.env['GEMINI_API_KEY'];
const app = createApp({
  llmAdapters: geminiKey ? [createGeminiAdapter(geminiKey)] : [],
});

async function serveStatic(pathname: string): Promise<Response> {
  const safeRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const fullPath = resolve(PUBLIC_DIR, safeRel);
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    return new Response('Forbidden', { status: 403 });
  }
  try {
    const content = await readFile(fullPath);
    const mime = MIME_TYPES[extname(fullPath)] ?? 'application/octet-stream';
    return new Response(content, { status: 200, headers: { 'Content-Type': mime } });
  } catch {
    return new Response('Not Found', { status: 404 });
  }
}

async function readNodeBody(req: IncomingMessage): Promise<string | undefined> {
  if (req.method !== 'POST' && req.method !== 'PUT') {
    return undefined;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function handleNodeRequest(
  req: IncomingMessage,
  port: number,
): Promise<{
  readonly status: number;
  readonly headers: Record<string, string>;
  readonly body: Buffer;
}> {
  const url = `http://localhost:${String(port)}${req.url ?? '/'}`;
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') {
      headers.set(k, v);
    }
  }
  const body = await readNodeBody(req);
  const webReq = new Request(url, { method: req.method ?? 'GET', headers, body });
  const path = new URL(url).pathname;
  const response = path.startsWith('/api/')
    ? await app.fetch(webReq)
    : await serveStatic(path);
  return {
    status: response.status,
    headers: Object.fromEntries(response.headers.entries()),
    body: Buffer.from(await response.arrayBuffer()),
  };
}

function startLocalServer(port: number): void {
  const server = createServer((req, res) => {
    void handleNodeRequest(req, port).then((out) => {
      res.writeHead(out.status, out.headers);
      res.end(out.body);
    });
  });
  server.listen(port, () => {
    logger.info('server_listening', { port });
  });
}

startLocalServer(Number(process.env['PORT'] ?? 3000));
