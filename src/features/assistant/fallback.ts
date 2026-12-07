/**
 * @file Deterministic rule-based Decision Intelligence fallback explainer.
 * @author Kishan Sah (Owner)
 */
import type { DecisionBriefing, SupplyPlanFactSheet } from './types';

function buildRiskLines(factSheet: SupplyPlanFactSheet): string[] {
  const risks: string[] = [];
  for (const f of factSheet.forecasts) {
    if (f.stockout.urgency === 'Critical' || f.stockout.urgency === 'Warning') {
      risks.push(
        `${f.facilityName} (${f.medicineName}): ${f.stockout.urgency} stockout risk with ${String(f.currentStock)} units at ${String(f.stockout.burnRatePerDay)} units/day (${String(f.stockout.daysOfStockRemaining)} days remaining).`,
      );
    }
    if (f.expiry.hasExpiryRisk) {
      risks.push(
        `${f.facilityName} (${f.medicineName}): ${String(f.expiry.atRiskExpiringUnits)} units at risk of expiring in ${String(f.daysUntilExpiry)} days ($${String(f.expiry.wastageRiskUsd)} wastage risk).`,
      );
    }
  }
  return risks;
}

function buildActionLines(factSheet: SupplyPlanFactSheet): string[] {
  const actions: string[] = [];
  for (const t of factSheet.transfers) {
    actions.push(
      `Transfer ${String(t.unitsToTransfer)} units of ${t.medicineName} from ${t.sourceFacilityName} to ${t.targetFacilityName} (+${String(t.daysOfCoverageGained)} days coverage, ${String(t.expirySavedUnits)} expiry units saved).`,
    );
  }
  for (const po of factSheet.purchaseOrders) {
    actions.push(
      `Procure ${String(po.orderQuantity)} units of ${po.medicineName} for ${po.facilityName} ($${String(po.estimatedCostUsd)}, ${String(po.leadTimeDays)}-day lead time).`,
    );
  }
  return actions;
}

/**
 * Generates a 100% deterministic, Number-Firewall-safe briefing from computed facts.
 */
export function buildDeterministicBriefing(
  factSheet: SupplyPlanFactSheet,
  injectionDetected: boolean,
  cached: boolean,
): DecisionBriefing {
  const keyRisks = buildRiskLines(factSheet);
  const recommendedActions = buildActionLines(factSheet);
  const criticalCount = factSheet.forecasts.filter(
    (f) => f.stockout.urgency === 'Critical',
  ).length;
  const transferCount = factSheet.transfers.length;
  const poCount = factSheet.purchaseOrders.length;

  const summary =
    criticalCount === 0 && keyRisks.length === 0
      ? 'All facilities are currently within healthy stock and expiry thresholds.'
      : `Detected ${String(criticalCount)} critical stockout alert(s). Recommended ${String(transferCount)} inter-facility transfer(s) and ${String(poCount)} purchase order(s) to stabilize supply.`;

  return {
    mode: 'deterministic-fallback',
    modelUsed: 'deterministic-rule-engine-v1',
    summary,
    keyRisks,
    recommendedActions,
    firewallPassed: true,
    promptInjectionDetected: injectionDetected,
    cached,
  };
}
