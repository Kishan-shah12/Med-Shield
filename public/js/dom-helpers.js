/**
 * @file Safe DOM element builders using textContent and createElement (zero innerHTML).
 * @author Kishan Sah (Owner)
 */

/**
 * Safely converts an unknown record field to a string.
 * @param {unknown} val
 * @param {string} [fallback]
 * @returns {string}
 */
export function str(val, fallback = '') {
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  return fallback;
}

/**
 * Creates an HTML element with optional className and textContent.
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [text]
 * @returns {HTMLElement}
 */
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Removes all child nodes from a container without using innerHTML.
 * @param {HTMLElement} container
 */
export function clearNode(container) {
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }
}

/** @type {Readonly<Record<string, { cls: string; symbol: string }>>} */
const BADGE_MAP = {
  Critical: { cls: 'badge badge-critical', symbol: '! ' },
  Warning: { cls: 'badge badge-warning', symbol: '▲ ' },
  Watch: { cls: 'badge badge-watch', symbol: '● ' },
  Healthy: { cls: 'badge badge-healthy', symbol: '✓ ' },
};

/**
 * Creates an accessible urgency badge pairing color with a distinct text symbol.
 * @param {string} urgency
 * @returns {HTMLElement}
 */
export function createUrgencyBadge(urgency) {
  const spec = BADGE_MAP[urgency] ?? { cls: 'badge badge-watch', symbol: '● ' };
  return el('span', spec.cls, `${spec.symbol}${urgency}`);
}

/**
 * Creates an expandable "How this was calculated" disclosure element with a unique aria-label.
 * @param {string} formulaText
 * @param {string} contextLabel
 * @returns {HTMLElement}
 */
export function createFormulaDetails(formulaText, contextLabel) {
  const details = el('details', 'calc-details');
  const summary = el('summary', '', 'How this was calculated');
  summary.setAttribute('aria-label', `How ${contextLabel} was calculated`);
  details.appendChild(summary);
  details.appendChild(el('p', '', formulaText));
  return details;
}

/**
 * Renders a list of recommendation cards with expandable calculation disclosures.
 * @param {HTMLElement} container
 * @param {readonly Record<string, unknown>[]} items
 * @param {{ emptyText: string; mapCard: (item: Record<string, unknown>) => { title: string; body: string; formula: string; label: string } }} spec
 */
export function renderCardList(container, items, spec) {
  clearNode(container);
  if (items.length === 0) {
    container.appendChild(el('p', '', spec.emptyText));
    return;
  }
  for (const item of items) {
    const info = spec.mapCard(item);
    const card = el('article', 'card');
    card.appendChild(el('h3', '', info.title));
    card.appendChild(el('p', '', info.body));
    card.appendChild(createFormulaDetails(info.formula, info.label));
    container.appendChild(card);
  }
}
