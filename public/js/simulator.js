/**
 * @file Interactive facility-medicine inventory editor for what-if simulations.
 * @author Kishan Sah (Owner)
 */
import { clearNode, el, str } from './dom-helpers.js';

/**
 * Creates a labeled numeric input for a table cell.
 * @param {string} labelText
 * @param {number} value
 * @param {(nextVal: number) => void} onChange
 * @returns {HTMLElement}
 */
function createNumericInput(labelText, value, onChange) {
  const input = /** @type {HTMLInputElement} */ (el('input'));
  input.type = 'number';
  input.min = '0';
  input.step = 'any';
  input.value = String(value);
  input.setAttribute('aria-label', labelText);
  input.addEventListener('change', () => {
    onChange(Number(input.value));
  });
  return input;
}

/**
 * Appends a table cell containing a labeled numeric input.
 * @param {HTMLElement} tr
 * @param {{ label: string; value: number; onChange: (v: number) => void }} spec
 */
function appendNumericCell(tr, spec) {
  const td = el('td');
  td.appendChild(createNumericInput(spec.label, spec.value, spec.onChange));
  tr.appendChild(td);
}

/**
 * Builds editable cell specifications for an inventory row.
 * @param {Record<string, unknown>} row
 * @param {string} fac
 * @param {string} med
 */
function buildRowSpecs(row, fac, med) {
  const hist = /** @type {readonly number[]} */ (row['dailyConsumptionHistory']);
  return [
    {
      label: `${fac} ${med} current stock`,
      value: Number(row['currentStock']),
      onChange: /** @param {number} v */ (v) => {
        row['currentStock'] = v;
      },
    },
    {
      label: `${fac} ${med} daily burn`,
      value: hist[hist.length - 1] ?? 0,
      onChange: /** @param {number} v */ (v) => {
        row['dailyConsumptionHistory'] = [v, v, v, v];
      },
    },
    {
      label: `${fac} ${med} days until expiry`,
      value: Number(row['daysUntilExpiry']),
      onChange: /** @param {number} v */ (v) => {
        row['daysUntilExpiry'] = v;
      },
    },
  ];
}

/**
 * Creates one editable table row for an inventory record.
 * @param {Record<string, unknown>} row
 * @param {ReadonlyMap<string, string>} facNames
 * @param {ReadonlyMap<string, string>} medNames
 * @returns {HTMLElement}
 */
function createEditorRow(row, facNames, medNames) {
  const fac = facNames.get(str(row['facilityId'])) ?? str(row['facilityId']);
  const med = medNames.get(str(row['medicineId'])) ?? str(row['medicineId']);
  const tr = el('tr');
  const rowHead = el('th', '', fac);
  rowHead.setAttribute('scope', 'row');
  tr.appendChild(rowHead);
  tr.appendChild(el('td', '', med));
  for (const s of buildRowSpecs(row, fac, med)) appendNumericCell(tr, s);
  return tr;
}

/**
 * Builds the accessible table header for the inventory editor.
 * @returns {HTMLElement}
 */
function buildEditorThead() {
  const thead = el('thead');
  const hr = el('tr');
  for (const h of [
    'Facility',
    'Medicine',
    'Current Stock',
    'Daily Burn',
    'Days Until Expiry',
  ]) {
    const th = el('th', '', h);
    th.setAttribute('scope', 'col');
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  return thead;
}

/**
 * Renders editable inventory rows for the active simulation dataset.
 * @param {HTMLElement} container
 * @param {Record<string, unknown>} dataset
 */
export function renderInventoryEditor(container, dataset) {
  clearNode(container);
  const facs = /** @type {readonly Record<string, unknown>[]} */ (dataset['facilities']);
  const meds = /** @type {readonly Record<string, unknown>[]} */ (dataset['medicines']);
  const inv = /** @type {Record<string, unknown>[]} */ (dataset['inventory']);
  const facNames = new Map(facs.map((f) => [str(f['id']), str(f['name'])]));
  const medNames = new Map(meds.map((m) => [str(m['id']), str(m['name'])]));

  const table = el('table');
  table.appendChild(
    el('caption', '', 'Edit stock, daily burn, or expiry days to test scenarios'),
  );
  table.appendChild(buildEditorThead());
  const tbody = el('tbody');
  for (const row of inv) tbody.appendChild(createEditorRow(row, facNames, medNames));
  table.appendChild(tbody);
  container.appendChild(table);
}
