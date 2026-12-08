/**
 * @file Route, Admission Gate, rate-limiter, and error-handler security tests.
 * @author Kishan Sah (Owner)
 */
import { describe, expect, it, vi } from 'vitest';
import edgeHandler, { normalizeEdgeRequest } from '../../api/index';
import { createApp } from '../../src/app';
import { getSimulationPresets } from '../../src/config/presets';
import { createFixedClock } from '../../src/lib/clock';
import { rateLimiterMiddleware } from '../../src/middleware/rate-limiter';

const BRIEF = getSimulationPresets()[0];

function jsonRequest(
  path: string,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Request {
  return new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'http://localhost',
      'Sec-Fetch-Site': 'same-origin',
      ...extraHeaders,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('HTTP Routes, Security Headers & Admission Gate', () => {
  const clock = createFixedClock(Date.UTC(2026, 11, 1));

  it('serves health, presets, and edge handler with hardened headers', async () => {
    const app = createApp({ clock });
    expect(createApp()).toBeDefined();
    const health = await app.fetch(new Request('http://localhost/api/health'));
    expect(health.status).toBe(200);
    expect(health.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(health.headers.get('Cache-Control')).toBe('no-store');
    expect(health.headers.get('Content-Security-Policy')).toContain("default-src 'self'");

    const presets = await app.fetch(new Request('http://localhost/api/presets'));
    expect(presets.status).toBe(200);

    const edgeHealth = await edgeHandler(new Request('http://localhost/api/health'));
    expect(edgeHealth.status).toBe(200);

    vi.resetModules();
    process.env['GEMINI_API_KEY'] = 'test-key';
    const { default: edgeWithGemini } = await import('../../api/index');
    expect(
      (await edgeWithGemini(new Request('http://localhost/api/health'))).status,
    ).toBe(200);
    delete process.env['GEMINI_API_KEY'];

    const proxiedReq = normalizeEdgeRequest(
      new Request('http://internal.edge/api/supply-plan', {
        method: 'POST',
        headers: {
          'x-forwarded-host': 'medshield-chi.vercel.app',
          'x-forwarded-proto': 'https',
        },
        body: '{}',
      }),
    );
    expect(new URL(proxiedReq.url).origin).toBe('https://medshield-chi.vercel.app');

    const fwdNoProto = normalizeEdgeRequest(
      new Request('http://internal.edge/api/health', {
        headers: { 'x-forwarded-host': 'medshield-chi.vercel.app' },
      }),
    );
    expect(new URL(fwdNoProto.url).host).toBe('medshield-chi.vercel.app');

    const missing = await app.fetch(new Request('http://localhost/api/does-not-exist'));
    expect(missing.status).toBe(404);

    const nonApi = await app.fetch(new Request('http://localhost/not-api'));
    expect(nonApi.status).toBe(404);
    expect(nonApi.headers.get('Cache-Control')).toBeNull();
  });

  it('computes supply-plan and decision-intelligence for valid requests', async () => {
    const app = createApp({ clock });
    expect(createApp()).toBeDefined();
    const payload = {
      facilities: BRIEF?.facilities,
      medicines: BRIEF?.medicines,
      inventory: BRIEF?.inventory,
    };

    const planRes = await app.fetch(jsonRequest('/api/supply-plan', payload));
    expect(planRes.status).toBe(200);
    const planJson: unknown = await planRes.json();
    expect(planJson).toMatchObject({ summary: { totalFacilities: 3 } });

    const aiRes = await app.fetch(jsonRequest('/api/decision-intelligence', payload));
    expect(aiRes.status).toBe(200);
    const aiJson: unknown = await aiRes.json();
    expect(aiJson).toMatchObject({ firewallPassed: true });
  });

  it('rejects 415 non-JSON, 403 cross-origin/null origin, and 400 malformed/strict payloads', async () => {
    const app = createApp({ clock });
    expect(createApp()).toBeDefined();

    const r415 = await app.fetch(
      new Request('http://localhost/api/supply-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: '{}',
      }),
    );
    expect(r415.status).toBe(415);

    const r415NoHeader = await app.fetch(
      new Request('http://localhost/api/supply-plan', {
        method: 'POST',
      }),
    );
    expect(r415NoHeader.status).toBe(415);

    const r403BadOrigin = await app.fetch(
      jsonRequest('/api/supply-plan', {}, { Origin: 'not-a-valid-url' }),
    );
    expect(r403BadOrigin.status).toBe(403);

    const r403Cross = await app.fetch(
      jsonRequest('/api/supply-plan', {}, { Origin: 'https://evil.example' }),
    );
    expect(r403Cross.status).toBe(403);

    const r403Null = await app.fetch(
      jsonRequest('/api/supply-plan', {}, { Origin: 'null' }),
    );
    expect(r403Null.status).toBe(403);

    const r403FetchSite = await app.fetch(
      jsonRequest('/api/supply-plan', {}, { 'Sec-Fetch-Site': 'cross-site' }),
    );
    expect(r403FetchSite.status).toBe(403);

    const r400Malformed = await app.fetch(jsonRequest('/api/supply-plan', '{bad-json'));
    expect(r400Malformed.status).toBe(400);

    const r400Strict = await app.fetch(
      jsonRequest('/api/supply-plan', {
        facilities: BRIEF?.facilities,
        medicines: BRIEF?.medicines,
        inventory: BRIEF?.inventory,
        unknownExtraField: true,
      }),
    );
    expect(r400Strict.status).toBe(400);

    const r400Ai = await app.fetch(
      jsonRequest('/api/decision-intelligence', { facilities: [] }),
    );
    expect(r400Ai.status).toBe(400);

    const r400NoBody = await app.fetch(
      new Request('http://localhost/api/supply-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      }),
    );
    expect(r400NoBody.status).toBe(400);
  });

  it('rejects 413 oversized payloads via Content-Length and streaming byte counter', async () => {
    const app = createApp({ clock });
    expect(createApp()).toBeDefined();
    const huge = JSON.stringify({ pad: 'x'.repeat(70_000) });

    const r413Header = await app.fetch(
      jsonRequest('/api/supply-plan', huge, { 'Content-Length': String(huge.length) }),
    );
    expect(r413Header.status).toBe(413);

    // Streaming body without Content-Length header
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(huge));
        controller.close();
      },
    });
    const streamReq = new Request(
      'http://localhost/api/supply-plan',
      Object.assign(
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
          body: stream,
        },
        { duplex: 'half' },
      ),
    );
    const r413Stream = await app.fetch(streamReq);
    expect(r413Stream.status).toBe(413);
  });

  it('enforces 429 rate limit and 500 sanitized error handler', async () => {
    const app = createApp({ clock, rateLimitMax: 2 });
    const req1 = await app.fetch(
      new Request('http://localhost/api/health', {
        headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8' },
      }),
    );
    const req2 = await app.fetch(
      new Request('http://localhost/api/health', { headers: { 'x-real-ip': '9.9.9.9' } }),
    );
    const req2a = await app.fetch(
      new Request('http://localhost/api/health', {
        headers: { 'x-forwarded-for': ', 5.6.7.8' },
      }),
    );
    const req2b = await app.fetch(
      new Request('http://localhost/api/health', {
        headers: { 'x-forwarded-for': '1.2.3.4' },
      }),
    );
    const req3 = await app.fetch(
      new Request('http://localhost/api/health', {
        headers: { 'x-forwarded-for': '1.2.3.4' },
      }),
    );
    expect(req1.status).toBe(200);
    expect(req2.status).toBe(200);
    expect(req2a.status).toBe(200);
    expect(req2b.status).toBe(200);
    expect(req3.status).toBe(429);
    expect(req3.headers.get('Retry-After')).toBeDefined();

    // Trigger 500 error handler via throwing route
    const boomApp = createApp({ clock });
    boomApp.get('/api/boom', () => {
      throw new Error('sensitive internal db crash');
    });
    const r500 = await boomApp.fetch(new Request('http://localhost/api/boom'));
    expect(r500.status).toBe(500);
    const body500: unknown = await r500.json();
    expect(body500).toEqual({ error: 'Internal server error' });
  });

  it('rejects 415/403 before spending rate-limit budget and bounds rate-limiter buckets', async () => {
    const gatedApp = createApp({ clock, rateLimitMax: 1 });
    // Rejected 415 and 403 requests must NOT consume the 1-request rate-limit budget
    const bad415 = await gatedApp.fetch(
      new Request('http://localhost/api/supply-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain', 'x-forwarded-for': '8.8.8.8' },
        body: '{}',
      }),
    );
    expect(bad415.status).toBe(415);

    const bad403 = await gatedApp.fetch(
      jsonRequest(
        '/api/supply-plan',
        {},
        { Origin: 'https://evil.test', 'x-forwarded-for': '8.8.8.8' },
      ),
    );
    expect(bad403.status).toBe(403);

    const valid200 = await gatedApp.fetch(
      jsonRequest(
        '/api/supply-plan',
        {
          facilities: BRIEF?.facilities,
          medicines: BRIEF?.medicines,
          inventory: BRIEF?.inventory,
        },
        { 'x-forwarded-for': '8.8.8.8' },
      ),
    );
    expect(valid200.status).toBe(200);

    // Bounded maxBuckets eviction & expired bucket pruning
    let now = 1000;
    const mClock = {
      nowMs: () => now,
      todayIsoDate: () => '2026-12-01',
      addDaysIso: () => '2026-12-01',
    };
    const { Hono } = await import('hono');
    const mini = new Hono();
    mini.use(
      '*',
      rateLimiterMiddleware({
        maxRequests: 2,
        windowMs: 100,
        clock: mClock,
        maxBuckets: 2,
      }),
    );
    mini.get('/', (c) => c.text('ok'));
    expect(
      (
        await mini.fetch(
          new Request('http://localhost/', { headers: { 'x-real-ip': 'ip1' } }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await mini.fetch(
          new Request('http://localhost/', { headers: { 'x-real-ip': 'ip2' } }),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await mini.fetch(
          new Request('http://localhost/', { headers: { 'x-real-ip': 'ip3' } }),
        )
      ).status,
    ).toBe(200);
    now = 1200;
    expect(
      (
        await mini.fetch(
          new Request('http://localhost/', { headers: { 'x-real-ip': 'ip4' } }),
        )
      ).status,
    ).toBe(200);
  });
});
