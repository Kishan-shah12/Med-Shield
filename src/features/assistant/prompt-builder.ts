/**
 * @file Prompt builder with XML delimiter isolation and injection screening.
 * @author Kishan Sah (Owner)
 */
import { LIMITS } from '../../config/constants';
import { detectPromptInjection, wrapUntrustedXml } from '../../lib/prompt-guard';
import type { SupplyPlanFactSheet } from './types';

/**
 * Result of building an AI prompt, including injection-detection status.
 */
export interface BuiltPrompt {
  readonly prompt: string;
  readonly injectionDetected: boolean;
}

function mapRiskFacts(factSheet: SupplyPlanFactSheet) {
  return {
    criticalOrWarning: factSheet.forecasts
      .filter(
        (f) => f.stockout.urgency === 'Critical' || f.stockout.urgency === 'Warning',
      )
      .map((f) => ({
        facility: f.facilityName,
        medicine: f.medicineName,
        stock: f.currentStock,
        daysRemaining: f.stockout.daysOfStockRemaining,
      })),
    expiryRisks: factSheet.forecasts
      .filter((f) => f.expiry.hasExpiryRisk)
      .map((f) => ({
        facility: f.facilityName,
        medicine: f.medicineName,
        atRiskUnits: f.expiry.atRiskExpiringUnits,
        wastageUsd: f.expiry.wastageRiskUsd,
      })),
  };
}

function mapActionFacts(factSheet: SupplyPlanFactSheet) {
  return {
    transfers: factSheet.transfers.map((t) => ({
      from: t.sourceFacilityName,
      to: t.targetFacilityName,
      medicine: t.medicineName,
      units: t.unitsToTransfer,
    })),
    purchaseOrders: factSheet.purchaseOrders.map((po) => ({
      facility: po.facilityName,
      medicine: po.medicineName,
      orderUnits: po.orderQuantity,
      costUsd: po.estimatedCostUsd,
    })),
  };
}

/**
 * Builds a grounded prompt for AI Decision Intelligence with XML-delimited untrusted notes.
 */
export function buildDecisionPrompt(factSheet: SupplyPlanFactSheet): BuiltPrompt {
  const injectionDetected =
    factSheet.notes.length > 0 && detectPromptInjection(factSheet.notes);
  const safeNotes = injectionDetected
    ? '[REDACTED: potential prompt injection detected]'
    : factSheet.notes;
  const facts = { ...mapRiskFacts(factSheet), ...mapActionFacts(factSheet) };

  const prompt = [
    `You are MedShield Supply Intelligence. Max ${String(LIMITS.aiMaxTokens)} tokens.`,
    'Explain why stockout or expiry risks occur, which facilities are impacted, and which transfers or purchase orders resolve them.',
    'STRICT RULE: Never invent or alter any number. Use ONLY numbers present in <fact_sheet>. Use bullet points, not numbered lists.',
    `<fact_sheet>${JSON.stringify(facts)}</fact_sheet>`,
    wrapUntrustedXml('operator_notes', safeNotes),
  ].join('\n');

  return { prompt, injectionDetected };
}
