/**
 * @file Renders KPI overview, stockout intelligence table, and expiry intelligence cards.
 */
import {
  clearNode,
  createFormulaDetails,
  createUrgencyBadge,
  el,
  str,
} from './dom-helpers.js';

/**
 * Renders top-level network readiness KPI cards.
 * @param {HTMLElement} container
 * @param {Record<string, unknown>} summary
 */
export function renderKpis(container, summary) {
  clearNode(container);
  const items = [
    ['Critical Stockouts', str(summary['criticalAlerts'], '0')],
    ['At-Risk Expiring Units', str(summary['totalAtRiskExpiringUnits'], '0')],
    ['Units Redistributed', str(summary['totalUnitsRedistributed'], '0')],
    ['Procurement Cost', `$${str(summary['totalProcurementCostUsd'], '0')}`],
  ];
  for (const [label, value] of items) {
    const card = el('article', 'card');
    card.appendChild(el('h3', '', label));
    card.appendChild(el('p', 'kpi-value', value));
    container.appendChild(card);
  }
}

/**
 * Builds one accessible table row for a stockout forecast.
 * @param {Record<string, unknown>} row
 * @returns {HTMLElement}
 */
function createStockoutRow(row) {
  const stockout = /** @type {Record<string, unknown>} */ (row['stockout']);
  const tr = el('tr');
  const facTh = el('th', '', str(row['facilityName']));
  facTh.setAttribute('scope', 'row');
  tr.appendChild(facTh);
  tr.appendChild(el('td', '', str(row['medicineName'])));
  tr.appendChild(el('td', '', str(row['currentStock'], '0')));
  tr.appendChild(el('td', '', str(stockout['burnRatePerDay'], '0')));
  tr.appendChild(el('td', '', str(stockout['daysOfStockRemaining'], '0')));
  tr.appendChild(el('td', '', str(stockout['safetyStockUnits'], '0')));
  const badgeTd = el('td');
  badgeTd.appendChild(createUrgencyBadge(str(stockout['urgency'], 'Healthy')));
  tr.appendChild(badgeTd);
  return tr;
}

/**
 * Renders the Predictive Stockout Intelligence accessible data table.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} forecasts
 */
export function renderStockoutTable(container, forecasts) {
  clearNode(container);
  const table = el('table');
  table.appendChild(
    el('caption', '', 'Facility-level burn rate, Days of Stock, and urgency'),
  );
  const thead = el('thead');
  const headRow = el('tr');
  const cols = [
    'Facility',
    'Medicine',
    'Stock',
    'Burn/Day',
    'Days Left',
    'Safety Stock',
    'Urgency',
  ];
  for (const col of cols) {
    const th = el('th', '', col);
    th.setAttribute('scope', 'col');
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);
  const tbody = el('tbody');
  for (const row of forecasts) tbody.appendChild(createStockoutRow(row));
  table.appendChild(tbody);
  container.appendChild(table);
}

/**
 * Renders Medicine Expiry Intelligence cards for at-risk batches.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} forecasts
 */
export function renderExpiryCards(container, forecasts) {
  clearNode(container);
  const atRisk = forecasts.filter((f) => {
    const exp = /** @type {Record<string, unknown>} */ (f['expiry']);
    return Boolean(exp['hasExpiryRisk']);
  });
  if (atRisk.length === 0) {
    container.appendChild(el('p', '', 'No at-risk expiring stock detected.'));
    return;
  }
  for (const item of atRisk) {
    const exp = /** @type {Record<string, unknown>} */ (item['expiry']);
    const card = el('article', 'card');
    const title = `${str(item['facilityName'])} — ${str(item['medicineName'])}`;
    const body = `At-Risk Expiring Units: ${str(exp['atRiskExpiringUnits'])} (Wastage Risk: $${str(exp['wastageRiskUsd'])})`;
    const formula = `Current stock ${str(item['currentStock'])} minus projected consumption ${str(exp['projectedConsumedBeforeExpiry'])} over ${str(item['daysUntilExpiry'])} days before expiry.`;
    card.appendChild(el('h3', '', title));
    card.appendChild(el('p', '', body));
    card.appendChild(
      createFormulaDetails(
        formula,
        `${str(item['facilityName'])} ${str(item['medicineName'])} expiry`,
      ),
    );
    container.appendChild(card);
  }
}
