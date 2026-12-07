/**
 * @file Runtime validation for API responses and user-edited simulation inputs.
 */

/**
 * Checks whether a value is a non-null plain record.
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
export function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates the presets API payload shape.
 * @param {unknown} data
 * @returns {boolean}
 */
export function isPresetsResponse(data) {
  return isRecord(data) && Array.isArray(data['presets']) && data['presets'].length > 0;
}

/**
 * Validates the supply-plan API payload shape before rendering.
 * @param {unknown} data
 * @returns {boolean}
 */
export function isSupplyPlanResponse(data) {
  if (!isRecord(data)) {
    return false;
  }
  return (
    isRecord(data['summary']) &&
    Array.isArray(data['forecasts']) &&
    Array.isArray(data['transfers']) &&
    Array.isArray(data['purchaseOrders'])
  );
}

/**
 * Validates the decision-intelligence API payload shape before rendering.
 * @param {unknown} data
 * @returns {boolean}
 */
export function isDecisionBriefing(data) {
  if (!isRecord(data)) {
    return false;
  }
  return (
    typeof data['summary'] === 'string' &&
    typeof data['modelUsed'] === 'string' &&
    Array.isArray(data['keyRisks']) &&
    Array.isArray(data['recommendedActions'])
  );
}

/**
 * Validates editable inventory rows before submitting to the API.
 * @param {readonly Record<string, unknown>[]} inventory
 * @returns {readonly string[]}
 */
export function validateInventoryInputs(inventory) {
  /** @type {string[]} */
  const errors = [];
  for (let i = 0; i < inventory.length; i += 1) {
    const row = inventory[i];
    if (!row) {
      continue;
    }
    const stock = Number(row['currentStock']);
    const expiry = Number(row['daysUntilExpiry']);
    if (!Number.isFinite(stock) || stock < 0) {
      errors.push(`Row ${String(i + 1)}: Current stock must be 0 or greater.`);
    }
    if (!Number.isInteger(expiry) || expiry < 1) {
      errors.push(`Row ${String(i + 1)}: Days until expiry must be at least 1.`);
    }
  }
  return errors;
}
