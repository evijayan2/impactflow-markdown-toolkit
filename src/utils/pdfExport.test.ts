import test from 'node:test';
import assert from 'node:assert/strict';
import { PRINT_LIGHT_THEME_CSS, sanitizeSvgPrintMarkup } from './pdfExport';

test('PRINT_LIGHT_THEME_CSS resets dark theme variables and enforces block single-page SVG layout', () => {
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('--ml-heading: #09090b'));
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('--ml-inline-code-bg: #f1f5f9'));
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('--ml-inline-code-fg: #0f172a'));
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('display: block !important'));
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('max-height: 225mm !important'));
  assert.ok(PRINT_LIGHT_THEME_CSS.includes('min-height: 0 !important'));
});

test('sanitizeSvgPrintMarkup removes inline max-width style overrides on SVG tags', () => {
  const raw = '<div class="ml-diagram-stage"><svg id="m1" width="100%" style="max-width: 420px; background: red;" viewBox="0 0 420 1600"></svg></div>';
  const cleaned = sanitizeSvgPrintMarkup(raw);
  assert.equal(cleaned.includes('max-width: 420px'), false);
  assert.ok(cleaned.includes('viewBox="0 0 420 1600"'));
});
