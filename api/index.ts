/**
 * @file Edge / Web Fetch API composition root for Vercel Edge Runtime.
 * @author Kishan Sah (Owner)
 */
import { createApp } from '../src/app';
import { createGeminiAdapter } from '../src/features/assistant/gemini-adapter';

/**
 * Vercel Edge Runtime configuration.
 */
export const config = {
  runtime: 'edge',
} as const;

const geminiKey = process.env['GEMINI_API_KEY'];
const app = createApp({
  llmAdapters: geminiKey ? [createGeminiAdapter(geminiKey)] : [],
});

/**
 * Normalizes x-forwarded-host and x-forwarded-proto so sameOriginOnly checks the public origin.
 */
export function normalizeEdgeRequest(request: Request): Request {
  const fwdHost = request.headers.get('x-forwarded-host');
  if (!fwdHost) {
    return request;
  }
  const url = new URL(request.url);
  const fwdProto = request.headers.get('x-forwarded-proto');
  if (fwdProto) {
    url.protocol = `${fwdProto.replace(/:$/, '')}:`;
  }
  url.host = fwdHost;
  return new Request(url.toString(), request);
}

/**
 * Standard Web Fetch API handler function invoked by Vercel Edge Runtime.
 */
export default function handler(request: Request): Response | Promise<Response> {
  return app.fetch(normalizeEdgeRequest(request));
}
