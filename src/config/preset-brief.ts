/**
 * @file Default 3-facility, 3-medicine baseline preset matching the problem brief.
 * @author Kishan Sah (Owner)
 */
import type { PresetInventoryRow, SimulationPreset } from './preset-types';

function row(
  facilityId: string,
  medicineId: string,
  metrics: readonly [number, number, number],
): PresetInventoryRow {
  const [currentStock, burn, daysUntilExpiry] = metrics;
  return {
    facilityId,
    medicineId,
    currentStock,
    dailyConsumptionHistory: [burn, burn, burn, burn],
    daysUntilExpiry,
  };
}

/**
 * Brief baseline preset: Facilities A, B, C and Medicines X, Y, Z.
 */
export const BRIEF_PRESET: SimulationPreset = {
  id: 'brief-abc-baseline',
  label: 'Brief Baseline (Facilities A, B, C)',
  description:
    'Default 3-facility, 3-medicine last-mile scenario with acute stockouts and expiry risk.',
  facilities: [
    {
      id: 'fac-a',
      name: 'Facility A',
      region: 'North District',
      coldChainCapable: true,
      maxTransferDistanceKm: 120,
    },
    {
      id: 'fac-b',
      name: 'Facility B',
      region: 'Central Hub',
      coldChainCapable: true,
      maxTransferDistanceKm: 150,
    },
    {
      id: 'fac-c',
      name: 'Facility C',
      region: 'South Clinic',
      coldChainCapable: true,
      maxTransferDistanceKm: 120,
    },
  ],
  medicines: [
    {
      id: 'med-x',
      name: 'Medicine X',
      unitCostUsd: 12,
      coldChainRequired: false,
      leadTimeDays: 10,
      safetyBufferDays: 7,
    },
    {
      id: 'med-y',
      name: 'Medicine Y',
      unitCostUsd: 18,
      coldChainRequired: false,
      leadTimeDays: 8,
      safetyBufferDays: 7,
    },
    {
      id: 'med-z',
      name: 'Medicine Z',
      unitCostUsd: 25,
      coldChainRequired: true,
      leadTimeDays: 12,
      safetyBufferDays: 7,
    },
  ],
  inventory: [
    row('fac-a', 'med-x', [5, 1.25, 90]),
    row('fac-b', 'med-x', [100, 1, 45]),
    row('fac-c', 'med-x', [20, 2, 60]),
    row('fac-a', 'med-y', [80, 2, 50]),
    row('fac-b', 'med-y', [10, 2.5, 120]),
    row('fac-c', 'med-y', [15, 1.5, 120]),
    row('fac-a', 'med-z', [20, 5, 90]),
    row('fac-b', 'med-z', [15, 3, 90]),
    row('fac-c', 'med-z', [120, 2, 40]),
  ],
};
