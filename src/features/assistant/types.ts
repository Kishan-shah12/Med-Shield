/**
 * @file Domain types, Zod cache schema, and LLM port interface for AI Decision Intelligence.
 * @author Kishan Sah (Owner)
 */
import { z } from 'zod';
import type { FacilityMedicineForecast } from '../forecasting/types';
import type { PurchaseOrderRecommendation } from '../procurement/planner';
import type { TransferProposal } from '../redistribution/types';

/**
 * Deterministic fact-sheet input for AI Decision Intelligence.
 */
export interface SupplyPlanFactSheet {
  readonly forecasts: readonly FacilityMedicineForecast[];
  readonly transfers: readonly TransferProposal[];
  readonly purchaseOrders: readonly PurchaseOrderRecommendation[];
  readonly notes: string;
}

/**
 * Strict Zod schema used to validate cached DecisionBriefing entries before reuse.
 */
export const DecisionBriefingSchema = z
  .object({
    mode: z.enum(['llm', 'deterministic-fallback']),
    modelUsed: z.string().min(1),
    summary: z.string().min(1),
    keyRisks: z.array(z.string()),
    recommendedActions: z.array(z.string()),
    firewallPassed: z.boolean(),
    promptInjectionDetected: z.boolean(),
    cached: z.boolean(),
  })
  .strict();

/**
 * Structured AI Decision Intelligence response.
 */
export type DecisionBriefing = z.infer<typeof DecisionBriefingSchema>;

/**
 * Port interface for pluggable LLM text generation adapters.
 */
export interface LlmPort {
  readonly modelName: string;
  readonly generate: (prompt: string, signal: AbortSignal) => Promise<string>;
}
