/**
 * @file Main MedShield frontend controller wiring presets, simulator, and API calls.
 * @author Kishan Sah (Owner)
 */
import { el, str } from './dom-helpers.js';
import { executePlanFetch, showErrors } from './plan-runner.js';
import { renderInventoryEditor } from './simulator.js';
import { initThemeToggle } from './theme.js';
import {
  asRecordArray,
  isPresetsResponse,
  isRecord,
  validateInventoryInputs,
} from './validate.js';

/**
 * Populates the preset select element from loaded preset records.
 * @param {HTMLSelectElement} selectEl
 * @param {readonly Record<string, unknown>[]} presets
 */
function populatePresetSelect(selectEl, presets) {
  for (const p of presets) {
    const opt = el('option', '', str(p['label']));
    opt.setAttribute('value', str(p['id']));
    selectEl.appendChild(opt);
  }
}

/**
 * Loads presets from /api/presets and returns the list.
 * @param {typeof fetch} fetchFn
 * @param {HTMLElement} errorEl
 * @returns {Promise<Record<string, unknown>[]>}
 */
async function loadPresets(fetchFn, errorEl) {
  try {
    const res = await fetchFn('/api/presets');
    /** @type {unknown} */
    const json = await res.json();
    if (res.ok && isPresetsResponse(json) && isRecord(json)) {
      return asRecordArray(json['presets']);
    }
  } catch {
    showErrors(errorEl, ['Failed to load simulation presets.']);
  }
  return [];
}

/**
 * Queries and validates required DOM controls for MedShield.
 * @param {Document} doc
 */
function getControls(doc) {
  const win = doc.defaultView;
  const themeBtn = doc.getElementById('theme-toggle');
  const presetSelect = doc.getElementById('preset-select');
  const form = doc.getElementById('supply-form');
  const editorEl = doc.getElementById('inventory-editor');
  const errorEl = doc.getElementById('error-summary');
  const statusEl = doc.getElementById('status-region');
  if (
    !win ||
    !(themeBtn instanceof win.HTMLButtonElement) ||
    !(presetSelect instanceof win.HTMLSelectElement) ||
    !(form instanceof win.HTMLFormElement) ||
    !editorEl ||
    !errorEl ||
    !statusEl
  ) {
    return null;
  }
  return { themeBtn, presetSelect, form, editorEl, errorEl, statusEl };
}

/**
 * Reads operator notes safely from the input element.
 * @param {Document} doc
 * @returns {string}
 */
function readNotesValue(doc) {
  const notesInput = doc.getElementById('operator-notes');
  return notesInput && 'value' in notesInput ? String(notesInput.value) : '';
}

/**
 * Runs client-side validation and submits the active dataset to the API.
 * @param {Document} doc
 * @param {typeof fetch} fetchFn
 * @param {{ dataset: Record<string, unknown>; errorEl: HTMLElement; statusEl: HTMLElement; moveFocus: boolean }} ctx
 */
async function submitActiveDataset(doc, fetchFn, ctx) {
  const inventory = asRecordArray(ctx.dataset['inventory']);
  const errors = validateInventoryInputs(inventory);
  if (errors.length > 0) {
    showErrors(ctx.errorEl, errors);
    ctx.statusEl.textContent = 'Validation failed.';
    return;
  }
  showErrors(ctx.errorEl, []);
  await executePlanFetch(doc, fetchFn, {
    payload: {
      facilities: ctx.dataset['facilities'],
      medicines: ctx.dataset['medicines'],
      inventory,
      notes: readNotesValue(doc),
    },
    moveFocus: ctx.moveFocus,
  });
}

/**
 * Submits a dataset with the given focus behavior.
 * @param {Document} doc
 * @param {typeof fetch} fetchFn
 * @param {{ ui: NonNullable<ReturnType<typeof getControls>>; dataset: Record<string, unknown>; moveFocus: boolean }} opts
 */
function runDataset(doc, fetchFn, opts) {
  return submitActiveDataset(doc, fetchFn, {
    dataset: opts.dataset,
    errorEl: opts.ui.errorEl,
    statusEl: opts.ui.statusEl,
    moveFocus: opts.moveFocus,
  });
}

/**
 * Wires preset selection and form submission listeners for the simulator.
 * @param {Document} doc
 * @param {typeof fetch} fetchFn
 * @param {{ ui: NonNullable<ReturnType<typeof getControls>>; presets: Record<string, unknown>[] }} ctx
 * @returns {Promise<void>}
 */
function wireSimulatorEvents(doc, fetchFn, ctx) {
  /** @type {Record<string, unknown> | null} */
  let active = ctx.presets[0] ? structuredClone(ctx.presets[0]) : null;
  ctx.ui.presetSelect.addEventListener('change', () => {
    const chosen = ctx.presets.find((p) => str(p['id']) === ctx.ui.presetSelect.value);
    if (chosen) {
      active = structuredClone(chosen);
      renderInventoryEditor(ctx.ui.editorEl, active);
      void runDataset(doc, fetchFn, { ui: ctx.ui, dataset: active, moveFocus: true });
    }
  });
  ctx.ui.form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (active) {
      void runDataset(doc, fetchFn, { ui: ctx.ui, dataset: active, moveFocus: true });
    }
  });
  if (active) {
    renderInventoryEditor(ctx.ui.editorEl, active);
    return runDataset(doc, fetchFn, { ui: ctx.ui, dataset: active, moveFocus: false });
  }
  return Promise.resolve();
}

/**
 * Initializes the MedShield UI inside a given Document and fetch implementation.
 * @param {Document} doc
 * @param {typeof fetch} fetchFn
 * @returns {Promise<void>}
 */
export async function initMedShield(doc, fetchFn) {
  const ui = getControls(doc);
  if (!ui) return;

  initThemeToggle(doc, ui.themeBtn);
  const presets = await loadPresets(fetchFn, ui.errorEl);
  populatePresetSelect(ui.presetSelect, presets);
  await wireSimulatorEvents(doc, fetchFn, { ui, presets });
}

if (typeof document !== 'undefined' && document.getElementById('supply-form')) {
  void initMedShield(document, fetch.bind(globalThis));
}
