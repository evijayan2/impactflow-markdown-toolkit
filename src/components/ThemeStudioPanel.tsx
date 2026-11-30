import React from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_CUSTOM_CSS, READING_THEMES } from '../utils/themeRegistry';

interface ThemeStudioPanelProps {
  activeThemeId: string;
  customCss: string;
  defaultClickBehavior: 'preview' | 'split' | 'source';
  onSelectTheme: (themeId: string) => void;
  onChangeCustomCss: (css: string) => void;
  onChangeClickBehavior: (behavior: 'preview' | 'split' | 'source') => void;
  onOpenWorkbenchPreview: () => void;
}

const CSS_SNIPPETS: { label: string; snippet: string }[] = [
  {
    label: 'Wider 88ch Measure',
    snippet: `.marklens-preview {\n  --ml-max-width: 88ch;\n  --ml-font-size: 16px;\n}`,
  },
  {
    label: 'Editorial Reading Rhythm',
    snippet: `.marklens-preview {\n  --ml-max-width: 66ch;\n  --ml-line-height: 1.82;\n  --ml-font-size: 17px;\n}`,
  },
  {
    label: 'Compact Print Density',
    snippet: `.marklens-preview {\n  --ml-max-width: 92ch;\n  --ml-font-size: 14px;\n  --ml-line-height: 1.55;\n}`,
  },
];

export const ThemeStudioPanel: React.FC<ThemeStudioPanelProps> = ({
  activeThemeId,
  customCss,
  defaultClickBehavior,
  onSelectTheme,
  onChangeCustomCss,
  onChangeClickBehavior,
  onOpenWorkbenchPreview,
}) => {
  return (
    <section
      aria-label="Reading Theme and Extension Behavior Studio"
      className="h-full overflow-y-auto bg-slate-50 px-6 py-8 md:px-10"
    >
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              Reading Themes &amp; Custom CSS
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Changes apply live to the Workbench preview and compile directly into the exported VS Code extension.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenWorkbenchPreview}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            View Live Preview
          </button>
        </div>

        {/* Click Behavior Setting */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                VS Code File Click Behavior
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Controls <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">customEditors.priority</code> when clicking any <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.md</code> file in Explorer.
              </p>
            </div>
            <div
              role="group"
              aria-label="Default click behavior for Markdown files"
              className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              {(
                [
                  { id: 'preview', label: 'Rendered Preview' },
                  { id: 'split', label: 'Split View' },
                  { id: 'source', label: 'Raw Source' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeClickBehavior(opt.id)}
                  aria-pressed={defaultClickBehavior === opt.id}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    defaultClickBehavior === opt.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Built-in CSS Themes */}
        <div>
          <h2 className="text-base font-semibold text-slate-900">Built-in CSS Themes</h2>
          <p className="mt-1 text-sm text-slate-600">
            Select a curated stylesheet calibrated for technical documentation and diagram contrast.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {READING_THEMES.map((theme) => {
              const selected = theme.id === activeThemeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onSelectTheme(theme.id)}
                  aria-pressed={selected}
                  className={`flex flex-col rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                    selected
                      ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div
                    className="mb-3 flex h-20 w-full flex-col justify-between rounded-lg border border-slate-200/80 p-3"
                    style={{ backgroundColor: theme.swatchBg, color: theme.swatchFg }}
                  >
                    <span className="text-xs font-bold tracking-tight">Heading Specimen</span>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="opacity-80">Body prose &amp; code</span>
                      <span
                        className="font-semibold"
                        style={{ color: theme.swatchAccent }}
                      >
                        Link
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">{theme.name}</span>
                    <span className="text-xs text-slate-500">
                      {selected ? 'Active' : theme.isDark ? 'Dark' : 'Light'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{theme.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom CSS Override Editor */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Custom CSS Stylesheet</h2>
              <p className="mt-0.5 text-sm text-slate-600">
                Override <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">--ml-*</code> variables or target <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">.marklens-preview</code> selectors directly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {CSS_SNIPPETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeCustomCss(preset.snippet)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChangeCustomCss(DEFAULT_CUSTOM_CSS)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <label htmlFor="custom-css-editor" className="sr-only">
            Custom CSS editor
          </label>
          <textarea
            id="custom-css-editor"
            value={customCss}
            onChange={(e) => onChangeCustomCss(e.target.value)}
            rows={10}
            spellCheck={false}
            className="mt-4 w-full rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-[13px] leading-relaxed text-slate-100 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>
    </section>
  );
};
