/**
 * @file Deterministic supply-plan orchestrator combining forecasting, redistribution, and procurement.
 * @author Kishan Sah (Owner)
 */
import type { Clock } from './lib/clock';
import { forecastInventoryItem } from './features/forecasting/expiry';
import type { FacilityMedicineForecast } from './features/forecasting/types';
import type { ValidatedSupplyDataset } from './features/inventory/normalize';
import {
  generateProcurementPlan,
  type PurchaseOrderRecommendation,
} from './features/procurement/planner';
import { generateRedistributionProposals } from './features/redistribution/matcher';
import type { TransferProposal } from './features/redistribution/types';

/**
 * Aggregate KPI summary for a computed supply plan.
 */
export interface SupplyPlanKpiSummary {
  readonly totalFacilities: number;
  readonly totalMedicines: number;
  readonly criticalAlerts: number;
  readonly warningAlerts: number;
  readonly totalAtRiskExpiringUnits: number;
  readonly totalWastageRiskUsd: number;
  readonly totalTransferProposals: number;
  readonly totalUnitsRedistributed: number;
  readonly totalPurchaseOrders: number;
  readonly totalProcurementCostUsd: number;
}

/**
 * Complete deterministic supply-plan response payload.
 */
export interface SupplyPlanResponse {
  readonly generatedAt: string;
  readonly summary: SupplyPlanKpiSummary;
  readonly forecasts: readonly FacilityMedicineForecast[];
  readonly transfers: readonly TransferProposal[];
  readonly purchaseOrders: readonly PurchaseOrderRecommendation[];
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function buildForecasts(
  dataset: ValidatedSupplyDataset,
  clock: Clock,
): FacilityMedicineForecast[] {
  const results: FacilityMedicineForecast[] = [];
  for (const row of dataset.inventory) {
    const fac = dataset.facilityById.get(row.facilityId);
    const med = dataset.medicineById.get(row.medicineId);
    if (!fac || !med) {
      continue;
    }
    const input = {
      facilityId: fac.id,
      facilityName: fac.name,
      medicineId: med.id,
      medicineName: med.name,
      currentStock: row.currentStock,
      dailyConsumptionHistory: row.dailyConsumptionHistory,
      daysUntilExpiry: row.daysUntilExpiry,
      unitCostUsd: med.unitCostUsd,
      safetyBufferDays: med.safetyBufferDays,
      leadTimeDays: med.leadTimeDays,
    };
    results.push(forecastInventoryItem(input, clock));
  }
  return results;
}

function buildKpiSummary(
  dataset: ValidatedSupplyDataset,
  forecasts: readonly FacilityMedicineForecast[],
  actions: {
    readonly transfers: readonly TransferProposal[];
    readonly purchaseOrders: readonly PurchaseOrderRecommendation[];
  },
): SupplyPlanKpiSummary {
  const { transfers, purchaseOrders } = actions;
  return {
    totalFacilities: dataset.facilities.length,
    totalMedicines: dataset.medicines.length,
    criticalAlerts: forecasts.filter((f) => f.stockout.urgency === 'Critical').length,
    warningAlerts: forecasts.filter((f) => f.stockout.urgency === 'Warning').length,
    totalAtRiskExpiringUnits: forecasts.reduce(
      (s, f) => s + f.expiry.atRiskExpiringUnits,
      0,
    ),
    totalWastageRiskUsd: round2(
      forecasts.reduce((s, f) => s + f.expiry.wastageRiskUsd, 0),
    ),
    totalTransferProposals: transfers.length,
    totalUnitsRedistributed: transfers.reduce((s, t) => s + t.unitsToTransfer, 0),
    totalPurchaseOrders: purchaseOrders.length,
    totalProcurementCostUsd: round2(
      purchaseOrders.reduce((s, po) => s + po.estimatedCostUsd, 0),
    ),
  };
}

/**
 * Executes the full deterministic supply intelligence pipeline.
 */
export function computeSupplyPlan(
  dataset: ValidatedSupplyDataset,
  clock: Clock,
): SupplyPlanResponse {
  const forecasts = buildForecasts(dataset, clock);
  const transfers = generateRedistributionProposals(forecasts, dataset);
  const purchaseOrders = generateProcurementPlan(forecasts, transfers);
  const summary = buildKpiSummary(dataset, forecasts, { transfers, purchaseOrders });

  return {
    generatedAt: clock.todayIsoDate(),
    summary,
    forecasts,
    transfers,
    purchaseOrders,
  };
}
