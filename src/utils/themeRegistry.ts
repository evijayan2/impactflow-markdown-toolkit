export interface ReadingTheme {
  id: string;
  name: string;
  summary: string;
  isDark: boolean;
  swatchBg: string;
  swatchFg: string;
  swatchAccent: string;
  cssVariables: Record<string, string>;
  extraCss: string;
}

export const SYSTEM_THEME_ID = 'system';

export const READING_THEMES: ReadingTheme[] = [
  {
    id: 'github-clean',
    name: 'GitHub Clean',
    summary: 'Crisp high-contrast technical sans for specs and API docs',
    isDark: false,
    swatchBg: '#ffffff',
    swatchFg: '#0f172a',
    swatchAccent: '#2563eb',
    cssVariables: {
      '--ml-bg': '#ffffff',
      '--ml-fg': '#1e293b',
      '--ml-heading': '#0f172a',
      '--ml-muted': '#64748b',
      '--ml-accent': '#2563eb',
      '--ml-border': '#e2e8f0',
      '--ml-blockquote-bg': '#f8fafc',
      '--ml-table-header': '#f1f5f9',
      '--ml-inline-code-bg': '#f1f5f9',
      '--ml-inline-code-fg': '#0f172a',
      '--ml-code-bg': '#f8fafc',
      '--ml-code-fg': '#1e293b',
      '--ml-code-border': '#e2e8f0',
      '--ml-code-header-bg': '#f1f5f9',
      '--ml-diagram-bg': '#ffffff',
      '--ml-font-body': '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      '--ml-font-heading': '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
      '--ml-font-size': '15.5px',
      '--ml-line-height': '1.7',
      '--ml-max-width': '78ch',
      '--ml-tok-comment': '#64748b',
      '--ml-tok-keyword': '#7c3aed',
      '--ml-tok-string': '#047857',
      '--ml-tok-number': '#b45309',
      '--ml-tok-function': '#1d4ed8',
      '--ml-tok-type': '#0369a1',
      '--ml-tok-var': '#0f172a',
    },
    extraCss: '',
  },
  {
    id: 'editorial-serif',
    name: 'Editorial Serif',
    summary: 'Long-form Source Serif 4 typography for RFCs and design docs',
    isDark: false,
    swatchBg: '#fcfcfd',
    swatchFg: '#18181b',
    swatchAccent: '#1d4ed8',
    cssVariables: {
      '--ml-bg': '#fcfcfd',
      '--ml-fg': '#27272a',
      '--ml-heading': '#09090b',
      '--ml-muted': '#71717a',
      '--ml-accent': '#1d4ed8',
      '--ml-border': '#e4e4e7',
      '--ml-blockquote-bg': '#f4f4f5',
      '--ml-table-header': '#f4f4f5',
      '--ml-inline-code-bg': '#f4f4f5',
      '--ml-inline-code-fg': '#18181b',
      '--ml-code-bg': '#f8fafc',
      '--ml-code-fg': '#1e293b',
      '--ml-code-border': '#e4e4e7',
      '--ml-code-header-bg': '#f4f4f5',
      '--ml-diagram-bg': '#ffffff',
      '--ml-font-body': '"Source Serif 4", Georgia, serif',
      '--ml-font-heading': '"Plus Jakarta Sans", sans-serif',
      '--ml-font-size': '16.5px',
      '--ml-line-height': '1.78',
      '--ml-max-width': '68ch',
      '--ml-tok-comment': '#71717a',
      '--ml-tok-keyword': '#6d28d9',
      '--ml-tok-string': '#0f766e',
      '--ml-tok-number': '#c2410c',
      '--ml-tok-function': '#1d4ed8',
      '--ml-tok-type': '#0369a1',
      '--ml-tok-var': '#18181b',
    },
    extraCss: '.marklens-preview h1, .marklens-preview h2 { letter-spacing: -0.02em; }',
  },
  {
    id: 'technical-dark',
    name: 'Technical Dark',
    summary: 'Low-glare slate surface tuned for IDE split-pane workflows',
    isDark: true,
    swatchBg: '#0f172a',
    swatchFg: '#e2e8f0',
    swatchAccent: '#60a5fa',
    cssVariables: {
      '--ml-bg': '#0f172a',
      '--ml-fg': '#cbd5e1',
      '--ml-heading': '#f8fafc',
      '--ml-muted': '#94a3b8',
      '--ml-accent': '#60a5fa',
      '--ml-border': '#1e293b',
      '--ml-blockquote-bg': '#1e293b',
      '--ml-table-header': '#1e293b',
      '--ml-inline-code-bg': '#1e293b',
      '--ml-inline-code-fg': '#f1f5f9',
      '--ml-code-bg': '#090e1a',
      '--ml-code-fg': '#e2e8f0',
      '--ml-code-border': '#1e293b',
      '--ml-code-header-bg': '#131c31',
      '--ml-diagram-bg': '#ffffff',
      '--ml-font-body': '"Plus Jakarta Sans", -apple-system, sans-serif',
      '--ml-font-heading': '"Plus Jakarta Sans", -apple-system, sans-serif',
      '--ml-font-size': '15.5px',
      '--ml-line-height': '1.7',
      '--ml-max-width': '78ch',
      '--ml-tok-comment': '#64748b',
      '--ml-tok-keyword': '#c084fc',
      '--ml-tok-string': '#34d399',
      '--ml-tok-number': '#fbbf24',
      '--ml-tok-function': '#60a5fa',
      '--ml-tok-type': '#38bdf8',
      '--ml-tok-var': '#e2e8f0',
    },
    extraCss: '.marklens-preview th { color: #f1f5f9; } .marklens-preview .ml-diagram-bar { background: #131c31; color: #cbd5e1; border-bottom-color: #1e293b; }',
  },
  {
    id: 'solarized-paper',
    name: 'Solarized Paper',
    summary: 'Warm archival paper contrast that reduces eye fatigue',
    isDark: false,
    swatchBg: '#fdf6e3',
    swatchFg: '#3b4a52',
    swatchAccent: '#268bd2',
    cssVariables: {
      '--ml-bg': '#fdf6e3',
      '--ml-fg': '#3b4a52',
      '--ml-heading': '#073642',
      '--ml-muted': '#657b83',
      '--ml-accent': '#268bd2',
      '--ml-border': '#eee8d5',
      '--ml-blockquote-bg': '#f5efdc',
      '--ml-table-header': '#eee8d5',
      '--ml-inline-code-bg': '#eee8d5',
      '--ml-inline-code-fg': '#073642',
      '--ml-code-bg': '#f6efd9',
      '--ml-code-fg': '#073642',
      '--ml-code-border': '#e5dec6',
      '--ml-code-header-bg': '#eee8d5',
      '--ml-diagram-bg': '#ffffff',
      '--ml-font-body': '"Plus Jakarta Sans", sans-serif',
      '--ml-font-heading': '"Plus Jakarta Sans", sans-serif',
      '--ml-font-size': '15.5px',
      '--ml-line-height': '1.72',
      '--ml-max-width': '76ch',
      '--ml-tok-comment': '#93a1a1',
      '--ml-tok-keyword': '#859900',
      '--ml-tok-string': '#2aa198',
      '--ml-tok-number': '#d33682',
      '--ml-tok-function': '#268bd2',
      '--ml-tok-type': '#b58900',
      '--ml-tok-var': '#073642',
    },
    extraCss: '',
  },
  {
    id: 'nordic-slate',
    name: 'Nordic Slate',
    summary: 'Cool Arctic dark palette with calm, muted syntax highlights',
    isDark: true,
    swatchBg: '#1c212b',
    swatchFg: '#d8dee9',
    swatchAccent: '#88c0d0',
    cssVariables: {
      '--ml-bg': '#1c212b',
      '--ml-fg': '#d8dee9',
      '--ml-heading': '#eceff4',
      '--ml-muted': '#9aa5b5',
      '--ml-accent': '#88c0d0',
      '--ml-border': '#2e3440',
      '--ml-blockquote-bg': '#242936',
      '--ml-table-header': '#2e3440',
      '--ml-inline-code-bg': '#2e3440',
      '--ml-inline-code-fg': '#eceff4',
      '--ml-code-bg': '#171b24',
      '--ml-code-fg': '#e5e9f0',
      '--ml-code-border': '#2e3440',
      '--ml-code-header-bg': '#232934',
      '--ml-diagram-bg': '#ffffff',
      '--ml-font-body': '"Plus Jakarta Sans", sans-serif',
      '--ml-font-heading': '"Plus Jakarta Sans", sans-serif',
      '--ml-font-size': '15.5px',
      '--ml-line-height': '1.7',
      '--ml-max-width': '76ch',
      '--ml-tok-comment': '#616e88',
      '--ml-tok-keyword': '#81a1c1',
      '--ml-tok-string': '#a3be8c',
      '--ml-tok-number': '#b48ead',
      '--ml-tok-function': '#88c0d0',
      '--ml-tok-type': '#ebcb8b',
      '--ml-tok-var': '#d8dee9',
    },
    extraCss: '.marklens-preview .ml-diagram-bar { background: #232934; color: #d8dee9; border-bottom-color: #2e3440; }',
  },
];

