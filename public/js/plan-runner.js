/**
 * @file Executes supply-plan and AI decision-intelligence fetches and renders results.
 * @author Kishan Sah (Owner)
 */
import { clearNode, el } from './dom-helpers.js';
import {
  renderDecisionBriefing,
  renderProcurementCards,
  renderRedistributionCards,
} from './render-actions.js';
import { renderExpiryCards, renderKpis, renderStockoutTable } from './render-sections.js';
import {
  asRecord,
  asRecordArray,
  isDecisionBriefing,
  isRecord,
  isSupplyPlanResponse,
} from './validate.js';

/**
 * Displays accessible validation or network errors in the role="alert" banner.
 * @param {HTMLElement} banner
 * @param {readonly string[]} errors
 */
export function showErrors(banner, errors) {
  clearNode(banner);
  if (errors.length === 0) {
    banner.hidden = true;
    return;
  }
  banner.appendChild(el('strong', '', 'Please fix the following issues:'));
  const list = el('ul');
  for (const msg of errors) {
    list.appendChild(el('li', '', msg));
  }
  banner.appendChild(list);
  banner.hidden = false;
  banner.setAttribute('tabindex', '-1');
  banner.focus();
}

/**
 * Renders deterministic supply-plan sections into the DOM.
 * @param {Document} doc
 * @param {Record<string, unknown>} plan
 * @param {boolean} moveFocus
 */
function renderPlanResults(doc, plan, moveFocus) {
  const kpiEl = doc.getElementById('kpi-grid');
  const stockoutEl = doc.getElementById('stockout-container');
  const expiryEl = doc.getElementById('expiry-container');
  const redistrEl = doc.getElementById('redistribution-container');
  const procEl = doc.getElementById('procurement-container');
  if (!kpiEl || !stockoutEl || !expiryEl || !redistrEl || !procEl) return;

  const forecasts = asRecordArray(plan['forecasts']);
  renderKpis(kpiEl, asRecord(plan['summary']));
  renderStockoutTable(stockoutEl, forecasts);
  renderExpiryCards(expiryEl, forecasts);
  renderRedistributionCards(redistrEl, asRecordArray(plan['transfers']));
  renderProcurementCards(procEl, asRecordArray(plan['purchaseOrders']));
  if (moveFocus) doc.getElementById('kpi-heading')?.focus();
}

/**
 * Posts JSON to an API endpoint and returns the parsed response.
 * @param {typeof fetch} fetchFn
 * @param {string} path
 * @param {Record<string, unknown>} payload
 */
async function postJson(fetchFn, path, payload) {
  const res = await fetchFn(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  /** @type {unknown} */
  const data = await res.json();
  return { ok: res.ok, data };
}

/**
 * Fetches /api/decision-intelligence asynchronously and updates the AI panel.
 * @param {HTMLElement} aiEl
 * @param {typeof fetch} fetchFn
 * @param {Record<string, unknown>} payload
 */
async function fetchAiBriefing(aiEl, fetchFn, payload) {
  const aiRes = await postJson(fetchFn, '/api/decision-intelligence', payload);
  if (aiRes.ok && isDecisionBriefing(aiRes.data) && isRecord(aiRes.data)) {
    renderDecisionBriefing(aiEl, aiRes.data);
  }
}

/**
 * Resolves required status and action elements for plan execution.
 * @param {Document} doc
 */
function getRunnerElements(doc) {
  const runBtn = doc.getElementById('run-plan-btn');
  const errorEl = doc.getElementById('error-summary');
  const statusEl = doc.getElementById('status-region');
  const aiEl = doc.getElementById('ai-container');
  return runBtn && errorEl && statusEl && aiEl
    ? { runBtn, errorEl, statusEl, aiEl }
    : null;
}

/**
 * Fetches supply-plan and AI decision-intelligence endpoints for the active dataset.
 * @param {Document} doc
 * @param {typeof fetch} fetchFn
 * @param {{ payload: Record<string, unknown>; moveFocus?: boolean }} options
 */
export async function executePlanFetch(doc, fetchFn, options) {
  const ui = getRunnerElements(doc);
  if (!ui) return;

  ui.runBtn.setAttribute('aria-disabled', 'true');
  ui.statusEl.textContent = 'Computing deterministic supply plan...';
  try {
    const planRes = await postJson(fetchFn, '/api/supply-plan', options.payload);
    if (!planRes.ok || !isSupplyPlanResponse(planRes.data) || !isRecord(planRes.data)) {
      showErrors(ui.errorEl, ['Unable to compute supply plan from server.']);
      return;
    }
    renderPlanResults(doc, planRes.data, Boolean(options.moveFocus));
    ui.statusEl.textContent = 'Supply plan ready. Generating AI Decision Intelligence...';
    await fetchAiBriefing(ui.aiEl, fetchFn, options.payload);
    ui.statusEl.textContent = 'Supply intelligence analysis complete.';
  } catch {
    showErrors(ui.errorEl, ['Network error while running supply intelligence.']);
    ui.statusEl.textContent = 'Analysis failed.';
  } finally {
    ui.runBtn.removeAttribute('aria-disabled');
  }
}
