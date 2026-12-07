/**
 * @file Pure helper functions for FEFO donor/recipient sorting and transport feasibility.
 * @author Kishan Sah (Owner)
 */
import { SUPPLY_DEFAULTS } from '../../config/constants';
import type { FacilityMedicineForecast } from '../forecasting/types';
import type { ValidatedSupplyDataset } from '../inventory/normalize';
import type { TransferProposal } from './types';

/**
 * Mutable donor state tracked during greedy FEFO matching.
 */
export interface MutableDonor {
  readonly forecast: FacilityMedicineForecast;
  availableUnits: number;
  remainingExpiringUnits: number;
}

/**
 * Recipient deficit state tracked during greedy matching.
 */
export interface RecipientNeed {
  readonly forecast: FacilityMedicineForecast;
  remainingDeficit: number;
}

/**
 * Transport feasibility evaluation result.
 */
export interface TransportCheck {
  readonly feasible: boolean;
  readonly distanceKm: number;
  readonly coldChainOk: boolean;
}

const DEFAULT_ROUTE_DISTANCE_KM = 60;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolveDistanceKm(
  fromId: string,
  toId: string,
  dataset: ValidatedSupplyDataset,
): number {
  const match = dataset.routes.find(
    (r) =>
      (r.fromFacilityId === fromId && r.toFacilityId === toId) ||
      (r.fromFacilityId === toId && r.toFacilityId === fromId),
  );
  return match ? match.distanceKm : DEFAULT_ROUTE_DISTANCE_KM;
}

/**
 * Checks distance and cold-chain constraints between source and target facilities.
 */
export function checkTransportFeasibility(
  donor: FacilityMedicineForecast,
  recipient: FacilityMedicineForecast,
  dataset: ValidatedSupplyDataset,
): TransportCheck {
  const fromFac = dataset.facilityById.get(donor.facilityId);
  const toFac = dataset.facilityById.get(recipient.facilityId);
  const med = dataset.medicineById.get(donor.medicineId);
  if (!fromFac || !toFac || !med) {
    return { feasible: false, distanceKm: DEFAULT_ROUTE_DISTANCE_KM, coldChainOk: false };
  }
  const distanceKm = resolveDistanceKm(donor.facilityId, recipient.facilityId, dataset);
  const withinDistance =
    distanceKm <= fromFac.maxTransferDistanceKm &&
    distanceKm <= toFac.maxTransferDistanceKm;
  const coldChainOk =
    !med.coldChainRequired || (fromFac.coldChainCapable && toFac.coldChainCapable);
  return { feasible: withinDistance && coldChainOk, distanceKm, coldChainOk };
}

/**
 * Builds FEFO-sorted list of eligible donor facilities for a medicine.
 */
export function buildDonors(
  forecasts: readonly FacilityMedicineForecast[],
): MutableDonor[] {
  return forecasts
    .filter((f) => f.daysUntilExpiry >= SUPPLY_DEFAULTS.minShelfLifeAfterTransferDays)
    .map((f) => ({
      forecast: f,
      availableUnits: Math.max(
        0,
        Math.floor(f.currentStock - f.stockout.safetyStockUnits),
      ),
      remainingExpiringUnits: f.expiry.atRiskExpiringUnits,
    }))
    .filter((d) => d.availableUnits > 0)
    .sort((a, b) => a.forecast.daysUntilExpiry - b.forecast.daysUntilExpiry);
}

/**
 * Builds urgency-sorted list of recipient facilities needing stock.
 */
export function buildRecipients(
  forecasts: readonly FacilityMedicineForecast[],
): RecipientNeed[] {
  return forecasts
    .filter((f) => f.stockout.urgency !== 'Healthy')
    .map((f) => {
      const targetUnits = Math.ceil(
        f.stockout.burnRatePerDay * (f.safetyBufferDays + f.leadTimeDays),
      );
      const deficit = Math.max(0, targetUnits - Math.floor(f.currentStock));
      return { forecast: f, remainingDeficit: deficit };
    })
    .filter((r) => r.remainingDeficit > 0)
    .sort(
      (a, b) =>
        a.forecast.stockout.daysOfStockRemaining -
        b.forecast.stockout.daysOfStockRemaining,
    );
}

/**
 * Allocates transferable units from a donor to a recipient and builds a proposal.
 */
export function allocateProposal(
  donor: MutableDonor,
  recipient: RecipientNeed,
  check: TransportCheck,
): TransferProposal {
  const units = Math.min(donor.availableUnits, recipient.remainingDeficit);
  const burn = recipient.forecast.stockout.burnRatePerDay;
  const daysGained = round2(units / burn);
  const expirySaved = Math.min(units, donor.remainingExpiringUnits);
  donor.availableUnits -= units;
  donor.remainingExpiringUnits -= expirySaved;
  recipient.remainingDeficit -= units;

  return {
    id: `tx-${donor.forecast.facilityId}-to-${recipient.forecast.facilityId}-${donor.forecast.medicineId}`,
    sourceFacilityId: donor.forecast.facilityId,
    sourceFacilityName: donor.forecast.facilityName,
    targetFacilityId: recipient.forecast.facilityId,
    targetFacilityName: recipient.forecast.facilityName,
    medicineId: donor.forecast.medicineId,
    medicineName: donor.forecast.medicineName,
    unitsToTransfer: units,
    daysOfCoverageGained: daysGained,
    expirySavedUnits: expirySaved,
    distanceKm: check.distanceKm,
    coldChainVerified: check.coldChainOk,
    transportFeasible: true,
    formulaExplanation: `FEFO transfer of ${String(units)} units (donor stock ${String(donor.forecast.currentStock)} minus ${String(donor.forecast.stockout.safetyStockUnits)} safety buffer) covers ${String(daysGained)} days at ${recipient.forecast.facilityName}.`,
  };
}
