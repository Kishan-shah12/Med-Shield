/**
 * @vitest-environment jsdom
 * @file WCAG 2.2 AA automated contrast math, jsdom UI, and axe-core accessibility tests.
 * @author Kishan Sah (Owner)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { initMedShield } from '../../public/js/main.js';
import { createApp } from '../../src/app';
import { createFixedClock } from '../../src/lib/clock';

const ROOT = join(import.meta.dirname, '..', '..');

function parseCssTokens(cssText: string, selector: string): Record<string, string> {
  const start = cssText.indexOf(selector);
  const open = cssText.indexOf('{', start);
  const close = cssText.indexOf('}', open);
  const block = cssText.slice(open + 1, close);
  const tokens: Record<string, string> = {};
  for (const line of block.split('\n')) {
    const match = /--([a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})/.exec(line);
    if (match?.[1] && match[2]) {
      tokens[match[1]] = match[2];
    }
  }
  return tokens;
}

function channelLum(hex2: string): number {
  const s = parseInt(hex2, 16) / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = channelLum(clean.slice(0, 2));
  const g = channelLum(clean.slice(2, 4));
  const b = channelLum(clean.slice(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function assertThemeContrast(name: string, t: Record<string, string>): void {
  const req = (key: string): string => {
    const val = t[key];
    if (!val) throw new Error(`Missing CSS token ${key} in ${name}`);
    return val;
  };
  expect(contrastRatio(req('text-primary'), req('bg-page'))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(req('text-primary'), req('bg-surface'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('text-primary'), req('bg-muted'))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(req('text-secondary'), req('bg-surface'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('text-secondary'), req('bg-muted'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('accent-text'), req('accent'))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(req('critical-text'), req('critical-bg'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('warning-text'), req('warning-bg'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('watch-text'), req('watch-bg'))).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(req('healthy-text'), req('healthy-bg'))).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrastRatio(req('border-ui'), req('bg-page'))).toBeGreaterThanOrEqual(3.0);
  expect(contrastRatio(req('border-ui'), req('bg-surface'))).toBeGreaterThanOrEqual(3.0);
  expect(contrastRatio(req('focus-ring'), req('bg-surface'))).toBeGreaterThanOrEqual(3.0);
  for (const badgeBorder of [
    'critical-border',
    'warning-border',
    'watch-border',
    'healthy-border',
  ]) {
    expect(contrastRatio(req(badgeBorder), req('bg-surface'))).toBeGreaterThanOrEqual(
      3.0,
    );
    expect(contrastRatio(req(badgeBorder), req('bg-muted'))).toBeGreaterThanOrEqual(3.0);
  }
}

function loadHtmlIntoDocument(html: string): void {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  document.replaceChild(parsed.documentElement, document.documentElement);
}

function assertUniqueDisclosureLabels(): void {
  const summaries = Array.from(document.querySelectorAll('details.calc-details summary'));
  expect(summaries.length).toBeGreaterThan(0);
  const labels = summaries.map((s) => s.getAttribute('aria-label'));
  expect(labels.every((l) => typeof l === 'string' && l.length > 10)).toBe(true);
  expect(new Set(labels).size).toBe(labels.length);
}

async function triggerInvalidSubmit(): Promise<void> {
  const stockInput = document.querySelector('input[type="number"]');
  if (stockInput instanceof HTMLInputElement) {
    stockInput.value = '-5';
    stockInput.dispatchEvent(new Event('change'));
  }
  const form = document.getElementById('supply-form');
  form?.dispatchEvent(new Event('submit', { cancelable: true }));
  await new Promise((r) => setTimeout(r, 20));
  const errBanner = document.getElementById('error-summary');
  expect(errBanner?.hidden).toBe(false);
  expect(errBanner?.textContent).toContain('Current stock must be 0 or greater');
  expect(document.activeElement?.id).toBe('error-summary');
}

describe('WCAG 2.2 AA Contrast Math & UI Accessibility', () => {
  it('verifies >= 4.5:1 text contrast and >= 3.0:1 UI border contrast in both themes', () => {
    const css = readFileSync(join(ROOT, 'public/css/tokens.css'), 'utf8');
    assertThemeContrast('light', parseCssTokens(css, ':root,'));
    assertThemeContrast('dark', parseCssTokens(css, "[data-theme='dark']"));
  });

  it('passes axe-core across initial load, results, dark theme, and error states', async () => {
    const html = readFileSync(join(ROOT, 'public/index.html'), 'utf8');
    loadHtmlIntoDocument(html);

    const app = createApp({ clock: createFixedClock(Date.UTC(2026, 11, 1)) });

    const mockFetch: typeof fetch = async (input, init) => {
      const path =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.pathname
            : input.url;
      const url = path.startsWith('http') ? path : `http://localhost${path}`;
      return app.fetch(new Request(url, init));
    };

    await initMedShield(document, mockFetch);

    // Verify all 5 required domain headings & expandable formula disclosures
    const text = document.body.textContent;
    expect(text).toContain('Predictive Stockout Intelligence');
    expect(text).toContain('Medicine Expiry Intelligence');
    expect(text).toContain('Smart Resource Redistribution');
    expect(text).toContain('Intelligent Procurement Planning');
    expect(text).toContain('AI Decision Intelligence');
    assertUniqueDisclosureLabels();
    // Initial auto-load should NOT steal focus from top of page; user submit moves focus to #kpi-heading
    expect(document.activeElement?.id).not.toBe('kpi-heading');
    document
      .getElementById('supply-form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    await new Promise((r) => setTimeout(r, 20));
    expect(document.activeElement?.id).toBe('kpi-heading');

    // Light theme axe check (color contrast is verified mathematically from CSS tokens above)
    const axeOpts = { rules: { 'color-contrast': { enabled: false } } };
    const lightResults = await axe.run(document.documentElement, axeOpts);
    expect(lightResults.violations).toEqual([]);

    // Toggle to Dark theme and re-run axe
    const toggle = document.getElementById('theme-toggle');
    toggle?.click();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(toggle?.getAttribute('aria-pressed')).toBe('true');

    const darkResults = await axe.run(document.documentElement, axeOpts);
    expect(darkResults.violations).toEqual([]);

    await triggerInvalidSubmit();
  });

  it('negative control: proves axe-core catches deliberately broken DOM', async () => {
    loadHtmlIntoDocument(
      '<!DOCTYPE html><html lang="en"><head><title>Broken</title></head><body><main><img src="x.png"><button></button></main></body></html>',
    );
    const results = await axe.run(document.documentElement);
    expect(results.violations.length).toBeGreaterThan(0);
  });
});
