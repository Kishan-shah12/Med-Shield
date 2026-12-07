/**
 * @file AI Decision Intelligence service with caching, timeout, Number Firewall, and fallback.
 * @author Kishan Sah (Owner)
 */
import { LIMITS } from '../../config/constants';
import type { TtlCache } from '../../lib/cache';
import { computeContentKey } from '../../lib/content-key';
import type { Logger } from '../../lib/logger';
import { withTimeout } from '../../lib/timeout';
import { buildDeterministicBriefing } from './fallback';
import { collectAllowedNumbers, verifyNumberFirewall } from './number-firewall';
import { buildDecisionPrompt } from './prompt-builder';
import {
  DecisionBriefingSchema,
  type DecisionBriefing,
  type LlmPort,
  type SupplyPlanFactSheet,
} from './types';

/**
 * Dependencies injected into the Decision Intelligence service.
 */
export interface AssistantDeps {
  readonly llmAdapters: readonly LlmPort[];
  readonly cache: TtlCache<DecisionBriefing>;
  readonly logger: Logger;
}

async function tryLlmAdapter(
  adapter: LlmPort,
  prompt: string,
  ctx: { readonly allowed: ReadonlySet<number>; readonly logger: Logger },
): Promise<{ readonly summary: string; readonly modelUsed: string } | undefined> {
  try {
    const raw = await withTimeout(
      (signal) => adapter.generate(prompt, signal),
      LIMITS.aiTimeoutMs,
    );
    const firewall = verifyNumberFirewall(raw, ctx.allowed);
    if (!firewall.passed) {
      ctx.logger.warn('ai_number_firewall_rejected', {
        model: adapter.modelName,
        rejectedCount: firewall.unverifiedNumbers.length,
      });
      return undefined;
    }
    return { summary: raw.trim(), modelUsed: adapter.modelName };
  } catch (err) {
    ctx.logger.warn('ai_adapter_failed', {
      model: adapter.modelName,
      reason: String(err),
    });
    return undefined;
  }
}

async function resolveBriefing(
  factSheet: SupplyPlanFactSheet,
  deps: AssistantDeps,
): Promise<DecisionBriefing> {
  const { prompt, injectionDetected } = buildDecisionPrompt(factSheet);
  if (injectionDetected) {
    deps.logger.warn('prompt_injection_detected', { source: 'operator_notes' });
  }
  const allowed = collectAllowedNumbers(factSheet);
  for (const adapter of deps.llmAdapters.slice(0, LIMITS.aiMaxAttempts)) {
    const result = await tryLlmAdapter(adapter, prompt, { allowed, logger: deps.logger });
    if (result) {
      const base = buildDeterministicBriefing(factSheet, injectionDetected, false);
      return {
        ...base,
        mode: 'llm',
        modelUsed: result.modelUsed,
        summary: result.summary,
      };
    }
  }
  return buildDeterministicBriefing(factSheet, injectionDetected, false);
}

/**
 * Generates an AI Decision Intelligence briefing with Number Firewall and deterministic fallback.
 */
export async function generateDecisionIntelligence(
  factSheet: SupplyPlanFactSheet,
  deps: AssistantDeps,
): Promise<DecisionBriefing> {
  const cacheKey = await computeContentKey(factSheet);
  const existing = deps.cache.get(cacheKey);
  if (existing) {
    const validated = DecisionBriefingSchema.safeParse(existing);
    if (validated.success) {
      return { ...validated.data, cached: true };
    }
  }
  const briefing = await resolveBriefing(factSheet, deps);
  deps.cache.set(cacheKey, briefing);
  return briefing;
}
