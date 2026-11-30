import { Marked } from 'marked';
import hljs from 'highlight.js';

export type DiagramLanguage = 'mermaid' | 'graphviz' | 'plantuml';

export interface HeadingItem {
  id: string;
  level: number;
  text: string;
}

export interface DocumentStats {
  words: number;
  lines: number;
  readingMinutes: number;
  headings: number;
  codeBlocks: number;
  diagrams: number;
}

export interface ExtractedDiagram {
  id: string;
  language: DiagramLanguage;
  rawLanguage: string;
  code: string;
}

export interface CompiledMarkdownResult {
  html: string;
  headings: HeadingItem[];
  diagrams: ExtractedDiagram[];
  stats: DocumentStats;
}

const MERMAID_LANGS = new Set(['mermaid', 'mmd']);
const GRAPHVIZ_LANGS = new Set(['dot', 'graphviz', 'gv']);
const PLANTUML_LANGS = new Set(['plantuml', 'puml', 'uml']);

export function isMermaidFilename(fileName: string): boolean {
  return /\.(mmd|mermaid)$/i.test(fileName.trim());
}

export function normalizeDiagramLanguage(lang: string): DiagramLanguage | null {
  const clean = lang.trim().toLowerCase().split(/\s+/)[0] || '';
  if (MERMAID_LANGS.has(clean)) return 'mermaid';
  if (GRAPHVIZ_LANGS.has(clean)) return 'graphviz';
  if (PLANTUML_LANGS.has(clean)) return 'plantuml';
  return null;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~]/g, '')
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-') || 'section';
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeBasicEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const headings: HeadingItem[] = [];
  const seen = new Map<string, number>();
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let fenceChar = '';

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      continue;
    }
    if (inFence) continue;

    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (!match) continue;

    const level = match[1].length;
    const rawText = match[2]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[`*_~]/g, '')
      .trim();
    if (!rawText) continue;

    const base = slugifyHeading(rawText);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count}`;
    headings.push({ id, level, text: rawText });
  }

  return headings;
}

export function computeDocumentStats(content: string, fileName = ''): DocumentStats {
  const lines = content ? content.split(/\r?\n/).length : 0;

  if (isMermaidFilename(fileName)) {
    const words = content.trim() ? content.trim().split(/\s+/).length : 0;
    return {
      words,
      lines,
      readingMinutes: 1,
      headings: 0,
      codeBlocks: 0,
      diagrams: content.trim() ? 1 : 0,
    };
  }

  const headings = extractHeadings(content).length;
  let codeBlocks = 0;
  let diagrams = 0;
  let inFence = false;
  let fenceChar = '';

  for (const line of content.split(/\r?\n/)) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)\s*([a-zA-Z0-9_-]*)/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (!inFence) {
        inFence = true;
        fenceChar = marker;
        const lang = fenceMatch[2] || '';
        if (normalizeDiagramLanguage(lang)) {
          diagrams += 1;
        } else {
          codeBlocks += 1;
        }
      } else if (marker === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
    }
  }

  const strippedWords = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`~\-|[\]()]/g, ' ')
    .trim();
  const words = strippedWords ? strippedWords.split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(words / 210));

  return {
    words,
    lines,
    readingMinutes,
    headings,
    codeBlocks,
    diagrams,
  };
}

export function compileDocument(
  content: string,
  fileName = '',
  sanitize?: (html: string) => string
): CompiledMarkdownResult {
  if (isMermaidFilename(fileName)) {
    const trimmed = content.trim();
    const diagramId = 'ml-diagram-1';
    const rawHtml = trimmed
      ? `<div class="ml-diagram-card" data-diagram-id="${diagramId}" data-diagram-lang="mermaid">
  <div class="ml-diagram-bar">
    <span>Mermaid Diagram</span>
    <span class="font-mono text-[11px] opacity-75">mmd</span>
  </div>
  <div class="ml-diagram-stage" data-diagram-stage="${diagramId}">
    <span class="text-xs opacity-65">Rendering Mermaid Diagram...</span>
  </div>
