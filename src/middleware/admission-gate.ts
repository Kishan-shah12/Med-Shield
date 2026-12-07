/**
 * @file Chain-of-Responsibility Admission Gate for POST /api/* routes.
 * @author Kishan Sah (Owner)
 */
import type { Context, MiddlewareHandler } from 'hono';
import { LIMITS } from '../config/constants';

/**
 * Context variables populated by the admission gate.
 */
export interface AdmissionVariables {
  parsedBody: unknown;
}

function isJsonContentType(contentType: string | undefined): boolean {
  if (!contentType) {
    return false;
  }
  const mime = contentType.split(';')[0]?.trim().toLowerCase();
  return mime === 'application/json';
}

function isSameOriginRequest(c: Context): boolean {
  const fetchSite = c.req.header('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }
  const origin = c.req.header('origin');
  if (!origin) {
    return true;
  }
  if (origin === 'null') {
    return false;
  }
  try {
    const requestOrigin = new URL(c.req.url).origin;
    return new URL(origin).origin === requestOrigin;
  } catch {
    return false;
  }
}

async function readStreamWithLimit(
  body: ReadableStream<Uint8Array>,
  maxBytes: number,
): Promise<{ readonly ok: true; readonly text: string } | { readonly ok: false }> {
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (let reading = true; reading;) {
    const { done, value } = await reader.read();
    if (done) {
      reading = false;
      continue;
    }
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return { ok: false };
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, text: new TextDecoder().decode(combined) };
}

async function readBoundedBody(
  c: Context,
  maxBytes: number,
): Promise<
  | { readonly status: 200; readonly text: string }
  | { readonly status: 413 | 400; readonly error: string }
> {
  const contentLength = c.req.header('content-length');
  if (contentLength !== undefined && Number(contentLength) > maxBytes) {
    return { status: 413, error: 'Payload exceeds maximum allowed size' };
  }
  const body = c.req.raw.body;
  if (!body) {
    return { status: 400, error: 'Request body is required' };
  }
  const streamed = await readStreamWithLimit(body, maxBytes);
  if (!streamed.ok) {
    return { status: 413, error: 'Payload exceeds maximum allowed size' };
  }
  return { status: 200, text: streamed.text };
}

/**
 * Enforces JSON content-type (415), same-origin CSRF check (403), and streaming size limit (413).
 */
export function admissionGateMiddleware(
  maxBytes: number = LIMITS.maxPayloadBytes,
): MiddlewareHandler<{ Variables: AdmissionVariables }> {
  return async (c, next) => {
    if (!isJsonContentType(c.req.header('content-type'))) {
      return c.json({ error: 'Unsupported Media Type: expected application/json' }, 415);
    }
    if (!isSameOriginRequest(c)) {
      return c.json({ error: 'Forbidden: cross-origin request rejected' }, 403);
    }
    const readResult = await readBoundedBody(c, maxBytes);
    if (readResult.status !== 200) {
      return c.json({ error: readResult.error }, readResult.status);
    }
    try {
      const parsed: unknown = JSON.parse(readResult.text);
      c.set('parsedBody', parsed);
    } catch {
      return c.json({ error: 'Malformed JSON payload' }, 400);
    }
    await next();
  };
}
