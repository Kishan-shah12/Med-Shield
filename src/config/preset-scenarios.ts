/**
 * @file Additional realistic last-mile healthcare simulation presets.
 * @author Kishan Sah (Owner)
 */
import type { PresetInventoryRow, SimulationPreset } from './preset-types';

function row(
  facilityId: string,
  medicineId: string,
  spec: {
    readonly stock: number;
    readonly burn: readonly number[];
    readonly expiry: number;
  },
): PresetInventoryRow {
  return {
    facilityId,
    medicineId,
    currentStock: spec.stock,
    dailyConsumptionHistory: spec.burn,
    daysUntilExpiry: spec.expiry,
  };
}

/**
 * Rural clinic outbreak scenario with surging consumption and long vendor lead times.
 */
export const RURAL_OUTBREAK_PRESET: SimulationPreset = {
  id: 'rural-clinic-outbreak',
  label: 'Rural Clinic Outbreak',
  description:
    'Acute diarrheal & respiratory surge at remote clinics with long lead times.',
  facilities: [
    {
      id: 'fac-river',
      name: 'Riverside Post',
      region: 'East Valley',
      coldChainCapable: false,
      maxTransferDistanceKm: 90,
    },
    {
      id: 'fac-metro',
      name: 'Metro Depot',
      region: 'Capital',
      coldChainCapable: true,
      maxTransferDistanceKm: 200,
    },
    {
      id: 'fac-ridge',
      name: 'Highland Clinic',
      region: 'North Ridge',
      coldChainCapable: false,
      maxTransferDistanceKm: 80,
    },
  ],
  medicines: [
    {
      id: 'med-ors',
      name: 'Oral Rehydration Salts',
      unitCostUsd: 3,
      coldChainRequired: false,
      leadTimeDays: 14,
      safetyBufferDays: 7,
    },
    {
      id: 'med-amox',
      name: 'Amoxicillin 500mg',
      unitCostUsd: 8,
      coldChainRequired: false,
      leadTimeDays: 10,
      safetyBufferDays: 7,
    },
  ],
  inventory: [
    row('fac-river', 'med-ors', { stock: 18, burn: [4, 5, 6, 7], expiry: 150 }),
    row('fac-metro', 'med-ors', { stock: 260, burn: [3, 3, 3, 3], expiry: 65 }),
    row('fac-ridge', 'med-ors', { stock: 24, burn: [3, 4, 4, 5], expiry: 180 }),
    row('fac-river', 'med-amox', { stock: 12, burn: [2, 3, 3, 4], expiry: 110 }),
    row('fac-metro', 'med-amox', { stock: 140, burn: [2, 2, 2, 2], expiry: 45 }),
    row('fac-ridge', 'med-amox', { stock: 30, burn: [2, 2, 2, 2], expiry: 120 }),
  ],
};

/**
 * Cold-chain insulin crunch scenario testing temperature-controlled transport constraints.
 */
export const COLD_CHAIN_PRESET: SimulationPreset = {
  id: 'cold-chain-insulin',
  label: 'Cold-Chain Insulin Crunch',
  description: 'Temperature-sensitive insulin shortage with cold-chain transport limits.',
  facilities: [
    {
      id: 'fac-alpha',
      name: 'Alpha General',
      region: 'West',
      coldChainCapable: true,
      maxTransferDistanceKm: 100,
    },
    {
      id: 'fac-beta',
      name: 'Beta Sub-Center',
      region: 'South',
      coldChainCapable: false,
      maxTransferDistanceKm: 100,
    },
    {
      id: 'fac-gamma',
      name: 'Gamma Cold Hub',
      region: 'Central',
      coldChainCapable: true,
      maxTransferDistanceKm: 140,
    },
  ],
  medicines: [
    {
      id: 'med-insulin',
      name: 'Insulin Glargine',
      unitCostUsd: 32,
      coldChainRequired: true,
      leadTimeDays: 14,
      safetyBufferDays: 7,
    },
  ],
  inventory: [
    row('fac-alpha', 'med-insulin', { stock: 9, burn: [3, 3, 3, 3], expiry: 60 }),
    row('fac-beta', 'med-insulin', { stock: 90, burn: [1, 1, 1, 1], expiry: 35 }),
    row('fac-gamma', 'med-insulin', {
      stock: 75,
      burn: [1.5, 1.5, 1.5, 1.5],
      expiry: 40,
    }),
  ],
};
