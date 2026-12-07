/**
 * @file Registry of built-in simulation presets.
 * @author Kishan Sah (Owner)
 */
import { BRIEF_PRESET } from './preset-brief';
import { COLD_CHAIN_PRESET, RURAL_OUTBREAK_PRESET } from './preset-scenarios';
import type { SimulationPreset } from './preset-types';

export type {
  PresetFacility,
  PresetInventoryRow,
  PresetMedicine,
  SimulationPreset,
} from './preset-types';

/**
 * Returns all built-in simulation presets, with the brief baseline first.
 */
export function getSimulationPresets(): readonly SimulationPreset[] {
  return [BRIEF_PRESET, RURAL_OUTBREAK_PRESET, COLD_CHAIN_PRESET];
}