</div>\n`
      : `<p class="text-sm opacity-70">Empty Mermaid (.mmd) diagram file. Switch to Split or Source to write diagram syntax.</p>`;

    return {
      html: sanitize ? sanitize(rawHtml) : rawHtml,
      headings: [],
      diagrams: trimmed
        ? [{ id: diagramId, language: 'mermaid', rawLanguage: 'mmd', code: trimmed }]
        : [],
      stats: computeDocumentStats(content, fileName),
    };
  }

  return compileMarkdown(content, sanitize);
}

export function compileMarkdown(
  markdown: string,
  sanitize?: (html: string) => string
): CompiledMarkdownResult {
  const headings: HeadingItem[] = [];
  const seenSlugs = new Map<string, number>();
  const diagrams: ExtractedDiagram[] = [];

  const markedInstance = new Marked({
    gfm: true,
    breaks: false,
  });

  markedInstance.use({
    renderer: {
      heading({ tokens, depth }) {
        const plain = decodeBasicEntities(
          this.parser.parseInline(tokens).replace(/<[^>]+>/g, '').trim()
        );
        const base = slugifyHeading(plain);
        const count = seenSlugs.get(base) ?? 0;
        seenSlugs.set(base, count + 1);
        const id = count === 0 ? base : `${base}-${count}`;
        headings.push({ id, level: depth, text: plain });
        const innerHtml = this.parser.parseInline(tokens);
        return `<h${depth} id="${escapeHtml(id)}">${innerHtml}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const rawLang = (lang || '').trim();
        const diagramKind = normalizeDiagramLanguage(rawLang);
        if (diagramKind) {
          const diagramId = `ml-diagram-${diagrams.length + 1}`;
          diagrams.push({
            id: diagramId,
            language: diagramKind,
            rawLanguage: rawLang || diagramKind,
            code: text,
          });
          const label =
            diagramKind === 'mermaid'
              ? 'Mermaid Diagram'
              : diagramKind === 'graphviz'
              ? 'Graphviz DOT'
              : 'PlantUML Diagram';
          return `<div class="ml-diagram-card" data-diagram-id="${escapeHtml(diagramId)}" data-diagram-lang="${escapeHtml(diagramKind)}">
  <div class="ml-diagram-bar">
    <span>${escapeHtml(label)}</span>
    <span class="font-mono text-[11px] opacity-75">${escapeHtml(rawLang)}</span>
  </div>
  <div class="ml-diagram-stage" data-diagram-stage="${escapeHtml(diagramId)}">
    <span class="text-xs opacity-65">Rendering ${escapeHtml(label)}...</span>
  </div>
</div>\n`;
        }

        const cleanLang = rawLang.split(/\s+/)[0].toLowerCase();
        let highlighted = '';
        let detectedLang = cleanLang || 'plaintext';
        try {
          if (cleanLang && hljs.getLanguage(cleanLang)) {
            highlighted = hljs.highlight(text, { language: cleanLang }).value;
          } else if (text.trim().length > 0) {
            const auto = hljs.highlightAuto(text);
            highlighted = auto.value;
            if (!cleanLang && auto.language) {
              detectedLang = auto.language;
            }
          } else {
            highlighted = escapeHtml(text);
          }
        } catch {
          highlighted = escapeHtml(text);
        }

        const encodedRaw = encodeURIComponent(text);
        return `<pre class="ml-code-block"><div class="ml-code-header"><span>${escapeHtml(
          detectedLang
        )}</span><button type="button" class="ml-code-copy-btn" data-copy-code="${escapeHtml(
          encodedRaw
        )}">Copy</button></div><code class="hljs language-${escapeHtml(
          detectedLang
        )}">${highlighted}</code></pre>\n`;
      },
      listitem(item) {
        const body = this.parser.parse(item.tokens);
        if (item.task) {
          const checkedAttr = item.checked ? ' checked' : '';
          const cleanedBody = body
            .replace(/^<p>/, '')
            .replace(/<\/p>\s*$/, '')
            .replace(/<input[^>]*type=["']checkbox["'][^>]*>\s*/gi, '');
          return `<li class="task-list-item"><input type="checkbox" disabled${checkedAttr} aria-label="Task item" /><span>${cleanedBody}</span></li>\n`;
        }
        return `<li>${body}</li>\n`;
      },
    },
  });

  const rawHtml = markedInstance.parse(markdown) as string;
  const html = sanitize ? sanitize(rawHtml) : rawHtml;
  const stats = computeDocumentStats(markdown);

  return {
    html,
    headings,
    diagrams,
    stats,
  };
}
