import React from 'react';

interface KeybindingsViewProps {
  onRunCommand: (action: 'preview' | 'split' | 'source' | 'pdf' | 'themes') => void;
}

const COMMANDS = [
  {
    command: 'marklens.markdownEditor',
    title: 'Open Rendered Preview on File Click',
    shortcutWin: 'Click *.md',
    shortcutMac: 'Click *.md',
    when: 'Explorer file click (priority: default)',
    action: 'preview' as const,
    buttonLabel: 'Test Preview',
  },
  {
    command: 'marklens.toggleSplitEditor',
    title: 'Toggle Preview Alongside Source Editor',
    shortcutWin: 'Ctrl+K V',
    shortcutMac: 'Cmd+K V',
    when: 'Markdown Editor or ImpactFlow Markdown Toolkit Preview',
    action: 'split' as const,
    buttonLabel: 'Open Split',
  },
  {
    command: 'marklens.openSourceEditor',
    title: 'Switch to Raw Markdown Source',
    shortcutWin: 'Ctrl+Shift+M',
    shortcutMac: 'Cmd+Shift+M',
    when: 'Active ImpactFlow Markdown Toolkit Preview',
    action: 'source' as const,
    buttonLabel: 'Open Source',
  },
  {
    command: 'marklens.exportPdf',
    title: 'Export Rendered Document as PDF',
    shortcutWin: 'Ctrl+Shift+E',
    shortcutMac: 'Cmd+Shift+E',
    when: 'Active ImpactFlow Markdown Toolkit Preview',
    action: 'pdf' as const,
    buttonLabel: 'Export PDF',
  },
  {
    command: 'marklens.selectTheme',
    title: 'Switch Reading CSS Theme',
    shortcutWin: 'Ctrl+K T',
    shortcutMac: 'Cmd+K T',
    when: 'Active ImpactFlow Markdown Toolkit Preview',
    action: 'themes' as const,
    buttonLabel: 'Open Themes',
  },
];

export const KeybindingsView: React.FC<KeybindingsViewProps> = ({ onRunCommand }) => {
  return (
    <section
      aria-label="Extension Commands and Keybindings"
      className="h-full overflow-y-auto bg-slate-50 px-6 py-8 md:px-10"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="border-b border-slate-200 pb-5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Commands &amp; Keybindings
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Registered in <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs">package.json</code> under <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs">contributes.commands</code> and <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-xs">editor/title</code>.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Command ID</th>
                <th className="px-4 py-3">Windows / Linux</th>
                <th className="px-4 py-3">macOS</th>
                <th className="px-4 py-3 text-right">Try in Workbench</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {COMMANDS.map((row) => (
                <tr key={row.command} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-slate-900">{row.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{row.when}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{row.command}</td>
                  <td className="px-4 py-3.5">
                    <kbd className="rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-800">
                      {row.shortcutWin}
                    </kbd>
                  </td>
                  <td className="px-4 py-3.5">
                    <kbd className="rounded border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs text-slate-800">
                      {row.shortcutMac}
                    </kbd>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onRunCommand(row.action)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                    >
                      {row.buttonLabel}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
