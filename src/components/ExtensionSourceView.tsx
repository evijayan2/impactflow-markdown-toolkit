import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { ExtensionBuildConfig, generateExtensionFiles } from '../utils/extensionGenerator';

interface ExtensionSourceViewProps {
  config: ExtensionBuildConfig;
  onDownloadVsix: () => void;
  isBuilding: boolean;
}

export const ExtensionSourceView: React.FC<ExtensionSourceViewProps> = ({
  config,
  onDownloadVsix,
  isBuilding,
}) => {
  const files = useMemo(() => generateExtensionFiles(config), [config]);
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path || 'extension.vsixmanifest');
  const [copied, setCopied] = useState(false);

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="VS Code Extension Source Inspector"
      className="flex h-full flex-col bg-slate-50 md:flex-row"
    >
      {/* Left file list */}
      <aside className="flex w-full flex-col border-b border-slate-200 bg-white md:w-72 md:border-b-0 md:border-r shrink-0">
        <div className="flex items-start gap-3 border-b border-slate-200 px-4 py-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
            <img
              src="/src/assets/images/marklens_extension_logo_1796048918999.jpg"
              alt="ImpactFlow Markdown Toolkit extension logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-slate-900">VS Code VSIX Package</h1>
            <p className="mt-0.5 text-xs text-slate-600">
              Includes PNG icon, .mmd support, and GitHub Actions Open VSX release workflow.
            </p>
          </div>
        </div>

        <nav aria-label="Generated extension files" className="flex-1 overflow-y-auto p-2">
          <ul className="space-y-0.5">
            {files.map((file) => {
              const isSelected = file.path === activeFile?.path;
              return (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => setSelectedPath(file.path)}
                    aria-current={isSelected ? 'page' : undefined}
                    className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                      isSelected
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <FileCode2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate font-mono">{file.path}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-3">
          <div className="text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-slate-800">Install .vsix in VS Code</p>
            <p>1. Download <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">.vsix</code> file below</p>
            <p>2. Run <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">Extensions: Install from VSIX...</code></p>
            <p>3. Or run <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">code --install-extension *.vsix</code></p>
          </div>
          <button
            type="button"
            onClick={onDownloadVsix}
            disabled={isBuilding}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isBuilding ? 'Building .vsix...' : 'Download .vsix Package'}</span>
          </button>
        </div>
      </aside>

      {/* Right source viewer */}
      <div className="flex min-w-0 flex-1 flex-col bg-slate-950 text-slate-100">
        {activeFile && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-5 py-3">
              <div className="min-w-0">
                <div className="font-mono text-xs font-semibold text-slate-100">
                  {activeFile.path}
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{activeFile.description}</p>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Copied' : 'Copy File'}</span>
              </button>
            </div>
            <pre className="flex-1 overflow-auto p-5 font-mono text-[12.5px] leading-relaxed text-slate-200">
              <code>{activeFile.content}</code>
            </pre>
          </>
        )}
      </div>
    </section>
  );
};
