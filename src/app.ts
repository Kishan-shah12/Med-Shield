/**
 * @file Hono application wiring routes, security middleware, and dependency injection.
 * @author Kishan Sah (Owner)
 */
import { Hono, type MiddlewareHandler } from 'hono';
import { LIMITS } from './config/constants';
import { getSimulationPresets } from './config/presets';
import { generateDecisionIntelligence } from './features/assistant/service';
import type { DecisionBriefing, LlmPort } from './features/assistant/types';
import {
  normalizeSupplyDataset,
  type NormalizationResult,
} from './features/inventory/normalize';
import { SupplyPlanRequestSchema } from './features/inventory/schemas';
import { createTtlCache, type TtlCache } from './lib/cache';
import { systemClock, type Clock } from './lib/clock';
import { logger, type Logger } from './lib/logger';
import {
  admissionGateMiddleware,
  type AdmissionVariables,
} from './middleware/admission-gate';
import { createErrorHandler } from './middleware/error-handler';
import { rateLimiterMiddleware } from './middleware/rate-limiter';
import { securityHeadersMiddleware } from './middleware/security-headers';
import { computeSupplyPlan } from './plan-builder';

/**
 * Configurable dependencies for creating the MedShield Hono app.
 */
export interface AppDeps {
  readonly clock?: Clock;
  readonly logger?: Logger;
  readonly llmAdapters?: readonly LlmPort[];
  readonly decisionCache?: TtlCache<DecisionBriefing>;
  readonly rateLimitMax?: number;
}

interface ResolvedDeps {
  readonly clock: Clock;
  readonly log: Logger;
  readonly cache: TtlCache<DecisionBriefing>;
  readonly llmAdapters: readonly LlmPort[];
  readonly limiter: MiddlewareHandler;
}

function parseSupplyDataset(rawBody: unknown): NormalizationResult {
  const parsed = SupplyPlanRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; '),
    };
  }
  return normalizeSupplyDataset(parsed.data);
}

function registerPostRoutes(
  app: Hono<{ Variables: AdmissionVariables }>,
  deps: ResolvedDeps,
): void {
  const gate = admissionGateMiddleware();

  app.post('/api/supply-plan', gate, deps.limiter, (c) => {
    const result = parseSupplyDataset(c.get('parsedBody'));
    if (!result.ok) {
      return c.json({ error: result.error }, 400);
    }
    return c.json(computeSupplyPlan(result.data, deps.clock));
  });

  app.post('/api/decision-intelligence', gate, deps.limiter, async (c) => {
    const result = parseSupplyDataset(c.get('parsedBody'));
    if (!result.ok) {
      return c.json({ error: result.error }, 400);
    }
    const plan = computeSupplyPlan(result.data, deps.clock);
    const briefing = await generateDecisionIntelligence(
      {
        forecasts: plan.forecasts,
        transfers: plan.transfers,
        purchaseOrders: plan.purchaseOrders,
        notes: result.data.notes,
      },
      { llmAdapters: deps.llmAdapters, cache: deps.cache, logger: deps.log },
    );
    return c.json(briefing);
  });
}

/**
 * Creates a configured Hono application instance for MedShield.
 */
export function createApp(deps: AppDeps = {}): Hono<{ Variables: AdmissionVariables }> {
  const clock = deps.clock ?? systemClock;
  const log = deps.logger ?? logger;
  const cache =
    deps.decisionCache ??
    createTtlCache<DecisionBriefing>(LIMITS.cacheMaxEntries, LIMITS.cacheTtlMs, clock);
  const llmAdapters = deps.llmAdapters ?? [];
  const limiter = rateLimiterMiddleware({
    maxRequests: deps.rateLimitMax ?? LIMITS.rateLimitMax,
    windowMs: LIMITS.rateLimitWindowMs,
    clock,
  });

  const app = new Hono<{ Variables: AdmissionVariables }>();
  app.onError(createErrorHandler(log));
  app.use('*', securityHeadersMiddleware());
  app.get('/api/health', limiter, (c) => c.json({ status: 'ok', service: 'medshield' }));
  app.get('/api/presets', limiter, (c) => c.json({ presets: getSimulationPresets() }));
  registerPostRoutes(app, { clock, log, cache, llmAdapters, limiter });
  app.notFound((c) => c.json({ error: 'Not found' }, 404));
  return app;
}
