/**
 * @file Referential integrity checks and indexed lookup normalization for inventory data.
 * @author Kishan Sah (Owner)
 */
import type {
  Facility,
  InventoryRow,
  Medicine,
  SupplyPlanRequest,
  TransportRoute,
} from './schemas';

/**
 * Indexed, referentially-verified supply dataset.
 */
export interface ValidatedSupplyDataset {
  readonly facilities: readonly Facility[];
  readonly medicines: readonly Medicine[];
  readonly inventory: readonly InventoryRow[];
  readonly routes: readonly TransportRoute[];
  readonly facilityById: ReadonlyMap<string, Facility>;
  readonly medicineById: ReadonlyMap<string, Medicine>;
  readonly notes: string;
}

/**
 * Discriminated result of dataset normalization.
 */
export type NormalizationResult =
  | { readonly ok: true; readonly data: ValidatedSupplyDataset }
  | { readonly ok: false; readonly error: string };

function indexById<T extends { readonly id: string }>(
  items: readonly T[],
  label: string,
): { readonly map: Map<string, T>; readonly error?: string } {
  const map = new Map<string, T>();
  for (const item of items) {
    if (map.has(item.id)) {
      return { map, error: `Duplicate ${label} id: ${item.id}` };
    }
    map.set(item.id, item);
  }
  return { map };
}

function validateInventoryRefs(
  inventory: readonly InventoryRow[],
  facilityById: ReadonlyMap<string, Facility>,
  medicineById: ReadonlyMap<string, Medicine>,
): string | undefined {
  const seen = new Set<string>();
  for (const row of inventory) {
    if (!facilityById.has(row.facilityId)) {
      return `Unknown facilityId in inventory: ${row.facilityId}`;
    }
    if (!medicineById.has(row.medicineId)) {
      return `Unknown medicineId in inventory: ${row.medicineId}`;
    }
    const pairKey = `${row.facilityId}::${row.medicineId}`;
    if (seen.has(pairKey)) {
      return `Duplicate inventory record for ${row.facilityId} and ${row.medicineId}`;
    }
    seen.add(pairKey);
  }
  return undefined;
}

/**
 * Validates referential integrity and builds indexed lookup maps.
 */
export function normalizeSupplyDataset(request: SupplyPlanRequest): NormalizationResult {
  const facIndex = indexById(request.facilities, 'facility');
  if (facIndex.error) return { ok: false, error: facIndex.error };
  const medIndex = indexById(request.medicines, 'medicine');
  if (medIndex.error) return { ok: false, error: medIndex.error };
  const refError = validateInventoryRefs(request.inventory, facIndex.map, medIndex.map);
  if (refError) return { ok: false, error: refError };
  return {
    ok: true,
    data: {
      facilities: request.facilities,
      medicines: request.medicines,
      inventory: request.inventory,
      routes: request.routes ?? [],
      facilityById: facIndex.map,
      medicineById: medIndex.map,
      notes: request.notes ?? '',
    },
  };
}
