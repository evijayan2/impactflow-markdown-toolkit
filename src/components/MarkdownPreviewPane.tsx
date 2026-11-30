import React, { useEffect, useMemo, useRef } from 'react';
import DOMPurify from 'dompurify';
import mermaid from 'mermaid';
import { instance as loadViz } from '@viz-js/viz';
import { compileDocument, ExtractedDiagram, HeadingItem } from '../utils/markdownEngine';
import { renderPlantUmlToSvg } from '../utils/plantumlRenderer';
import { buildThemeCss, ReadingTheme } from '../utils/themeRegistry';
import { normalizeRenderedSvg, prepareHtmlForPdfExport, PRINT_LIGHT_THEME_CSS } from '../utils/pdfExport';

interface MarkdownPreviewPaneProps {
  markdown: string;
  fileName: string;
  theme: ReadingTheme;
  customCss: string;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  onHeadingsParsed?: (headings: HeadingItem[]) => void;
  onExportHtmlReady?: (getter: () => string) => void;
}

let mermaidInitialized = false;
let vizPromise: ReturnType<typeof loadViz> | null = null;

function getVizInstance() {
  if (!vizPromise) {
    vizPromise = loadViz();
  }
  return vizPromise;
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

export const MarkdownPreviewPane: React.FC<MarkdownPreviewPaneProps> = ({
  markdown,
  fileName,
  theme,
  customCss,
  scrollContainerRef,
  onHeadingsParsed,
  onExportHtmlReady,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);

  const compiled = useMemo(() => {
    return compileDocument(markdown, fileName, sanitizeHtml);
  }, [markdown, fileName]);

  const themeCss = useMemo(() => {
    return buildThemeCss(theme, customCss);
  }, [theme, customCss]);

  useEffect(() => {
    onHeadingsParsed?.(compiled.headings);
  }, [compiled.headings, onHeadingsParsed]);

  useEffect(() => {
    if (!onExportHtmlReady) return;
    onExportHtmlReady(() => {
      const innerHtml = stageRef.current ? prepareHtmlForPdfExport(stageRef.current) : compiled.html;
      return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${fileName.replace(/[<>&"]/g, '')}</title>
<style>
${themeCss}
body { margin: 0; padding: 32px 24px; background: var(--ml-bg, #fff); color: var(--ml-fg, #0f172a); }
.marklens-preview { max-width: var(--ml-max-width, 78ch); margin: 0 auto; }
.marklens-preview :not(pre) > code { font-family: monospace; font-size: 0.875em; padding: 0.15em 0.4em; border-radius: 5px; background: var(--ml-inline-code-bg, rgba(148,163,184,0.15)); color: var(--ml-inline-code-fg, var(--ml-fg)); }
.marklens-preview pre.ml-code-block { border: 1px solid var(--ml-border, #e2e8f0); border-radius: 8px; overflow: hidden; background: var(--ml-code-bg, #f8fafc); }
.marklens-preview .ml-code-header { display: flex; justify-content: space-between; padding: 6px 12px; border-bottom: 1px solid var(--ml-border, #e2e8f0); font-size: 12px; }
.marklens-preview .ml-code-copy-btn { display: none; }
.marklens-preview pre.ml-code-block code.hljs { display: block; padding: 14px; overflow-x: auto; font-family: monospace; font-size: 13px; color: var(--ml-code-fg, #1e293b); }
.marklens-preview .ml-diagram-card { border: 1px solid var(--ml-border, #e2e8f0); border-radius: 10px; margin: 20px 0; overflow: hidden; background: var(--ml-diagram-bg, #fff); }
.marklens-preview .ml-diagram-bar { padding: 6px 12px; border-bottom: 1px solid var(--ml-border, #e2e8f0); font-size: 12px; display: flex; justify-content: space-between; }
.marklens-preview .ml-diagram-stage { padding: 16px; display: flex; justify-content: center; background: #fff; }
.marklens-preview table { width: 100%; border-collapse: collapse; margin: 16px 0; }
.marklens-preview th, .marklens-preview td { padding: 8px 12px; border: 1px solid var(--ml-border, #e2e8f0); text-align: left; }
${PRINT_LIGHT_THEME_CSS}
</style>
</head>
<body>
  <article class="marklens-preview">${innerHtml}</article>
</body>
</html>`;
    });
  }, [compiled.html, fileName, onExportHtmlReady, themeCss]);

  // Hydrate Mermaid, Graphviz DOT, and PlantUML diagrams asynchronously
  useEffect(() => {
    let cancelled = false;
    const container = stageRef.current;
    if (!container) return;

    if (!mermaidInitialized) {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'default',
        fontFamily: 'Plus Jakarta Sans, sans-serif',
      });
      mermaidInitialized = true;
    }

    const renderDiagram = async (diag: ExtractedDiagram, index: number) => {
      const slot = container.querySelector<HTMLElement>(
        `[data-diagram-stage="${CSS.escape(diag.id)}"]`
      );
      if (!slot) return;

      try {
        if (diag.language === 'plantuml') {
          const { svg } = renderPlantUmlToSvg(diag.code);
          if (!cancelled) {
            slot.innerHTML = sanitizeSvg(svg);
            const svgEl = slot.querySelector<SVGElement>('svg');
            if (svgEl) normalizeRenderedSvg(svgEl);
          }
          return;
        }

        if (diag.language === 'graphviz') {
          const viz = await getVizInstance();
          const svgEl = viz.renderSVGElement(diag.code);
          if (!cancelled) {
            slot.innerHTML = '';
            normalizeRenderedSvg(svgEl);
            slot.appendChild(svgEl);
          }
          return;
        }

        if (diag.language === 'mermaid') {
          const renderId = `ml-mmd-${Date.now()}-${index}`;
          const { svg } = await mermaid.render(renderId, diag.code);
          if (!cancelled) {
            slot.innerHTML = sanitizeSvg(svg);
            const svgEl = slot.querySelector<SVGElement>('svg');
            if (svgEl) normalizeRenderedSvg(svgEl);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : 'Unable to parse diagram syntax';
          slot.innerHTML = '';
          const errorWrap = document.createElement('div');
          errorWrap.className =
            'w-full rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs text-red-800';
          const title = document.createElement('div');
          title.className = 'font-semibold';
          title.textContent = `Diagram syntax error (${diag.rawLanguage})`;
          const body = document.createElement('div');
          body.className = 'mt-1 font-mono text-[11px] opacity-90 whitespace-pre-wrap';
          body.textContent = message;
          errorWrap.appendChild(title);
          errorWrap.appendChild(body);
          slot.appendChild(errorWrap);
        }
      }
    };

    compiled.diagrams.forEach((diag, idx) => {
      void renderDiagram(diag, idx);
    });

    return () => {
      cancelled = true;
    };
  }, [compiled.diagrams, compiled.html]);

  // Wire Copy buttons inside highlighted code blocks
  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    const handleClick = async (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const btn = target?.closest<HTMLButtonElement>('.ml-code-copy-btn');
      if (!btn) return;
      const encoded = btn.getAttribute('data-copy-code');
      if (!encoded) return;

      try {
        await navigator.clipboard.writeText(decodeURIComponent(encoded));
        const original = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.textContent = original || 'Copy';
        }, 1400);
      } catch {
        btn.textContent = 'Copy unavailable';
      }
    };

    container.addEventListener('click', handleClick);
    return () => container.removeEventListener('click', handleClick);
  }, [compiled.html]);

  return (
    <div
      ref={scrollContainerRef}
      data-testid="markdown-preview-pane"
      className="marklens-preview print-only-container h-full overflow-y-auto px-6 py-8 md:px-10 md:py-10 transition-colors duration-150"
    >
      <style>{themeCss}</style>
      <div
        ref={stageRef}
        className="marklens-preview-inner"
        dangerouslySetInnerHTML={{ __html: compiled.html }}
      />
    </div>
  );
};
