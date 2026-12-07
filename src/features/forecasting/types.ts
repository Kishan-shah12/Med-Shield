/**
 * @file Domain types for stockout prediction and expiry intelligence.
 * @author Kishan Sah (Owner)
 */

/**
 * Urgency classification for facility-medicine stock levels.
 */
export type UrgencyBand = 'Critical' | 'Warning' | 'Watch' | 'Healthy';

/**
 * Pure input required to forecast a single facility-medicine pair.
 */
export interface ForecastInput {
  readonly facilityId: string;
  readonly facilityName: string;
  readonly medicineId: string;
  readonly medicineName: string;
  readonly currentStock: number;
  readonly dailyConsumptionHistory: readonly number[];
  readonly daysUntilExpiry: number;
  readonly unitCostUsd: number;
  readonly safetyBufferDays: number;
  readonly leadTimeDays: number;
}

/**
 * Stockout prediction metrics for one facility-medicine pair.
 */
export interface StockoutPrediction {
  readonly burnRatePerDay: number;
  readonly daysOfStockRemaining: number;
  readonly stockoutDate: string | null;
  readonly safetyStockUnits: number;
  readonly urgency: UrgencyBand;
}

/**
 * Expiry intelligence metrics for one facility-medicine pair.
 */
export interface ExpiryAnalysis {
  readonly expiryDate: string;
  readonly projectedConsumedBeforeExpiry: number;
  readonly atRiskExpiringUnits: number;
  readonly wastageRiskUsd: number;
  readonly hasExpiryRisk: boolean;
}

/**
 * Combined forecast record for a facility-medicine inventory item.
 */
export interface FacilityMedicineForecast {
  readonly facilityId: string;
  readonly facilityName: string;
  readonly medicineId: string;
  readonly medicineName: string;
  readonly currentStock: number;
  readonly daysUntilExpiry: number;
  readonly safetyBufferDays: number;
  readonly leadTimeDays: number;
  readonly unitCostUsd: number;
  readonly stockout: StockoutPrediction;
  readonly expiry: ExpiryAnalysis;
}
