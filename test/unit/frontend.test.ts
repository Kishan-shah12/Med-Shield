/**
 * @vitest-environment jsdom
 * @file Comprehensive jsdom unit tests for frontend ES modules and edge branches.
 * @author Kishan Sah (Owner)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { clearNode, createUrgencyBadge, el, str } from '../../public/js/dom-helpers.js';
import { initMedShield } from '../../public/js/main.js';
import { executePlanFetch, showErrors } from '../../public/js/plan-runner.js';
import {
  renderDecisionBriefing,
  renderProcurementCards,
  renderRedistributionCards,
} from '../../public/js/render-actions.js';
import { renderExpiryCards } from '../../public/js/render-sections.js';
import { renderInventoryEditor } from '../../public/js/simulator.js';
import { initThemeToggle } from '../../public/js/theme.js';
import {
  asNumberArray,
  asRecord,
  asRecordArray,
  isDecisionBriefing,
  isPresetsResponse,
  isSupplyPlanResponse,
  validateInventoryInputs,
} from '../../public/js/validate.js';

const ROOT = join(import.meta.dirname, '..', '..');

function loadAppDom(): void {
  const html = readFileSync(join(ROOT, 'public/index.html'), 'utf8');
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  document.replaceChild(parsed.documentElement, document.documentElement);
}

function requestUrl(input: RequestInfo | URL): string {
  return typeof input === 'string'
    ? input
    : input instanceof URL
      ? input.href
      : input.url;
}

describe('Frontend Modules 100% Edge Coverage', () => {
  it('covers dom-helpers, validate, and empty/fallback render-sections states', () => {
    expect(str(42)).toBe('42');
    expect(str({ nested: true }, 'fallback')).toBe('fallback');
    expect(createUrgencyBadge('Unknown').textContent).toContain('Unknown');

    const box = el('div', 'box', 'hello');
    clearNode(box);
    expect(box.childNodes.length).toBe(0);

    expect(asRecord(null)).toEqual({});
    expect(asRecordArray(null)).toEqual([]);
    expect(asNumberArray(null)).toEqual([]);
    expect(asNumberArray([1, 'bad', Number.NaN, 2])).toEqual([1, 2]);
    expect(isPresetsResponse(null)).toBe(false);
    expect(isSupplyPlanResponse(null)).toBe(false);
    expect(isDecisionBriefing(null)).toBe(false);
    expect(
      validateInventoryInputs([{ currentStock: 5, daysUntilExpiry: 0 }]).length,
    ).toBe(1);
    const sparseInv: Record<string, unknown>[] = [];
    sparseInv.length = 1;
    expect(validateInventoryInputs(sparseInv)).toEqual([]);

    const container = document.createElement('div');
    renderExpiryCards(container, []);
    expect(container.textContent).toContain('No at-risk expiring stock');
    renderRedistributionCards(container, []);
    expect(container.textContent).toContain('No feasible inter-facility transfers');
    renderProcurementCards(container, []);
    expect(container.textContent).toContain('no purchase orders needed');
    renderDecisionBriefing(container, {
      modelUsed: 'rule-v1',
      summary: 'All clear.',
      recommendedActions: [],
    });
    expect(container.querySelector('ul')).toBeNull();
  });

  it('covers simulator burn/expiry change handlers and theme localStorage error fallback', () => {
    loadAppDom();
    const editor = document.createElement('div');
    const dataset: Record<string, unknown> = {
      facilities: [{ id: 'f1', name: 'Fac 1' }],
      medicines: [{ id: 'm1', name: 'Med 1' }],
      inventory: [
        {
          facilityId: 'f1',
          medicineId: 'm1',
          currentStock: 10,
          dailyConsumptionHistory: [],
          daysUntilExpiry: 20,
        },
        {
          facilityId: 'f-unknown',
          medicineId: 'm-unknown',
          currentStock: 1,
          dailyConsumptionHistory: [1],
          daysUntilExpiry: 10,
        },
      ],
    };
    renderInventoryEditor(editor, dataset);
    const inputs = editor.querySelectorAll('input');
    const burnInput = inputs[1];
    const expInput = inputs[2];
    if (burnInput instanceof HTMLInputElement && expInput instanceof HTMLInputElement) {
      burnInput.value = '4';
      burnInput.dispatchEvent(new Event('change'));
      expInput.value = '30';
      expInput.dispatchEvent(new Event('change'));
    }
    const inv = dataset['inventory'];
    if (Array.isArray(inv)) {
      expect(inv[0]).toMatchObject({
        dailyConsumptionHistory: [4, 4, 4, 4],
        daysUntilExpiry: 30,
      });
    }

    const btn = document.getElementById('theme-toggle');
    if (btn instanceof HTMLButtonElement) {
      window.localStorage.setItem('medshield-theme', 'dark');
      initThemeToggle(document, btn);
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      window.localStorage.removeItem('medshield-theme');

      const origStorage = window.localStorage;
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get: () => {
          throw new Error('storage blocked');
        },
      });
      initThemeToggle(document, btn);
      btn.click();
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: origStorage,
      });
    }
  });

  it('covers error, network failure, preset switching, and missing DOM guards in main/plan-runner', async () => {
    const emptyDoc = document.implementation.createHTMLDocument('empty');
    await initMedShield(emptyDoc, () => Promise.resolve(new Response('{}')));
    await executePlanFetch(emptyDoc, () => Promise.resolve(new Response('{}')), {
      payload: {},
    });

    loadAppDom();
    document.getElementById('kpi-grid')?.remove();
    await executePlanFetch(
      document,
      () =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              summary: {},
              forecasts: [],
              transfers: [],
              purchaseOrders: [],
            }),
            { status: 200 },
          ),
        ),
      { payload: {} },
    );

    loadAppDom();
    const banner = document.getElementById('error-summary');
    if (banner) showErrors(banner, ['Err 1']);

    await initMedShield(document, () => Promise.reject(new Error('offline')));
    document
      .getElementById('supply-form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(banner?.textContent).toContain('Failed to load simulation presets');

    loadAppDom();
    let callCount = 0;
    const flakyFetch: typeof fetch = (input) => {
      callCount += 1;
      const url = requestUrl(input);
      if (url.endsWith('/api/presets')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              presets: [
                {
                  id: 'p1',
                  label: 'Preset 1',
                  facilities: [
                    {
                      id: 'f1',
                      name: 'F1',
                      region: 'R',
                      coldChainCapable: true,
                      maxTransferDistanceKm: 100,
                    },
                  ],
                  medicines: [
                    {
                      id: 'm1',
                      name: 'M1',
                      unitCostUsd: 5,
                      coldChainRequired: false,
                      leadTimeDays: 5,
                      safetyBufferDays: 7,
                    },
                  ],
                  inventory: [
                    {
                      facilityId: 'f1',
                      medicineId: 'm1',
                      currentStock: 10,
                      dailyConsumptionHistory: [1],
                      daysUntilExpiry: 30,
                    },
                  ],
                },
                {
                  id: 'p2',
                  label: 'Preset 2',
                  facilities: [
                    {
                      id: 'f2',
                      name: 'F2',
                      region: 'R',
                      coldChainCapable: true,
                      maxTransferDistanceKm: 100,
                    },
                  ],
                  medicines: [
                    {
                      id: 'm2',
                      name: 'M2',
                      unitCostUsd: 5,
                      coldChainRequired: false,
                      leadTimeDays: 5,
                      safetyBufferDays: 7,
                    },
                  ],
                  inventory: [
                    {
                      facilityId: 'f2',
                      medicineId: 'm2',
                      currentStock: 10,
                      dailyConsumptionHistory: [1],
                      daysUntilExpiry: 30,
                    },
                  ],
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (callCount === 2) {
        return Promise.resolve(
          new Response(JSON.stringify({ error: 'bad' }), { status: 500 }),
        );
      }
      return Promise.reject(new Error('network down'));
    };

    await initMedShield(document, flakyFetch);
    const select = document.getElementById('preset-select');
    if (select instanceof HTMLSelectElement) {
      select.value = 'non-existent';
      select.dispatchEvent(new Event('change'));
      select.value = 'p2';
      select.dispatchEvent(new Event('change'));
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(document.getElementById('error-summary')?.textContent).toContain(
      'Network error',
    );

    loadAppDom();
    document.getElementById('operator-notes')?.remove();
    const partialAiFetch: typeof fetch = (input) => {
      const url = requestUrl(input);
      if (url.endsWith('/api/presets')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              presets: [
                {
                  id: 'p1',
                  label: 'Preset 1',
                  facilities: [
                    {
                      id: 'f1',
                      name: 'F1',
                      region: 'R',
                      coldChainCapable: true,
                      maxTransferDistanceKm: 100,
                    },
                  ],
                  medicines: [
                    {
                      id: 'm1',
                      name: 'M1',
                      unitCostUsd: 5,
                      coldChainRequired: false,
                      leadTimeDays: 5,
                      safetyBufferDays: 7,
                    },
                  ],
                  inventory: [
                    {
                      facilityId: 'f1',
                      medicineId: 'm1',
                      currentStock: 10,
                      dailyConsumptionHistory: [1],
                      daysUntilExpiry: 30,
                    },
                  ],
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.endsWith('/api/supply-plan')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              summary: {},
              forecasts: [],
              transfers: [],
              purchaseOrders: [],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ error: 'ai unavailable' }), { status: 500 }),
      );
    };
    await initMedShield(document, partialAiFetch);

    vi.resetModules();
    globalThis.fetch = () => Promise.resolve(new Response('{}', { status: 500 }));
    await import('../../public/js/main.js');
  });
});
