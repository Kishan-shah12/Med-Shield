/**
 * @file Renders Smart Resource Redistribution, Procurement Planning, and AI Decision panels.
 * @author Kishan Sah (Owner)
 */
import { clearNode, el, renderCardList, str } from './dom-helpers.js';

/**
 * Renders Smart Resource Redistribution transfer proposal cards.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} transfers
 */
export function renderRedistributionCards(container, transfers) {
  renderCardList(container, transfers, {
    emptyText: 'No feasible inter-facility transfers required.',
    mapCard: (tx) => {
      const med = str(tx['medicineName']);
      const src = str(tx['sourceFacilityName']);
      const tgt = str(tx['targetFacilityName']);
      return {
        title: `${med}: ${src} → ${tgt}`,
        body: `Transfer ${str(tx['unitsToTransfer'])} units (+${str(tx['daysOfCoverageGained'])} days coverage, ${str(tx['expirySavedUnits'])} expiry units saved, ${str(tx['distanceKm'])} km).`,
        formula: str(tx['formulaExplanation']),
        label: `${med} ${src} to ${tgt} transfer`,
      };
    },
  });
}

/**
 * Renders Intelligent Procurement Planning purchase order cards.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} orders
 */
export function renderProcurementCards(container, orders) {
  renderCardList(container, orders, {
    emptyText: 'Redistribution covers all immediate demand; no purchase orders needed.',
    mapCard: (po) => {
      const med = str(po['medicineName']);
      const fac = str(po['facilityName']);
      return {
        title: `PO: ${med} for ${fac}`,
        body: `Order ${str(po['orderQuantity'])} units ($${str(po['estimatedCostUsd'])}, ${str(po['leadTimeDays'])}-day lead time).`,
        formula: str(po['formulaExplanation']),
        label: `${med} ${fac} purchase order`,
      };
    },
  });
}

/**
 * Renders the AI Decision Intelligence briefing panel.
 * @param {HTMLElement} container
 * @param {Record<string, unknown>} briefing
 */
export function renderDecisionBriefing(container, briefing) {
  clearNode(container);
  container.appendChild(
    el('h3', '', `Executive Briefing (${str(briefing['modelUsed'])})`),
  );
  container.appendChild(el('p', '', str(briefing['summary'])));
  const rawActions = briefing['recommendedActions'];
  if (Array.isArray(rawActions) && rawActions.length > 0) {
    const list = el('ul');
    for (const act of rawActions) {
      list.appendChild(el('li', '', str(act)));
    }
    container.appendChild(list);
  }
}
