/**
 * @file Deterministic stockout prediction: weighted burn rate, DoS, safety stock, and urgency.
 * @author Kishan Sah (Owner)
 */
import { SUPPLY_DEFAULTS, URGENCY_THRESHOLDS } from '../../config/constants';
import type { Clock } from '../../lib/clock';
import type { ForecastInput, StockoutPrediction, UrgencyBand } from './types';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Computes exponentially weighted daily consumption (newest day weighted highest).
 */
export function computeWeightedBurnRate(history: readonly number[]): number {
  if (history.length === 0) {
    return 0;
  }
  const decay = SUPPLY_DEFAULTS.maxDailyBurnWeightDecay;
  let weightedSum = 0;
  let totalWeight = 0;
  let idx = 0;
  for (const val of history) {
    const weight = Math.pow(decay, history.length - 1 - idx);
    weightedSum += val * weight;
    totalWeight += weight;
    idx += 1;
  }
  return round2(weightedSum / totalWeight);
}

/**
 * Classifies Days of Stock Remaining into an urgency band.
 */
export function classifyUrgency(daysOfStock: number): UrgencyBand {
  if (daysOfStock <= URGENCY_THRESHOLDS.criticalDays) {
    return 'Critical';
  }
  if (daysOfStock <= URGENCY_THRESHOLDS.warningDays) {
    return 'Warning';
  }
  if (daysOfStock <= URGENCY_THRESHOLDS.watchDays) {
    return 'Watch';
  }
  return 'Healthy';
}

/**
 * Predicts stockout date, days remaining, safety stock, and urgency for an inventory item.
 */
export function predictStockout(input: ForecastInput, clock: Clock): StockoutPrediction {
  const burnRatePerDay = computeWeightedBurnRate(input.dailyConsumptionHistory);
  const safetyStockUnits = Math.ceil(burnRatePerDay * input.safetyBufferDays);

  if (burnRatePerDay <= 0) {
    return {
      burnRatePerDay: 0,
      daysOfStockRemaining: SUPPLY_DEFAULTS.forecastHorizonDays,
      stockoutDate: null,
      safetyStockUnits: 0,
      urgency: 'Healthy',
    };
  }

  const daysOfStockRemaining = round2(input.currentStock / burnRatePerDay);
  const stockoutDate = clock.addDaysIso(Math.floor(daysOfStockRemaining));
  return {
    burnRatePerDay,
    daysOfStockRemaining,
    stockoutDate,
    safetyStockUnits,
    urgency: classifyUrgency(daysOfStockRemaining),
  };
}
