/**
 * Utilities for normalizing diagram SVGs and generating high-contrast,
 * single-page-safe print/PDF CSS across both the Workbench and VS Code extension.
 */

export function normalizeRenderedSvg(svg: SVGElement): void {
  const vbAttr = svg.getAttribute('viewBox');
  let vbW = 0;
  let vbH = 0;

  if (vbAttr) {
    const parts = vbAttr
      .trim()
      .split(/[\s,]+/)
      .map((n) => Number.parseFloat(n));
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      vbW = parts[2];
      vbH = parts[3];
    }
  }

  if (vbW <= 0 || vbH <= 0) {
    const attrW = Number.parseFloat(svg.getAttribute('width') || '');
    const attrH = Number.parseFloat(svg.getAttribute('height') || '');
    if (Number.isFinite(attrW) && Number.isFinite(attrH) && attrW > 0 && attrH > 0) {
      vbW = attrW;
      vbH = attrH;
    } else if (typeof svg.getBoundingClientRect === 'function') {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        vbW = rect.width;
        vbH = rect.height;
      }
    }
  }

  if (vbW > 0 && vbH > 0) {
    if (!vbAttr) {
      svg.setAttribute('viewBox', `0 0 ${Math.ceil(vbW)} ${Math.ceil(vbH)}`);
    }
    svg.setAttribute('width', String(Math.ceil(vbW)));
    svg.setAttribute('height', String(Math.ceil(vbH)));
  }

  if (!svg.getAttribute('preserveAspectRatio')) {
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  }

  svg.removeAttribute('style');
  svg.style.maxWidth = '100%';
  svg.style.height = 'auto';
}

export function prepareHtmlForPdfExport(root: HTMLElement): string {
  const liveSvgs = Array.from(root.querySelectorAll<SVGElement>('.ml-diagram-stage svg'));
  const liveBoxes = liveSvgs.map((el) =>
    typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null
  );

  const clone = root.cloneNode(true) as HTMLElement;
  const cloneSvgs = Array.from(clone.querySelectorAll<SVGElement>('.ml-diagram-stage svg'));

  cloneSvgs.forEach((svg, idx) => {
    normalizeRenderedSvg(svg);
    const hasWidth = Number.parseFloat(svg.getAttribute('width') || '') > 0;
    const hasHeight = Number.parseFloat(svg.getAttribute('height') || '') > 0;
    if ((!hasWidth || !hasHeight) && liveBoxes[idx]) {
      const box = liveBoxes[idx];
      if (box && box.width > 0 && box.height > 0) {
        if (!svg.getAttribute('viewBox')) {
          svg.setAttribute('viewBox', `0 0 ${Math.ceil(box.width)} ${Math.ceil(box.height)}`);
        }
        svg.setAttribute('width', String(Math.ceil(box.width)));
        svg.setAttribute('height', String(Math.ceil(box.height)));
      }
    }
  });

  return clone.innerHTML;
}

export function sanitizeSvgPrintMarkup(html: string): string {
  // Strip inline max-width/height style attributes on diagram SVGs inside standalone print HTML
  // so @media print max-width/max-height rules scale tall diagrams cleanly on a single page.
  return html.replace(/<svg\b([^>]*)>/gi, (full, attrs: string) => {
    const cleaned = attrs.replace(/\sstyle\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
    return `<svg${cleaned}>`;
  });
}

export const PRINT_LIGHT_THEME_CSS = `
@media print {
  @page {
    size: A4;
    margin: 14mm;
  }

  html,
  body,
  .marklens-preview {
    background: #ffffff !important;
    color: #0f172a !important;
    min-height: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
    --ml-bg: #ffffff;
    --ml-fg: #0f172a;
    --ml-heading: #09090b;
    --ml-muted: #475569;
    --ml-accent: #1d4ed8;
    --ml-border: #cbd5e1;
    --ml-blockquote-bg: #f8fafc;
    --ml-table-header: #f1f5f9;
    --ml-inline-code-bg: #f1f5f9;
    --ml-inline-code-fg: #0f172a;
    --ml-code-bg: #f8fafc;
    --ml-code-fg: #0f172a;
    --ml-code-border: #cbd5e1;
    --ml-code-header-bg: #f1f5f9;
    --ml-diagram-bg: #ffffff;
    --ml-tok-comment: #64748b;
    --ml-tok-keyword: #7c3aed;
    --ml-tok-string: #047857;
    --ml-tok-number: #b45309;
    --ml-tok-function: #1d4ed8;
    --ml-tok-type: #0369a1;
    --ml-tok-var: #0f172a;
  }

  .marklens-preview-inner {
    max-width: 100% !important;
  }

  .marklens-preview h1,
  .marklens-preview h2,
  .marklens-preview h3,
  .marklens-preview h4 {
    color: #09090b !important;
    border-bottom-color: #cbd5e1 !important;
    break-after: avoid;
    page-break-after: avoid;
  }

  .marklens-preview p,
  .marklens-preview li {
    color: #0f172a !important;
  }

  .marklens-preview hr {
    border-top-color: #cbd5e1 !important;
  }

  .marklens-preview a {
    color: #1d4ed8 !important;
  }

  .marklens-preview blockquote {
    background: #f8fafc !important;
    color: #334155 !important;
    border-color: #cbd5e1 !important;
    break-inside: avoid;
  }

  .marklens-preview :not(pre) > code {
    background: #f1f5f9 !important;
    color: #0f172a !important;
    border: 1px solid #e2e8f0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .marklens-preview pre.ml-code-block {
    background: #f8fafc !important;
    border-color: #cbd5e1 !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .marklens-preview .ml-code-header {
    background: #f1f5f9 !important;
    color: #334155 !important;
    border-bottom-color: #cbd5e1 !important;
  }

  .marklens-preview pre.ml-code-block code.hljs {
    color: #0f172a !important;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .marklens-preview table {
    border-color: #cbd5e1 !important;
    break-inside: avoid;
  }

  .marklens-preview th {
    background: #f1f5f9 !important;
    color: #09090b !important;
    border-color: #cbd5e1 !important;
  }

  .marklens-preview td {
    color: #0f172a !important;
    border-color: #cbd5e1 !important;
  }

  .marklens-preview .ml-diagram-card {
    background: #ffffff !important;
    border: 1px solid #cbd5e1 !important;
    overflow: visible !important;
    break-inside: avoid;
    page-break-inside: avoid;
  }

  .marklens-preview .ml-diagram-bar {
    background: #f1f5f9 !important;
    color: #334155 !important;
    border-bottom-color: #cbd5e1 !important;
  }

  .marklens-preview .ml-diagram-stage {
    display: block !important;
    text-align: center !important;
    padding: 12px !important;
    overflow: visible !important;
  }

  .marklens-preview .ml-diagram-stage svg {
    display: block !important;
    margin: 0 auto !important;
    width: auto !important;
    height: auto !important;
    max-width: 100% !important;
    max-height: 225mm !important;
  }

  .ml-code-copy-btn {
    display: none !important;
  }
}
`;
