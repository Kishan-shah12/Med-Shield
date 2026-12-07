/**
 * @file Intelligent procurement planning: computes purchase orders for uncovered demand.
 * @author Kishan Sah (Owner)
 */
import type { FacilityMedicineForecast, UrgencyBand } from '../forecasting/types';

/**
 * Minimal incoming transfer interface required for procurement calculations.
 */
export interface IncomingTransfer {
  readonly targetFacilityId: string;
  readonly medicineId: string;
  readonly unitsToTransfer: number;
}

/**
 * Actionable purchase order recommendation when redistribution cannot cover demand.
 */
export interface PurchaseOrderRecommendation {
  readonly id: string;
  readonly facilityId: string;
  readonly facilityName: string;
  readonly medicineId: string;
  readonly medicineName: string;
  readonly urgency: UrgencyBand;
  readonly expectedLeadTimeDemand: number;
  readonly safetyBufferUnits: number;
  readonly currentStock: number;
  readonly incomingTransferUnits: number;
  readonly orderQuantity: number;
  readonly estimatedCostUsd: number;
  readonly leadTimeDays: number;
  readonly formulaExplanation: string;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function sumIncoming(
  facilityId: string,
  medicineId: string,
  transfers: readonly IncomingTransfer[],
): number {
  return transfers
    .filter((t) => t.targetFacilityId === facilityId && t.medicineId === medicineId)
    .reduce((sum, t) => sum + t.unitsToTransfer, 0);
}

function buildOrderForForecast(
  forecast: FacilityMedicineForecast,
  transfers: readonly IncomingTransfer[],
): PurchaseOrderRecommendation | undefined {
  const incoming = sumIncoming(forecast.facilityId, forecast.medicineId, transfers);
  const leadDemand = Math.ceil(forecast.stockout.burnRatePerDay * forecast.leadTimeDays);
  const safety = forecast.stockout.safetyStockUnits;
  const stock = Math.floor(forecast.currentStock);
  const qty = Math.max(0, leadDemand + safety - (stock + incoming));
  if (qty <= 0) return undefined;
  const formula = `Order = (${String(leadDemand)} lead-time demand + ${String(safety)} safety buffer) - (${String(stock)} stock + ${String(incoming)} incoming) = ${String(qty)} units.`;
  return {
    id: `po-${forecast.facilityId}-${forecast.medicineId}`,
    facilityId: forecast.facilityId,
    facilityName: forecast.facilityName,
    medicineId: forecast.medicineId,
    medicineName: forecast.medicineName,
    urgency: forecast.stockout.urgency,
    expectedLeadTimeDemand: leadDemand,
    safetyBufferUnits: safety,
    currentStock: forecast.currentStock,
    incomingTransferUnits: incoming,
    orderQuantity: qty,
    estimatedCostUsd: round2(qty * forecast.unitCostUsd),
    leadTimeDays: forecast.leadTimeDays,
    formulaExplanation: formula,
  };
}

/**
 * Generates purchase orders using:
 * (Expected Demand during Lead Time + Safety Buffer) - (Current Stock + Incoming Transfers).
 */
export function generateProcurementPlan(
  forecasts: readonly FacilityMedicineForecast[],
  transfers: readonly IncomingTransfer[],
): readonly PurchaseOrderRecommendation[] {
  const orders: PurchaseOrderRecommendation[] = [];
  for (const forecast of forecasts) {
    const order = buildOrderForForecast(forecast, transfers);
    if (order) orders.push(order);
  }
  return orders;
}
