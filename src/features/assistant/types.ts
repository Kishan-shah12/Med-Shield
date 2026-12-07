/**
 * @file Domain types and LLM port interface for AI Decision Intelligence.
 */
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
 * Structured AI Decision Intelligence response.
 */
export interface DecisionBriefing {
  readonly mode: 'llm' | 'deterministic-fallback';
  readonly modelUsed: string;
  readonly summary: string;
  readonly keyRisks: readonly string[];
  readonly recommendedActions: readonly string[];
  readonly firewallPassed: boolean;
  readonly promptInjectionDetected: boolean;
  readonly cached: boolean;
}

/**
 * Port interface for pluggable LLM text generation adapters.
 */
export interface LlmPort {
  readonly modelName: string;
  readonly generate: (prompt: string, signal: AbortSignal) => Promise<string>;
}
