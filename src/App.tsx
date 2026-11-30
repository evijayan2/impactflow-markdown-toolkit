import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Code2,
  Columns2,
  Download,
  Eye,
  FileDown,
  FileOutput,
  PanelLeft,
  SlidersHorizontal,
} from 'lucide-react';
import { INITIAL_WORKSPACE_FILES, WorkspaceDocFile } from './data/sampleWorkspace';
import { ExplorerSidebar } from './components/ExplorerSidebar';
import { MarkdownPreviewPane } from './components/MarkdownPreviewPane';
import { ThemeStudioPanel } from './components/ThemeStudioPanel';
import { ExtensionSourceView } from './components/ExtensionSourceView';
import { KeybindingsView } from './components/KeybindingsView';
import { computeDocumentStats, HeadingItem } from './utils/markdownEngine';
import { DEFAULT_CUSTOM_CSS, getThemeById, READING_THEMES } from './utils/themeRegistry';
import { buildVsixBlob, ExtensionBuildConfig } from './utils/extensionGenerator';

type TopSection = 'workbench' | 'themes' | 'extension' | 'keybindings';
type EditorViewMode = 'preview' | 'split' | 'source';
type ClickBehavior = 'preview' | 'split' | 'source';

const STORAGE_KEYS = {
  files: 'marklens.workspace.files.v1',
  activeId: 'marklens.workspace.activeId.v1',
  themeId: 'marklens.themeId.v1',
  customCss: 'marklens.customCss.v1',
  clickBehavior: 'marklens.clickBehavior.v1',
};

function loadInitialFiles(): WorkspaceDocFile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.files);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to initial workspace
  }
  return INITIAL_WORKSPACE_FILES;
}

