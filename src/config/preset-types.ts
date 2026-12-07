/**
 * @file Shared TypeScript interfaces for simulation scenario presets.
 * @author Kishan Sah (Owner)
 */

/**
 * Preset facility definition.
 */
export interface PresetFacility {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly coldChainCapable: boolean;
  readonly maxTransferDistanceKm: number;
}

/**
 * Preset medicine definition.
 */
export interface PresetMedicine {
  readonly id: string;
  readonly name: string;
  readonly unitCostUsd: number;
  readonly coldChainRequired: boolean;
  readonly leadTimeDays: number;
  readonly safetyBufferDays: number;
}

/**
 * Preset inventory record for a facility-medicine pair.
 */
export interface PresetInventoryRow {
  readonly facilityId: string;
  readonly medicineId: string;
  readonly currentStock: number;
  readonly dailyConsumptionHistory: readonly number[];
  readonly daysUntilExpiry: number;
}

/**
 * Complete simulation scenario preset.
 */
export interface SimulationPreset {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly facilities: readonly PresetFacility[];
  readonly medicines: readonly PresetMedicine[];
  readonly inventory: readonly PresetInventoryRow[];
}
