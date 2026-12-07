/**
 * @file Number Firewall ensuring AI narratives never invent or alter deterministic numbers.
 * @author Kishan Sah (Owner)
 */
import type { SupplyPlanFactSheet } from './types';

function addNumber(set: Set<number>, val: number): void {
  if (Number.isFinite(val)) {
    set.add(Math.round(val * 100) / 100);
  }
}

/**
 * Extracts the complete set of ground-truth numbers from the deterministic fact sheet.
 */
export function collectAllowedNumbers(
  factSheet: SupplyPlanFactSheet,
): ReadonlySet<number> {
  const allowed = new Set<number>();
  for (const f of factSheet.forecasts) {
    addNumber(allowed, f.currentStock);
    addNumber(allowed, f.daysUntilExpiry);
    addNumber(allowed, f.stockout.burnRatePerDay);
    addNumber(allowed, f.stockout.daysOfStockRemaining);
    addNumber(allowed, f.stockout.safetyStockUnits);
    addNumber(allowed, f.expiry.atRiskExpiringUnits);
    addNumber(allowed, f.expiry.wastageRiskUsd);
  }
  for (const t of factSheet.transfers) {
    addNumber(allowed, t.unitsToTransfer);
    addNumber(allowed, t.daysOfCoverageGained);
    addNumber(allowed, t.expirySavedUnits);
    addNumber(allowed, t.distanceKm);
  }
  for (const po of factSheet.purchaseOrders) {
    addNumber(allowed, po.orderQuantity);
    addNumber(allowed, po.estimatedCostUsd);
    addNumber(allowed, po.leadTimeDays);
    addNumber(allowed, po.expectedLeadTimeDemand);
    addNumber(allowed, po.safetyBufferUnits);
    addNumber(allowed, po.incomingTransferUnits);
  }
  return allowed;
}

/**
 * Verifies that every numeric token in an AI narrative exists in the allowed fact sheet.
 */
export function verifyNumberFirewall(
  narrative: string,
  allowed: ReadonlySet<number>,
): { readonly passed: boolean; readonly unverifiedNumbers: readonly number[] } {
  const matches = narrative.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const unverified: number[] = [];

  for (const token of matches) {
    const parsed = Math.round(Number(token) * 100) / 100;
    if (!allowed.has(parsed)) {
      unverified.push(parsed);
    }
  }

  return {
    passed: unverified.length === 0,
    unverifiedNumbers: unverified,
  };
}
