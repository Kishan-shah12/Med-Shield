/**
 * @file Domain types for smart resource redistribution proposals.
 * @author Kishan Sah (Owner)
 */

/**
 * Actionable inter-facility medicine transfer proposal.
 */
export interface TransferProposal {
  readonly id: string;
  readonly sourceFacilityId: string;
  readonly sourceFacilityName: string;
  readonly targetFacilityId: string;
  readonly targetFacilityName: string;
  readonly medicineId: string;
  readonly medicineName: string;
  readonly unitsToTransfer: number;
  readonly daysOfCoverageGained: number;
  readonly expirySavedUnits: number;
  readonly distanceKm: number;
  readonly coldChainVerified: boolean;
  readonly transportFeasible: boolean;
  readonly formulaExplanation: string;
}
