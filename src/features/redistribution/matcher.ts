/**
 * @file FEFO smart resource redistribution matcher respecting safety buffers and transport limits.
 * @author Kishan Sah (Owner)
 */
import type { FacilityMedicineForecast } from '../forecasting/types';
import type { ValidatedSupplyDataset } from '../inventory/normalize';
import {
  allocateProposal,
  buildDonors,
  buildRecipients,
  checkTransportFeasibility,
  type MutableDonor,
  type RecipientNeed,
} from './match-helpers';
import type { TransferProposal } from './types';

function matchRecipient(
  recipient: RecipientNeed,
  donors: readonly MutableDonor[],
  dataset: ValidatedSupplyDataset,
): TransferProposal[] {
  const proposals: TransferProposal[] = [];
  for (const donor of donors) {
    if (recipient.remainingDeficit <= 0) {
      break;
    }
    if (
      donor.availableUnits <= 0 ||
      donor.forecast.facilityId === recipient.forecast.facilityId
    ) {
      continue;
    }
    const check = checkTransportFeasibility(donor.forecast, recipient.forecast, dataset);
    if (check.feasible) {
      proposals.push(allocateProposal(donor, recipient, check));
    }
  }
  return proposals;
}

/**
 * Matches surplus/expiring facilities to stockout-risk facilities using FEFO priority.
 */
export function generateRedistributionProposals(
  forecasts: readonly FacilityMedicineForecast[],
  dataset: ValidatedSupplyDataset,
): readonly TransferProposal[] {
  const proposals: TransferProposal[] = [];

  for (const med of dataset.medicines) {
    const medForecasts = forecasts.filter((f) => f.medicineId === med.id);
    const donors = buildDonors(medForecasts);
    const recipients = buildRecipients(medForecasts);
    for (const recipient of recipients) {
      proposals.push(...matchRecipient(recipient, donors, dataset));
    }
  }

  return proposals;
}