export const THEME_OPTIONS = [
  {
    id: SYSTEM_THEME_ID,
    name: 'System (Auto)',
    summary: 'Follows your OS or VS Code light/dark appearance automatically',
  },
  ...READING_THEMES.map((t) => ({ id: t.id, name: t.name, summary: t.summary })),
];

export const DEFAULT_CUSTOM_CSS = `/* Custom CSS overrides applied directly to the Markdown preview pane */
.marklens-preview {
  /* Example: refine reading measure or paragraph rhythm */
  --ml-max-width: 76ch;
}

.marklens-preview h1 {
  letter-spacing: -0.025em;
}
`;

export function getThemeById(themeId: string, systemPrefersDark = false): ReadingTheme {
  if (themeId === SYSTEM_THEME_ID) {
    return (
      READING_THEMES.find((t) => t.id === (systemPrefersDark ? 'technical-dark' : 'github-clean')) ??
      READING_THEMES[0]
    );
  }
  return READING_THEMES.find((t) => t.id === themeId) ?? READING_THEMES[0];
}

export function buildThemeCss(theme: ReadingTheme, customCss: string): string {
  const vars = Object.entries(theme.cssVariables)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
  const sanitizedCustom = customCss
    .replace(/<\/style/gi, '/* blocked */')
    .replace(/@import\b[^;]*;?/gi, '/* @import blocked for offline safety */');

  return `.marklens-preview {\n${vars}\n}\n${theme.extraCss}\n${sanitizedCustom}`;
}
