import DOMPurify from 'dompurify';
import mermaid from 'mermaid';
import { instance as loadViz } from '@viz-js/viz';
import { compileMarkdown } from '../utils/markdownEngine';
import { renderPlantUmlToSvg } from '../utils/plantumlRenderer';
import { buildThemeCss, getThemeById } from '../utils/themeRegistry';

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
const titleEl = document.getElementById('ml-filename') as HTMLElement | null;
const splitBtn = document.getElementById('ml-split-btn');
const pdfBtn = document.getElementById('ml-pdf-btn');
const themeStyleEl = document.createElement('style');
document.head.appendChild(themeStyleEl);

let lastText = '';
let lastThemeId = 'github-clean';
let lastCustomCss = '';
let mermaidReady = false;
let vizPromise: ReturnType<typeof loadViz> | null = null;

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
  const theme = getThemeById(themeId);
  themeStyleEl.textContent = buildThemeCss(theme, customCss);
}

async function renderMarkdownDocument(text: string, themeId: string, customCss: string) {
  if (!root) return;
  applyTheme(themeId, customCss);

  const compiled = compileMarkdown(text, sanitizeHtml);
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
      } else if (diag.language === 'graphviz') {
        if (!vizPromise) vizPromise = loadViz();
        const viz = await vizPromise;
        const svgEl = viz.renderSVGElement(diag.code);
        slot.innerHTML = '';
        slot.appendChild(svgEl);
      } else if (diag.language === 'mermaid') {
        const { svg } = await mermaid.render(`ml-vsc-mmd-${Date.now()}-${i}`, diag.code);
        slot.innerHTML = sanitizeSvg(svg);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Diagram syntax error';
      slot.innerHTML = `<pre class="ml-diagram-error">${msg.replace(/[<>&]/g, '')}</pre>`;
    }
  }
}

splitBtn?.addEventListener('click', () => {
  vscode.postMessage({ type: 'toggleSplit' });
});

pdfBtn?.addEventListener('click', () => {
  if (!root) return;
  vscode.postMessage({
    type: 'exportPdf',
    html: root.innerHTML,
    css: themeStyleEl.textContent || '',
  });
});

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

window.addEventListener('message', (event: MessageEvent<InboundMessage>) => {
  const msg = event.data;
  if (!msg) return;
  if (msg.type === 'render') {
    lastText = msg.text;
    lastThemeId = msg.theme || lastThemeId;
    lastCustomCss = msg.customCss ?? lastCustomCss;
    if (titleEl) titleEl.textContent = msg.fileName;
    void renderMarkdownDocument(lastText, lastThemeId, lastCustomCss);
  } else if (msg.type === 'theme') {
    lastThemeId = msg.theme;
    if (msg.customCss !== undefined) lastCustomCss = msg.customCss;
    applyTheme(lastThemeId, lastCustomCss);
  } else if (msg.type === 'requestPdfHtml' && root) {
    vscode.postMessage({
      type: 'exportPdf',
      html: root.innerHTML,
      css: themeStyleEl.textContent || '',
    });
  }
});

vscode.postMessage({ type: 'ready' });
