/**
 * @file Deterministic medicine expiry intelligence: at-risk expiring units and wastage value.
 * @author Kishan Sah (Owner)
 */
import type { Clock } from '../../lib/clock';
import type { ExpiryAnalysis, FacilityMedicineForecast, ForecastInput } from './types';
import { predictStockout } from './stockout';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes local consumption before expiry and identifies at-risk expiring units.
 */
export function analyzeExpiry(
  input: ForecastInput,
  burnRatePerDay: number,
  clock: Clock,
): ExpiryAnalysis {
  const projectedConsumed = Math.min(
    input.currentStock,
    round2(burnRatePerDay * input.daysUntilExpiry),
  );
  const atRiskExpiringUnits = Math.max(
    0,
    Math.floor(input.currentStock - projectedConsumed),
  );
  const wastageRiskUsd = round2(atRiskExpiringUnits * input.unitCostUsd);

  return {
    expiryDate: clock.addDaysIso(input.daysUntilExpiry),
    projectedConsumedBeforeExpiry: projectedConsumed,
    atRiskExpiringUnits,
    wastageRiskUsd,
    hasExpiryRisk: atRiskExpiringUnits > 0,
  };
}

/**
 * Runs both stockout prediction and expiry analysis for a single inventory item.
 */
export function forecastInventoryItem(
  input: ForecastInput,
  clock: Clock,
): FacilityMedicineForecast {
  const stockout = predictStockout(input, clock);
  const expiry = analyzeExpiry(input, stockout.burnRatePerDay, clock);
  return {
    facilityId: input.facilityId,
    facilityName: input.facilityName,
    medicineId: input.medicineId,
    medicineName: input.medicineName,
    currentStock: input.currentStock,
    daysUntilExpiry: input.daysUntilExpiry,
    safetyBufferDays: input.safetyBufferDays,
    leadTimeDays: input.leadTimeDays,
    unitCostUsd: input.unitCostUsd,
    stockout,
    expiry,
  };
}
