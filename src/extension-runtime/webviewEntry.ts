import DOMPurify from 'dompurify';
import mermaid from 'mermaid';
import { instance as loadViz } from '@viz-js/viz';
import { compileDocument } from '../utils/markdownEngine';
import { renderPlantUmlToSvg } from '../utils/plantumlRenderer';
import { buildThemeCss, getThemeById, SYSTEM_THEME_ID } from '../utils/themeRegistry';
import { normalizeRenderedSvg, prepareHtmlForPdfExport } from '../utils/pdfExport';

declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
};

interface RenderMessage {
  type: 'render';
  text: string;
  fileName: string;
  theme: string;
  customCss?: string;
}

interface ThemeMessage {
  type: 'theme';
  theme: string;
  customCss?: string;
}

interface RequestPdfMessage {
  type: 'requestPdfHtml';
}

type InboundMessage = RenderMessage | ThemeMessage | RequestPdfMessage;

const vscode = acquireVsCodeApi();
const root = document.getElementById('ml-root') as HTMLElement | null;
const themeStyleEl = document.createElement('style');
document.head.appendChild(themeStyleEl);

let lastText = '';
let lastFileName = '';
let lastThemeId = SYSTEM_THEME_ID;
let lastCustomCss = '';
let mermaidReady = false;
let vizPromise: ReturnType<typeof loadViz> | null = null;

function detectSystemDark(): boolean {
  const body = document.body;
  if (body.classList.contains('vscode-dark') || body.classList.contains('vscode-high-contrast')) {
    return true;
  }
  if (body.classList.contains('vscode-light')) {
    return false;
  }
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function sanitizeHtml(raw: string): string {
  return DOMPurify.sanitize(raw, {
    ADD_ATTR: ['data-diagram-id', 'data-diagram-lang', 'data-diagram-stage', 'data-copy-code', 'aria-label'],
  });
}

function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['foreignObject'],
  });
}

function applyTheme(themeId: string, customCss: string) {
  const theme = getThemeById(themeId, detectSystemDark());
  themeStyleEl.textContent = buildThemeCss(theme, customCss);
}

async function renderDocument(text: string, fileName: string, themeId: string, customCss: string) {
  if (!root) return;
  applyTheme(themeId, customCss);

  const compiled = compileDocument(text, fileName, sanitizeHtml);
  root.innerHTML = `<div class="marklens-preview-inner">${compiled.html}</div>`;

  if (!mermaidReady) {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: 'default',
    });
    mermaidReady = true;
  }

  for (let i = 0; i < compiled.diagrams.length; i++) {
    const diag = compiled.diagrams[i];
    const slot = root.querySelector<HTMLElement>(`[data-diagram-stage="${CSS.escape(diag.id)}"]`);
    if (!slot) continue;

    try {
      if (diag.language === 'plantuml') {
        const { svg } = renderPlantUmlToSvg(diag.code);
        slot.innerHTML = sanitizeSvg(svg);
        const svgEl = slot.querySelector<SVGElement>('svg');
        if (svgEl) normalizeRenderedSvg(svgEl);
      } else if (diag.language === 'graphviz') {
        if (!vizPromise) vizPromise = loadViz();
        const viz = await vizPromise;
        const svgEl = viz.renderSVGElement(diag.code);
        slot.innerHTML = '';
        normalizeRenderedSvg(svgEl);
        slot.appendChild(svgEl);
      } else if (diag.language === 'mermaid') {
        const { svg } = await mermaid.render(`ml-vsc-mmd-${Date.now()}-${i}`, diag.code);
        slot.innerHTML = sanitizeSvg(svg);
        const svgEl = slot.querySelector<SVGElement>('svg');
        if (svgEl) normalizeRenderedSvg(svgEl);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Diagram syntax error';
      slot.innerHTML = `<pre class="ml-diagram-error">${msg.replace(/[<>&]/g, '')}</pre>`;
    }
  }
}

root?.addEventListener('click', async (event) => {
  const target = event.target as HTMLElement | null;
  const copyBtn = target?.closest<HTMLButtonElement>('.ml-code-copy-btn');
  if (!copyBtn) return;
  const encoded = copyBtn.getAttribute('data-copy-code');
  if (!encoded) return;
  try {
    await navigator.clipboard.writeText(decodeURIComponent(encoded));
    copyBtn.textContent = 'Copied';
    setTimeout(() => {
      copyBtn.textContent = 'Copy';
    }, 1200);
  } catch {
    copyBtn.textContent = 'Copy failed';
  }
});

// React live when VS Code or OS switches light/dark theme while 'system' is active
const bodyObserver = new MutationObserver(() => {
  if (lastThemeId === SYSTEM_THEME_ID) {
    applyTheme(lastThemeId, lastCustomCss);
  }
});
bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

if (typeof window.matchMedia === 'function') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (lastThemeId === SYSTEM_THEME_ID) {
      applyTheme(lastThemeId, lastCustomCss);
    }
  });
}

window.addEventListener('message', (event: MessageEvent<InboundMessage>) => {
  const msg = event.data;
  if (!msg) return;
  if (msg.type === 'render') {
    lastText = msg.text;
    lastFileName = msg.fileName || '';
    lastThemeId = msg.theme || SYSTEM_THEME_ID;
    lastCustomCss = msg.customCss ?? lastCustomCss;
    void renderDocument(lastText, lastFileName, lastThemeId, lastCustomCss);
  } else if (msg.type === 'theme') {
    lastThemeId = msg.theme;
    if (msg.customCss !== undefined) lastCustomCss = msg.customCss;
    applyTheme(lastThemeId, lastCustomCss);
  } else if (msg.type === 'requestPdfHtml' && root) {
    vscode.postMessage({
      type: 'exportPdf',
      html: prepareHtmlForPdfExport(root),
      css: themeStyleEl.textContent || '',
    });
  }
});

vscode.postMessage({ type: 'ready' });
