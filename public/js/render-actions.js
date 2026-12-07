/**
 * @file Renders Smart Resource Redistribution, Procurement Planning, and AI Decision panels.
 */
import { clearNode, createFormulaDetails, el, str } from './dom-helpers.js';

/**
 * Renders Smart Resource Redistribution transfer proposal cards.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} transfers
 */
export function renderRedistributionCards(container, transfers) {
  clearNode(container);
  if (transfers.length === 0) {
    container.appendChild(el('p', '', 'No feasible inter-facility transfers required.'));
    return;
  }
  for (const tx of transfers) {
    const card = el('article', 'card');
    const title = `${str(tx['medicineName'])}: ${str(tx['sourceFacilityName'])} → ${str(tx['targetFacilityName'])}`;
    const body = `Transfer ${str(tx['unitsToTransfer'])} units (+${str(tx['daysOfCoverageGained'])} days coverage, ${str(tx['expirySavedUnits'])} expiry units saved, ${str(tx['distanceKm'])} km).`;
    card.appendChild(el('h3', '', title));
    card.appendChild(el('p', '', body));
    card.appendChild(
      createFormulaDetails(
        str(tx['formulaExplanation']),
        `${str(tx['medicineName'])} ${str(tx['sourceFacilityName'])} to ${str(tx['targetFacilityName'])} transfer`,
      ),
    );
    container.appendChild(card);
  }
}

/**
 * Renders Intelligent Procurement Planning purchase order cards.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} orders
 */
export function renderProcurementCards(container, orders) {
  clearNode(container);
  if (orders.length === 0) {
    container.appendChild(
      el(
        'p',
        '',
        'Redistribution covers all immediate demand; no purchase orders needed.',
      ),
    );
    return;
  }
  for (const po of orders) {
    const card = el('article', 'card');
    const title = `PO: ${str(po['medicineName'])} for ${str(po['facilityName'])}`;
    const body = `Order ${str(po['orderQuantity'])} units ($${str(po['estimatedCostUsd'])}, ${str(po['leadTimeDays'])}-day lead time).`;
    card.appendChild(el('h3', '', title));
    card.appendChild(el('p', '', body));
    card.appendChild(
      createFormulaDetails(
        str(po['formulaExplanation']),
        `${str(po['medicineName'])} ${str(po['facilityName'])} purchase order`,
      ),
    );
    container.appendChild(card);
  }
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
  const actions = /** @type {readonly unknown[]} */ (briefing['recommendedActions']);
  if (actions.length > 0) {
    const list = el('ul');
    for (const act of actions) {
      list.appendChild(el('li', '', str(act)));
    }
    container.appendChild(list);
  }
}