export default function App() {
  const [section, setSection] = useState<TopSection>('workbench');
  const [files, setFiles] = useState<WorkspaceDocFile[]>(loadInitialFiles);
  const [activeFileId, setActiveFileId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.activeId) || INITIAL_WORKSPACE_FILES[0].id;
    } catch {
      return INITIAL_WORKSPACE_FILES[0].id;
    }
  });
  const [clickBehavior, setClickBehavior] = useState<ClickBehavior>(() => {
    try {
      const val = localStorage.getItem(STORAGE_KEYS.clickBehavior);
      if (val === 'preview' || val === 'split' || val === 'source') return val;
    } catch {
      // ignore
    }
    return 'preview';
  });
  const [viewMode, setViewMode] = useState<EditorViewMode>('preview');
  const [themeId, setThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.themeId) || READING_THEMES[0].id;
    } catch {
      return READING_THEMES[0].id;
    }
  });
  const [customCss, setCustomCss] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.customCss) ?? DEFAULT_CUSTOM_CSS;
    } catch {
      return DEFAULT_CUSTOM_CSS;
    }
  });

  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const editorScrollRef = useRef<HTMLTextAreaElement | null>(null);
  const exportHtmlGetterRef = useRef<(() => string) | null>(null);

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeFileId) ?? files[0],
    [files, activeFileId]
  );

  const activeTheme = useMemo(() => getThemeById(themeId), [themeId]);
  const docStats = useMemo(
    () => computeDocumentStats(activeFile?.content ?? ''),
    [activeFile?.content]
  );

  const extensionConfig: ExtensionBuildConfig = useMemo(
    () => ({
      publisher: 'marklens',
      extensionName: 'marklens-markdown-preview',
      displayName: 'MarkLens',
      defaultTheme: themeId,
      customCss,
      defaultOpenBehavior: clickBehavior,
    }),
    [themeId, customCss, clickBehavior]
  );

  // Persist workspace changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.files, JSON.stringify(files));
    } catch {
      // ignore quota errors
    }
  }, [files]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.activeId, activeFileId);
    } catch {
      // ignore
    }
  }, [activeFileId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.themeId, themeId);
    } catch {
      // ignore
    }
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customCss, customCss);
    } catch {
      // ignore
    }
  }, [customCss]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.clickBehavior, clickBehavior);
    } catch {
      // ignore
    }
  }, [clickBehavior]);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleSelectFile = useCallback(
    (fileId: string) => {
      setActiveFileId(fileId);
      setViewMode(clickBehavior);
      setSection('workbench');
    },
    [clickBehavior]
  );

  const handleUpdateContent = useCallback(
    (nextContent: string) => {
      if (!activeFile) return;
      setFiles((prev) =>
        prev.map((f) =>
          f.id === activeFile.id ? { ...f, content: nextContent, updatedAt: 'Just now' } : f
        )
      );
    },
    [activeFile]
  );

  const handleCreateFile = useCallback((name: string) => {
    const id = `file-${Date.now()}`;
    const stem = name.replace(/\.(md|markdown)$/i, '');
    const created: WorkspaceDocFile = {
      id,
      name,
      folder: 'docs',
      updatedAt: 'Just now',
      content: `# ${stem}\n\nStart writing Markdown, GFM tables, code blocks, or Mermaid / Graphviz / PlantUML diagrams.\n\n\`\`\`mermaid\nflowchart LR\n  Draft --> Review --> Publish\n\`\`\`\n`,
    };
    setFiles((prev) => [created, ...prev]);
    setActiveFileId(id);
    setViewMode('split');
  }, []);

  const handleUploadFile = useCallback((name: string, content: string) => {
    const id = `local-${Date.now()}`;
    const uploaded: WorkspaceDocFile = {
      id,
      name,
      folder: 'local',
      updatedAt: 'Imported',
      content,
    };
    setFiles((prev) => [uploaded, ...prev]);
    setActiveFileId(id);
    setViewMode('preview');
  }, []);

  const handleToggleSplitBeside = useCallback(() => {
    setViewMode((prev) => (prev === 'split' ? 'preview' : 'split'));
  }, []);

  const handleJumpToHeading = useCallback(
    (headingId: string) => {
      if (viewMode === 'source') {
        setViewMode('split');
      }
      requestAnimationFrame(() => {
        const container = previewScrollRef.current;
        if (!container) return;
        const target = container.querySelector<HTMLElement>(`#${CSS.escape(headingId)}`);
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    },
    [viewMode]
  );

  const handleExportPdf = useCallback(() => {
    if (viewMode === 'source') {
      setViewMode('preview');
      setTimeout(() => window.print(), 180);
    } else {
      window.print();
    }
  }, [viewMode]);

  const handleExportHtml = useCallback(() => {
    const getter = exportHtmlGetterRef.current;
    if (!getter || !activeFile) return;
    const htmlContent = getter();
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeFile.name.replace(/\.(md|markdown)$/i, '.html');
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${a.download}`);
  }, [activeFile, showNotice]);

  const webviewBundleCacheRef = useRef<string | null>(null);

  const handleDownloadVsix = useCallback(async () => {
    setIsZipping(true);
    try {
      let webviewBundle = webviewBundleCacheRef.current;
      if (!webviewBundle) {
        const res = await fetch('/vsix/webview.bundle.js');
        if (!res.ok) {
          throw new Error(`Failed to load VSIX webview runtime (${res.status})`);
        }
        webviewBundle = await res.text();
        webviewBundleCacheRef.current = webviewBundle;
      }
      const blob = await buildVsixBlob(extensionConfig, webviewBundle);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'marklens-markdown-preview-1.0.0.vsix';
      a.click();
      URL.revokeObjectURL(url);
      showNotice('Downloaded marklens-markdown-preview-1.0.0.vsix');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to build .vsix package';
      showNotice(msg);
    } finally {
      setIsZipping(false);
    }
  }, [extensionConfig, showNotice]);

  // Keyboard shortcut: Ctrl+Shift+P / Cmd+K V simulation (Alt+V or Ctrl+Shift+V for safe browser chord)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        handleExportPdf();
      } else if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        handleToggleSplitBeside();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleExportPdf, handleToggleSplitBeside]);

  // Sync scroll percentage in split mode
  const handleEditorScroll = () => {
    if (viewMode !== 'split') return;
    const ed = editorScrollRef.current;
    const pv = previewScrollRef.current;
    if (!ed || !pv) return;
    const ratio = ed.scrollTop / Math.max(1, ed.scrollHeight - ed.clientHeight);
    pv.scrollTop = ratio * (pv.scrollHeight - pv.clientHeight);
  };

  const insertQuickBlock = (snippet: string) => {
    if (!activeFile) return;
    const next = `${activeFile.content.trimEnd()}\n\n${snippet}\n`;
    handleUpdateContent(next);
  };

  const navItems: { id: TopSection; label: string }[] = [
    { id: 'workbench', label: 'Workbench' },
    { id: 'themes', label: 'Theme Studio' },
    { id: 'extension', label: 'Extension Source' },
    { id: 'keybindings', label: 'Keybindings' },
  ];

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-slate-50 text-slate-900">
      {/* Top Bar Contract: Zone 1 (Wordmark) — Zone 2 (4 single-line links) — Zone 3 (1 Primary CTA) */}
      <header className="no-print flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-5 md:px-6">
        <a
          href="#workbench"
          onClick={(e) => {
            e.preventDefault();
            setSection('workbench');
          }}
          className="text-base font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
        >
          MarkLens
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-5 md:gap-7 overflow-x-auto">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  active ? 'text-slate-950' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleDownloadVsix}
            disabled={isZipping}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isZipping ? 'Building .vsix...' : 'Download .vsix'}</span>
            <span className="sm:hidden">.vsix</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="min-h-0 flex-1 overflow-hidden">
        {section === 'workbench' && activeFile && (
          <div className="flex h-full w-full overflow-hidden">
            {/* Sidebar */}
            {sidebarOpen && (
              <div className="no-print h-full shrink-0 w-64 md:w-68">
                <ExplorerSidebar
                  files={files}
                  activeFileId={activeFile.id}
                  headings={headings}
                  onSelectFile={handleSelectFile}
                  onCreateFile={handleCreateFile}
                  onUploadFile={handleUploadFile}
                  onJumpToHeading={handleJumpToHeading}
                />
              </div>
            )}

            {/* Editor / Preview Area */}
            <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-white">
              {/* Editor Title Bar */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSidebarOpen((s) => !s)}
                    aria-label={sidebarOpen ? 'Hide Explorer sidebar' : 'Show Explorer sidebar'}
                    aria-expanded={sidebarOpen}
                    className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                  >
                    <PanelLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 truncate">
                      <span className="text-slate-400 font-normal">{activeFile.folder}</span>
                      <span className="text-slate-300" aria-hidden="true">/</span>
                      <span className="truncate">{activeFile.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] text-slate-500 tabular-nums">
                      <span>{docStats.words} {docStats.words === 1 ? 'word' : 'words'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{docStats.readingMinutes} min read</span>
                      <span aria-hidden="true">·</span>
                      <span>{docStats.diagrams} {docStats.diagrams === 1 ? 'diagram' : 'diagrams'}</span>
                    </div>
                  </div>
                </div>

                {/* Title Bar Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Segmented View Mode */}
                  <div
                    role="group"
                    aria-label="Document view mode"
                    className="flex items-center gap-0.5 rounded-lg bg-slate-100 p-1"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode('preview')}
                      aria-pressed={viewMode === 'preview'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        viewMode === 'preview'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('split')}
                      aria-pressed={viewMode === 'split'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        viewMode === 'split'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Columns2 className="h-3.5 w-3.5" />
                      <span>Split</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('source')}
                      aria-pressed={viewMode === 'source'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        viewMode === 'source'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      <span>Source</span>
                    </button>
                  </div>

                  {/* Quick Toggle Button for previewing alongside editor */}
                  <button
                    type="button"
                    onClick={handleToggleSplitBeside}
                    aria-label="Toggle Preview Alongside Editor"
                    title="Toggle preview alongside editor (Ctrl+\\)"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      viewMode === 'split'
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span className="hidden lg:inline">
                      {viewMode === 'split' ? 'Close Split' : 'Split Preview'}
                    </span>
                  </button>

                  {/* Theme selector */}
                  <div className="flex items-center gap-1">
                    <label htmlFor="workbench-theme-select" className="sr-only">
                      Reading theme
                    </label>
                    <select
                      id="workbench-theme-select"
                      value={themeId}
                      onChange={(e) => setThemeId(e.target.value)}
                      aria-label="Reading theme"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:border-blue-500 focus:outline-none"
                    >
                      {READING_THEMES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setSection('themes')}
                      aria-label="Customize CSS theme"
                      title="Customize CSS theme"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Export HTML / PDF */}
                  <button
                    type="button"
                    onClick={handleExportHtml}
                    aria-label="Export HTML"
                    title="Download standalone HTML with diagrams"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <FileOutput className="h-3.5 w-3.5" />
                    <span className="hidden xl:inline">HTML</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    aria-label="Export as PDF"
                    title="Export rendered document as PDF"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>Export PDF</span>
                  </button>
                </div>
              </div>

              {notice && (
                <div
                  role="status"
                  className="no-print border-b border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-medium text-blue-800"
                >
                  {notice}
                </div>
              )}

              {/* Document Panes */}
              <div className="flex min-h-0 flex-1 overflow-hidden">
                {(viewMode === 'source' || viewMode === 'split') && (
                  <div
                    className={`no-print flex min-w-0 flex-col bg-slate-950 text-slate-100 ${
                      viewMode === 'split' ? 'w-1/2 border-r border-slate-200' : 'w-full'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3.5 py-1.5 text-[11.5px] text-slate-400">
                      <span className="font-mono">Markdown Source</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            insertQuickBlock(
                              '```mermaid\nflowchart LR\n  Input --> Transform --> Output\n```'
                            )
                          }
                          className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
                        >
                          + Mermaid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertQuickBlock(
                              '```dot\ndigraph G {\n  rankdir=LR;\n  API -> Cache -> DB;\n}\n```'
                            )
                          }
                          className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
                        >
                          + Graphviz
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            insertQuickBlock(
                              '```plantuml\n@startuml\nClient -> Server : Request\nServer --> Client : Response\n@enduml\n```'
                            )
                          }
                          className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800"
                        >
                          + PlantUML
                        </button>
                      </div>
                    </div>
                    <label htmlFor="markdown-source-editor" className="sr-only">
                      Markdown source editor for {activeFile.name}
                    </label>
                    <textarea
                      id="markdown-source-editor"
                      ref={editorScrollRef}
                      value={activeFile.content}
                      onChange={(e) => handleUpdateContent(e.target.value)}
                      onScroll={handleEditorScroll}
                      spellCheck={false}
                      data-testid="markdown-source-editor"
                      className="min-h-0 flex-1 resize-none bg-slate-950 p-5 font-mono text-[13.5px] leading-relaxed text-slate-100 focus:outline-none"
                    />
                  </div>
                )}

                {(viewMode === 'preview' || viewMode === 'split') && (
                  <div
                    className={`min-w-0 flex-1 overflow-hidden ${
                      viewMode === 'split' ? 'w-1/2' : 'w-full'
                    }`}
                  >
                    <MarkdownPreviewPane
                      markdown={activeFile.content}
                      fileName={activeFile.name}
                      theme={activeTheme}
                      customCss={customCss}
                      scrollContainerRef={previewScrollRef}
                      onHeadingsParsed={setHeadings}
                      onExportHtmlReady={(getter) => {
                        exportHtmlGetterRef.current = getter;
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'themes' && (
          <ThemeStudioPanel
            activeThemeId={themeId}
            customCss={customCss}
            defaultClickBehavior={clickBehavior}
            onSelectTheme={setThemeId}
            onChangeCustomCss={setCustomCss}
            onChangeClickBehavior={setClickBehavior}
            onOpenWorkbenchPreview={() => {
              setViewMode('preview');
              setSection('workbench');
            }}
          />
        )}

        {section === 'extension' && (
          <ExtensionSourceView
            config={extensionConfig}
            onDownloadVsix={handleDownloadVsix}
            isBuilding={isZipping}
          />
        )}

        {section === 'keybindings' && (
          <KeybindingsView
            onRunCommand={(action) => {
              if (action === 'themes') {
                setSection('themes');
                return;
              }
              setSection('workbench');
              if (action === 'preview') setViewMode('preview');
              if (action === 'split') setViewMode('split');
              if (action === 'source') setViewMode('source');
              if (action === 'pdf') {
                setTimeout(() => handleExportPdf(), 120);
              }
            }}
          />
        )}
      </main>
    </div>
  );
}
