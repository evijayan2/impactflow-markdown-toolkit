import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FilePlus2,
  FileText,
  FolderOpen,
  ListTree,
  Search,
  Upload,
} from 'lucide-react';
import { WorkspaceDocFile } from '../data/sampleWorkspace';
import { HeadingItem } from '../utils/markdownEngine';

interface ExplorerSidebarProps {
  files: WorkspaceDocFile[];
  activeFileId: string;
  headings: HeadingItem[];
  onSelectFile: (fileId: string) => void;
  onCreateFile: (name: string) => void;
  onUploadFile: (name: string, content: string) => void;
  onJumpToHeading: (headingId: string) => void;
}

export const ExplorerSidebar: React.FC<ExplorerSidebarProps> = ({
  files,
  activeFileId,
  headings,
  onSelectFile,
  onCreateFile,
  onUploadFile,
  onJumpToHeading,
}) => {
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState('');
  const [outlineOpen, setOutlineOpen] = useState(true);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = files.filter((f) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return f.name.toLowerCase().includes(q) || f.folder.toLowerCase().includes(q);
  });

  const folders = Array.from(new Set(filteredFiles.map((f) => f.folder)));

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) {
      setCreateError('Enter a filename such as DESIGN.md or FLOW.mmd');
      return;
    }
    const hasKnownExt = /\.(md|markdown|mmd|mermaid)$/i.test(cleaned);
    const finalName = hasKnownExt ? cleaned : `${cleaned}.md`;
    onCreateFile(finalName);
    setNewName('');
    setCreateError('');
    setCreating(false);
  };

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    onUploadFile(file.name, text);
    e.target.value = '';
  };

  return (
    <aside
      aria-label="Workspace Explorer and Outline"
      className="no-print flex h-full w-full flex-col border-r border-slate-200 bg-slate-50/80 text-slate-800 md:w-64 lg:w-68 shrink-0"
    >
      {/* Explorer Header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-2.5">
        <span className="text-xs font-semibold tracking-wide text-slate-700">Explorer</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setCreating((prev) => !prev);
              setCreateError('');
            }}
            aria-label="New Markdown file"
            title="New Markdown file"
            className="rounded p-1.5 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <FilePlus2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            aria-label="Open local Markdown file"
            title="Open local .md file"
            className="rounded p-1.5 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <Upload className="h-4 w-4" />
          </button>
          <input
            ref={uploadInputRef}
            type="file"
            accept=".md,.markdown,.mmd,.mermaid,.txt"
            className="hidden"
            onChange={handleFileInput}
          />
        </div>
      </div>

      {/* Filter input */}
      <div className="border-b border-slate-200 px-3 py-2">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter .md / .mmd files..."
            aria-label="Filter Markdown and Mermaid files"
            className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {creating && (
          <form onSubmit={handleCreateSubmit} className="mt-2 space-y-1.5">
            <label htmlFor="new-md-filename" className="sr-only">
              New file name
            </label>
            <div className="flex gap-1.5">
              <input
                id="new-md-filename"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError('');
                }}
                placeholder="NOTES.md"
                autoFocus
                className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                Add
              </button>
            </div>
            {createError && <p className="text-[11px] text-red-600">{createError}</p>}
          </form>
        )}
      </div>

      {/* File Tree */}
      <nav aria-label="Markdown files" className="flex-1 overflow-y-auto px-2 py-2">
        {filteredFiles.length === 0 ? (
          <div className="px-2.5 py-6 text-center">
            <p className="text-xs text-slate-500">No Markdown files match "{query}".</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-2 text-xs font-medium text-blue-600 hover:underline"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {folders.map((folder) => {
              const folderFiles = filteredFiles.filter((f) => f.folder === folder);
              return (
                <div key={folder}>
                  <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-slate-500">
                    <FolderOpen className="h-3.5 w-3.5 text-slate-400" />
                    <span>{folder}</span>
                  </div>
                  <ul className="mt-0.5 space-y-0.5">
                    {folderFiles.map((file) => {
                      const active = file.id === activeFileId;
                      return (
                        <li key={file.id}>
                          <button
                            type="button"
                            onClick={() => onSelectFile(file.id)}
                            aria-current={active ? 'page' : undefined}
                            className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                              active
                                ? 'bg-blue-50 font-semibold text-blue-700'
                                : 'text-slate-700 hover:bg-slate-200/60 hover:text-slate-950'
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <FileText
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  active ? 'text-blue-600' : 'text-slate-400'
                                }`}
                              />
                              <span className="truncate">{file.name}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </nav>

      {/* Document Outline */}
      <div className="border-t border-slate-200 bg-white/70">
        <button
          type="button"
          onClick={() => setOutlineOpen((o) => !o)}
          aria-expanded={outlineOpen}
          className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <span className="flex items-center gap-1.5">
            <ListTree className="h-3.5 w-3.5 text-slate-500" />
            <span>Outline</span>
          </span>
          <span className="flex items-center gap-1.5 text-[11px] font-normal text-slate-500 tabular-nums">
            <span>{headings.length}</span>
            {outlineOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </span>
        </button>

        {outlineOpen && (
          <div className="max-h-48 overflow-y-auto px-2 pb-2.5">
            {headings.length === 0 ? (
              <p className="px-2 py-2 text-[11.5px] text-slate-500">
                Add Markdown headings (# Title) to build navigation.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {headings.map((h) => (
                  <li key={h.id}>
                    <button
                      type="button"
                      onClick={() => onJumpToHeading(h.id)}
                      style={{ paddingLeft: `${8 + Math.max(0, h.level - 1) * 10}px` }}
                      className="block w-full truncate rounded py-1 pr-2 text-left text-[12px] text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
                      title={h.text}
                    >
                      {h.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
