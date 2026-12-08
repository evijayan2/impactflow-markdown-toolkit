import JSZip from 'jszip';
import { PRINT_LIGHT_THEME_CSS } from './pdfExport';

export interface ExtensionFile {
  path: string;
  language: string;
  description: string;
  content: string;
}

export interface ExtensionBuildConfig {
  publisher: string;
  extensionName: string;
  displayName: string;
  defaultTheme: string;
  customCss: string;
  defaultOpenBehavior: 'preview' | 'split' | 'source';
}

export const EXTENSION_VERSION = '1.0.5';

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generateContentTypesXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension=".json" ContentType="application/json" />
  <Default Extension=".js" ContentType="application/javascript" />
  <Default Extension=".css" ContentType="text/css" />
  <Default Extension=".md" ContentType="text/markdown" />
  <Default Extension=".txt" ContentType="text/plain" />
  <Default Extension=".svg" ContentType="image/svg+xml" />
  <Default Extension=".png" ContentType="image/png" />
  <Default Extension=".vsixmanifest" ContentType="text/xml" />
</Types>
`;
}

export function generateVsixManifestXml(config: ExtensionBuildConfig): string {
  const description =
    'Preview-first Markdown and Mermaid (.mmd) Custom Editor for VS Code with side-by-side split toggle, GFM, syntax highlighting, system & custom CSS themes, Mermaid/Graphviz/PlantUML diagrams, and PDF export.';
  return `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${escapeXml(config.extensionName)}" Version="${EXTENSION_VERSION}" Publisher="${escapeXml(config.publisher)}" />
    <DisplayName>${escapeXml(config.displayName)}</DisplayName>
    <Description xml:space="preserve">${escapeXml(description)}</Description>
    <Categories>Other,Formatters,Visualization</Categories>
    <Tags>markdown,mermaid,mmd,preview,graphviz,plantuml,pdf,gfm</Tags>
    <Icon>extension/media/icon.png</Icon>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="^1.88.0" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value="" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="ui,workspace" />
      <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value="" />
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/media/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>
`;
}

function buildPackageJsonObject(config: ExtensionBuildConfig) {
  return {
    name: config.extensionName,
    displayName: config.displayName,
    description:
      'Preview-first Markdown & Mermaid (.mmd) Custom Editor for VS Code with side-by-side split toggle, GFM, syntax highlighting, system/custom CSS themes, diagrams, and PDF export.',
    version: EXTENSION_VERSION,
    publisher: config.publisher,
    license: 'MIT',
    icon: 'media/icon.png',
    engines: {
      vscode: '^1.88.0',
    },
    categories: ['Other', 'Formatters', 'Visualization'],
    keywords: ['markdown', 'mermaid', 'mmd', 'graphviz', 'plantuml', 'pdf', 'gfm', 'preview'],
    activationEvents: [
      'onStartupFinished',
      'onCustomEditor:marklens.markdownEditor',
      'onLanguage:markdown',
      'onLanguage:mermaid',
      'onCommand:marklens.toggleSplitEditor',
    ],
    main: './out/extension.js',
    contributes: {
      customEditors: [
        {
          viewType: 'marklens.markdownEditor',
          displayName: `${config.displayName} Preview`,
          selector: [
            { filenamePattern: '*.md' },
            { filenamePattern: '*.MD' },
            { filenamePattern: '*.markdown' },
            { filenamePattern: '*.mmd' },
            { filenamePattern: '*.MMD' },
            { filenamePattern: '*.mermaid' },
          ],
          priority: config.defaultOpenBehavior === 'source' ? 'option' : 'default',
        },
      ],
      commands: [
        {
          command: 'marklens.toggleSplitEditor',
          title: `${config.displayName}: Toggle Preview Alongside Editor`,
          icon: '$(split-horizontal)',
        },
        {
          command: 'marklens.openSourceEditor',
          title: `${config.displayName}: Open Raw Source`,
          icon: '$(code)',
        },
        {
          command: 'marklens.exportPdf',
          title: `${config.displayName}: Export Rendered Preview as PDF`,
          icon: '$(file-pdf)',
        },
        {
          command: 'marklens.selectTheme',
          title: `${config.displayName}: Switch Reading Theme`,
          icon: '$(color-mode)',
        },
      ],
      menus: {
        'editor/title': [
          {
            command: 'marklens.toggleSplitEditor',
            when: "activeCustomEditorId == 'marklens.markdownEditor' || editorLangId == 'markdown' || resourceExtname == '.mmd' || resourceExtname == '.mermaid'",
            group: 'navigation@1',
          },
          {
            command: 'marklens.openSourceEditor',
            when: "activeCustomEditorId == 'marklens.markdownEditor'",
            group: 'navigation@2',
          },
          {
            command: 'marklens.exportPdf',
            when: "activeCustomEditorId == 'marklens.markdownEditor' || editorLangId == 'markdown' || resourceExtname == '.mmd' || resourceExtname == '.mermaid'",
            group: 'navigation@3',
          },
          {
            command: 'marklens.selectTheme',
            when: "activeCustomEditorId == 'marklens.markdownEditor'",
            group: 'navigation@4',
          },
        ],
      },
      keybindings: [
        {
          command: 'marklens.toggleSplitEditor',
          key: 'ctrl+k v',
          mac: 'cmd+k v',
          when: "editorLangId == 'markdown' || activeCustomEditorId == 'marklens.markdownEditor' || resourceExtname == '.mmd' || resourceExtname == '.mermaid'",
        },
        {
          command: 'marklens.exportPdf',
          key: 'ctrl+shift+e',
          mac: 'cmd+shift+e',
          when: "activeCustomEditorId == 'marklens.markdownEditor'",
        },
      ],
      configuration: {
        title: config.displayName,
        properties: {
          'marklens.openInPreviewByDefault': {
            type: 'boolean',
            default: config.defaultOpenBehavior !== 'source',
            description: `Automatically associate *.md, *.markdown, *.mmd, and *.mermaid files with ${config.displayName} Preview so clicking them opens rendered preview by default.`,
          },
          'marklens.defaultTheme': {
            type: 'string',
            default: config.defaultTheme,
            enum: ['system', 'github-clean', 'editorial-serif', 'technical-dark', 'solarized-paper', 'nordic-slate'],
            description: 'Readability CSS theme for previews. Defaults to "system" to follow VS Code / OS appearance.',
          },
          'marklens.customCssPath': {
            type: 'string',
            default: '',
            description: 'Optional workspace-relative path to a custom CSS stylesheet.',
          },
        },
      },
    },
    scripts: {
      'vscode:prepublish': 'npm run compile',
      compile: 'tsc -p ./',
      watch: 'tsc -watch -p ./',
    },
    devDependencies: {
      '@types/node': '^20.11.0',
      '@types/vscode': '^1.88.0',
      typescript: '^5.4.5',
    },
  };
}

function buildPreviewCss(config: ExtensionBuildConfig): string {
  return `/* ${config.displayName} VS Code Webview Stylesheet (Headerless Display Surface) */
:root {
  --ml-bg: #ffffff;
  --ml-fg: #1e293b;
  --ml-heading: #0f172a;
  --ml-muted: #64748b;
  --ml-border: #e2e8f0;
  --ml-accent: #2563eb;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 0;
  background: var(--ml-bg);
  color: var(--ml-fg);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.marklens-preview {
  min-height: 100vh;
  padding: 28px 28px 64px;
  font-size: var(--ml-font-size, 15.5px);
  line-height: var(--ml-line-height, 1.7);
  background: var(--ml-bg);
  color: var(--ml-fg);
}

.marklens-preview-inner {
  max-width: var(--ml-max-width, 78ch);
  margin: 0 auto;
}

.marklens-preview h1,
.marklens-preview h2,
.marklens-preview h3,
.marklens-preview h4 {
  color: var(--ml-heading, var(--ml-fg));
  font-weight: 700;
  line-height: 1.28;
}

.marklens-preview h1 {
  font-size: 2rem;
  margin-top: 0.25rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--ml-border);
}

.marklens-preview h2 {
  font-size: 1.4rem;
  margin-top: 2rem;
  padding-bottom: 0.35rem;
  border-bottom: 1px solid var(--ml-border);
}

.marklens-preview a {
  color: var(--ml-accent);
}

.marklens-preview blockquote {
  margin: 1.15rem 0;
  padding: 0.85rem 1.1rem;
  background: var(--ml-blockquote-bg, rgba(148, 163, 184, 0.08));
  border: 1px solid var(--ml-border);
  border-radius: 8px;
  color: var(--ml-muted);
}

.marklens-preview table {
  width: 100%;
  border-collapse: collapse;
  margin: 1.25rem 0;
  border: 1px solid var(--ml-border);
}

.marklens-preview th,
.marklens-preview td {
  padding: 0.55rem 0.85rem;
  border: 1px solid var(--ml-border);
  text-align: left;
}

.marklens-preview th {
  background: var(--ml-table-header, rgba(148, 163, 184, 0.1));
}

.marklens-preview li.task-list-item {
  list-style: none;
  margin-left: -1.3rem;
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.marklens-preview :not(pre) > code {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.875em;
  padding: 0.15em 0.4em;
  border-radius: 5px;
  background: var(--ml-inline-code-bg, rgba(148, 163, 184, 0.15));
  color: var(--ml-inline-code-fg, var(--ml-fg));
}

.marklens-preview pre.ml-code-block {
  margin: 1.15rem 0;
  border-radius: 8px;
  border: 1px solid var(--ml-code-border, var(--ml-border));
  background: var(--ml-code-bg, #f8fafc);
  overflow: hidden;
}

.marklens-preview .ml-code-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.45rem 0.85rem;
  border-bottom: 1px solid var(--ml-code-border, var(--ml-border));
  background: var(--ml-code-header-bg, rgba(148, 163, 184, 0.08));
  font-size: 11.5px;
  color: var(--ml-muted);
}

.marklens-preview .ml-code-copy-btn {
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid var(--ml-border);
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.marklens-preview pre.ml-code-block code.hljs {
  display: block;
  padding: 0.9rem 1rem;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.86em;
  line-height: 1.6;
  color: var(--ml-code-fg, #1e293b);
}

.marklens-preview .ml-diagram-card {
  margin: 1.35rem 0;
  border: 1px solid var(--ml-border);
  border-radius: 10px;
  background: var(--ml-diagram-bg, #ffffff);
  overflow: hidden;
  break-inside: avoid;
}

.marklens-preview .ml-diagram-bar {
  display: flex;
  justify-content: space-between;
  padding: 0.45rem 0.85rem;
  border-bottom: 1px solid var(--ml-border);
  font-size: 12px;
  color: var(--ml-muted);
}

.marklens-preview .ml-diagram-stage {
  padding: 1.1rem;
  display: flex;
  justify-content: center;
  overflow-x: auto;
}

.marklens-preview .ml-diagram-stage svg {
  max-width: 100%;
  height: auto;
}

.marklens-preview .hljs-comment,
.marklens-preview .hljs-quote { color: var(--ml-tok-comment, #64748b); font-style: italic; }
.marklens-preview .hljs-keyword,
.marklens-preview .hljs-literal { color: var(--ml-tok-keyword, #7c3aed); font-weight: 500; }
.marklens-preview .hljs-string,
.marklens-preview .hljs-attr { color: var(--ml-tok-string, #047857); }
.marklens-preview .hljs-number { color: var(--ml-tok-number, #b45309); }
.marklens-preview .hljs-title,
.marklens-preview .hljs-function { color: var(--ml-tok-function, #1d4ed8); }
.marklens-preview .hljs-type,
.marklens-preview .hljs-built_in { color: var(--ml-tok-type, #0369a1); }

${PRINT_LIGHT_THEME_CSS}

${config.customCss}
`;
}

export function generateCompiledExtensionJs(): string {
  return `"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const { MarkdownCustomEditorProvider } = require("./markdownCustomEditor");

const PREVIEW_PATTERNS = ["*.md", "*.markdown", "*.mmd", "*.mermaid"];
const IGNORED_SCHEMES = new Set([
  "untitled",
  "git",
  "output",
  "vscode-userdata",
  "comment",
  "debug",
  "search-editor",
  "vscode-notebook-cell",
  "vscode-terminal",
  "diff",
]);

function isPreviewableDocument(doc) {
  if (!doc || !doc.uri) return false;
  if (IGNORED_SCHEMES.has(doc.uri.scheme)) return false;
  const targetPath = doc.uri.path || doc.fileName || "";
  return /\\.(md|markdown|mmd|mermaid)$/i.test(targetPath);
}

function isTabCustomPreview(tab, uriKey) {
  if (!tab || typeof vscode.TabInputCustom !== "function") return false;
  return (
    tab.input instanceof vscode.TabInputCustom &&
    tab.input.viewType === MarkdownCustomEditorProvider.viewType &&
    tab.input.uri &&
    tab.input.uri.toString() === uriKey
  );
}

function hasCustomPreviewTab(uriKey) {
  if (!vscode.window.tabGroups || !Array.isArray(vscode.window.tabGroups.all)) return false;
  for (const group of vscode.window.tabGroups.all) {
    for (const tab of group.tabs) {
      if (isTabCustomPreview(tab, uriKey)) return true;
    }
  }
  return false;
}

function hasAnyTextTab(uriKey) {
  if (typeof vscode.TabInputText !== "function" || !vscode.window.tabGroups || !Array.isArray(vscode.window.tabGroups.all)) {
    return false;
  }
  for (const group of vscode.window.tabGroups.all) {
    for (const tab of group.tabs) {
      if (tab.input instanceof vscode.TabInputText && tab.input.uri && tab.input.uri.toString() === uriKey) {
        return true;
      }
    }
  }
  return false;
}

async function syncPreviewEditorAssociations() {
  try {
    const mlCfg = vscode.workspace.getConfiguration("marklens");
    const openInPreview = mlCfg.get("openInPreviewByDefault", true);
    const wbCfg = vscode.workspace.getConfiguration("workbench");
    const inspected = typeof wbCfg.inspect === "function" ? wbCfg.inspect("editorAssociations") : undefined;

    const baseGlobal = inspected && inspected.globalValue && typeof inspected.globalValue === "object"
      ? Object.assign({}, inspected.globalValue)
      : Object.assign({}, wbCfg.get("editorAssociations") || {});
    let globalChanged = false;

    if (openInPreview) {
      for (const pattern of PREVIEW_PATTERNS) {
        if (baseGlobal[pattern] !== MarkdownCustomEditorProvider.viewType) {
          baseGlobal[pattern] = MarkdownCustomEditorProvider.viewType;
          globalChanged = true;
        }
      }
    } else {
      for (const pattern of PREVIEW_PATTERNS) {
        if (baseGlobal[pattern] === MarkdownCustomEditorProvider.viewType) {
          delete baseGlobal[pattern];
          globalChanged = true;
        }
      }
    }

    if (globalChanged) {
      await wbCfg.update("editorAssociations", baseGlobal, vscode.ConfigurationTarget.Global);
    }

    if (inspected && inspected.workspaceValue && typeof inspected.workspaceValue === "object") {
      const nextWorkspace = Object.assign({}, inspected.workspaceValue);
      let wsChanged = false;
      for (const pattern of PREVIEW_PATTERNS) {
        if (openInPreview && nextWorkspace[pattern] && nextWorkspace[pattern] !== MarkdownCustomEditorProvider.viewType) {
          nextWorkspace[pattern] = MarkdownCustomEditorProvider.viewType;
          wsChanged = true;
        } else if (!openInPreview && nextWorkspace[pattern] === MarkdownCustomEditorProvider.viewType) {
          delete nextWorkspace[pattern];
          wsChanged = true;
        }
      }
      if (wsChanged && vscode.ConfigurationTarget.Workspace !== undefined) {
        await wbCfg.update("editorAssociations", nextWorkspace, vscode.ConfigurationTarget.Workspace);
      }
    }
  } catch {
    // Fallback cleanly to package.json customEditors priority and active-editor redirect
  }
}

function activate(context) {
  const provider = new MarkdownCustomEditorProvider(context);
  const redirectingUris = new Set();

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(
      MarkdownCustomEditorProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: true,
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("marklens.toggleSplitEditor", async () => {
      await provider.toggleSplitPreviewBesideEditor();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("marklens.openSourceEditor", async () => {
      const uri = provider.getActiveUri();
      if (!uri) return;
      provider.allowRawSource(uri);
      await vscode.window.showTextDocument(uri, {
        viewColumn: vscode.ViewColumn.Active,
        preview: false,
      });
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("marklens.exportPdf", async () => {
      await provider.exportActiveDocumentAsPdf();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("marklens.selectTheme", async () => {
      const themes = [
        { label: "System (Auto)", id: "system" },
        { label: "GitHub Clean", id: "github-clean" },
        { label: "Editorial Serif", id: "editorial-serif" },
        { label: "Technical Dark", id: "technical-dark" },
        { label: "Solarized Paper", id: "solarized-paper" },
        { label: "Nordic Slate", id: "nordic-slate" },
      ];
      const pick = await vscode.window.showQuickPick(themes, {
        placeHolder: "Choose a reading CSS theme (System follows VS Code appearance)",
      });
      if (pick) {
        await vscode.workspace
          .getConfiguration("marklens")
          .update("defaultTheme", pick.id, vscode.ConfigurationTarget.Global);
        provider.broadcastTheme(pick.id);
      }
    })
  );

  async function ensureUriOpensInPreview(uri, viewColumn) {
    if (!uri) return;
    const openInPreview = vscode.workspace.getConfiguration("marklens").get("openInPreviewByDefault", true);
    if (!openInPreview) return;

    const key = uri.toString();
    const activeTab = vscode.window.tabGroups && vscode.window.tabGroups.activeTabGroup
      ? vscode.window.tabGroups.activeTabGroup.activeTab
      : undefined;

    if (isTabCustomPreview(activeTab, key)) {
      return;
    }
    if (provider.isRawSourceAllowed(key) || redirectingUris.has(key)) {
      return;
    }

    redirectingUris.add(key);
    try {
      const targetColumn = viewColumn || vscode.ViewColumn.Active;
      await vscode.commands.executeCommand(
        "vscode.openWith",
        uri,
        MarkdownCustomEditorProvider.viewType,
        targetColumn
      );

      const customTabReady = hasCustomPreviewTab(key) || typeof vscode.TabInputCustom !== "function";
      if (customTabReady && typeof vscode.TabInputText === "function" && vscode.window.tabGroups && Array.isArray(vscode.window.tabGroups.all)) {
        for (const group of vscode.window.tabGroups.all) {
          for (const tab of group.tabs) {
            if (
              tab.input instanceof vscode.TabInputText &&
              tab.input.uri &&
              tab.input.uri.toString() === key &&
              !tab.isDirty
            ) {
              try {
                await vscode.window.tabGroups.close(tab, true);
              } catch {}
            }
          }
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setTimeout(() => redirectingUris.delete(key), 50);
    }
  }

  async function ensureEditorOpensInPreview(editor) {
    if (!editor || !isPreviewableDocument(editor.document)) return;
    await ensureUriOpensInPreview(editor.document.uri, editor.viewColumn);
  }

  function checkActivePreviewRedirect() {
    if (vscode.window.activeTextEditor) {
      void ensureEditorOpensInPreview(vscode.window.activeTextEditor);
      return;
    }
    const activeTab = vscode.window.tabGroups && vscode.window.tabGroups.activeTabGroup
      ? vscode.window.tabGroups.activeTabGroup.activeTab
      : undefined;
    if (
      activeTab &&
      typeof vscode.TabInputText === "function" &&
      activeTab.input instanceof vscode.TabInputText &&
      activeTab.input.uri &&
      !IGNORED_SCHEMES.has(activeTab.input.uri.scheme) &&
      /\\.(md|markdown|mmd|mermaid)$/i.test(activeTab.input.uri.path || "")
    ) {
      void ensureUriOpensInPreview(activeTab.input.uri, vscode.ViewColumn.Active);
    }
  }

  void syncPreviewEditorAssociations();
  setTimeout(checkActivePreviewRedirect, 40);
  setTimeout(checkActivePreviewRedirect, 380);

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      void ensureEditorOpensInPreview(editor);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidCloseTextDocument((doc) => {
      if (doc && doc.uri && !hasAnyTextTab(doc.uri.toString())) {
        provider.clearRawSource(doc.uri);
      }
    })
  );

  if (vscode.window.tabGroups && typeof vscode.window.tabGroups.onDidChangeTabs === "function") {
    context.subscriptions.push(
      vscode.window.tabGroups.onDidChangeTabs((e) => {
        if (Array.isArray(e.closed) && typeof vscode.TabInputText === "function") {
          for (const tab of e.closed) {
            if (tab.input instanceof vscode.TabInputText && tab.input.uri) {
              const key = tab.input.uri.toString();
              if (!hasAnyTextTab(key)) {
                provider.clearRawSource(tab.input.uri);
              }
            }
          }
        }
        const candidates = [].concat(Array.isArray(e.opened) ? e.opened : [], Array.isArray(e.changed) ? e.changed : []);
        for (const tab of candidates) {
          if (
            tab &&
            tab.isActive &&
            typeof vscode.TabInputText === "function" &&
            tab.input instanceof vscode.TabInputText &&
            tab.input.uri &&
            !IGNORED_SCHEMES.has(tab.input.uri.scheme) &&
            /\\.(md|markdown|mmd|mermaid)$/i.test(tab.input.uri.path || "")
          ) {
            void ensureUriOpensInPreview(tab.input.uri, vscode.ViewColumn.Active);
          }
        }
      })
    );
  }

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("marklens.openInPreviewByDefault")) {
        void syncPreviewEditorAssociations();
        checkActivePreviewRedirect();
      } else if (e.affectsConfiguration("marklens.defaultTheme") || e.affectsConfiguration("marklens.customCssPath")) {
        const themeId = vscode.workspace.getConfiguration("marklens").get("defaultTheme", "system");
        provider.broadcastTheme(themeId);
      }
    })
  );
}

function deactivate() {}
`;
}

export function generateCompiledCustomEditorJs(config: ExtensionBuildConfig): string {
  const safeDefaultTheme = JSON.stringify(config.defaultTheme);
  const safeEmbeddedCss = JSON.stringify(config.customCss);
  return `"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MarkdownCustomEditorProvider = void 0;
const vscode = require("vscode");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { execFile } = require("child_process");

function findBrowserExecutable() {
  const candidates = process.platform === "darwin"
    ? [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
      ]
    : process.platform === "win32"
    ? [
        "C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe",
        "C:\\\\Program Files (x86)\\\\Microsoft\\\\Edge\\\\Application\\\\msedge.exe",
      ]
    : [
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/microsoft-edge",
      ];
  return candidates.find((p) => fs.existsSync(p));
}

class MarkdownCustomEditorProvider {
  constructor(context) {
    this.context = context;
    this.activeDocumentUri = undefined;
    this.panels = new Map();
    this.rawSourceUris = new Set();
  }

  allowRawSource(uri) {
    if (uri) this.rawSourceUris.add(uri.toString());
  }

  clearRawSource(uri) {
    if (uri) this.rawSourceUris.delete(uri.toString());
  }

  isRawSourceAllowed(uriKey) {
    return this.rawSourceUris.has(uriKey);
  }

  hasOpenPanel(uri) {
    if (!uri) return false;
    const set = this.panels.get(uri.toString());
    return Boolean(set && set.size > 0);
  }

  getActiveUri() {
    if (this.activeDocumentUri) {
      const activeSet = this.panels.get(this.activeDocumentUri.toString());
      if (activeSet) {
        for (const panel of activeSet) {
          if (panel && panel.active) return this.activeDocumentUri;
        }
      }
    }
    for (const [key, set] of this.panels.entries()) {
      for (const panel of set) {
        if (panel && panel.active) {
          return vscode.Uri && typeof vscode.Uri.parse === "function" ? vscode.Uri.parse(key) : this.activeDocumentUri;
        }
      }
    }
    var _a;
    return this.activeDocumentUri || ((_a = vscode.window.activeTextEditor) === null || _a === void 0 ? void 0 : _a.document.uri);
  }

  async resolveCustomTextEditor(document, webviewPanel) {
    const key = document.uri.toString();
    this.activeDocumentUri = document.uri;
    let panelSet = this.panels.get(key);
    if (!panelSet) {
      panelSet = new Set();
      this.panels.set(key, panelSet);
    }
    panelSet.add(webviewPanel);

    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, "media")],
    };

    webviewPanel.webview.html = this.getHtmlForWebview(webviewPanel.webview);

    const updateWebview = () => {
      const cfg = vscode.workspace.getConfiguration("marklens");
      const theme = cfg.get("defaultTheme", ${safeDefaultTheme});
      const fileCss = this.loadCustomCss(cfg.get("customCssPath", ""), document.uri);
      webviewPanel.webview.postMessage({
        type: "render",
        text: document.getText(),
        fileName: path.basename(document.fileName || document.uri.path || "document.md"),
        theme,
        customCss: fileCss || ${safeEmbeddedCss},
      });
    };

    const changeDocSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === key) {
        updateWebview();
      }
    });

    webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        this.activeDocumentUri = document.uri;
      }
    });

    webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === "exportPdf") {
        await this.exportHtmlToPdf(msg.html, msg.css || "", document.uri);
      } else if (msg.type === "ready") {
        updateWebview();
      }
    });

    webviewPanel.onDidDispose(() => {
      changeDocSubscription.dispose();
      const set = this.panels.get(key);
      if (set) {
        set.delete(webviewPanel);
        if (set.size === 0) this.panels.delete(key);
      }
      if (this.activeDocumentUri && this.activeDocumentUri.toString() === key && !this.panels.has(key)) {
        this.activeDocumentUri = undefined;
      }
    });

    updateWebview();
  }

  async toggleSplitPreviewBesideEditor(targetUri) {
    const uri = targetUri || this.getActiveUri();
    if (!uri) return;

    const activeTextEditor = vscode.window.activeTextEditor;
    if (activeTextEditor && activeTextEditor.document.uri.toString() === uri.toString()) {
      this.allowRawSource(uri);
      await vscode.commands.executeCommand(
        "vscode.openWith",
        uri,
        MarkdownCustomEditorProvider.viewType,
        vscode.ViewColumn.Beside
      );
      return;
    }

    this.allowRawSource(uri);
    const doc = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.Beside,
      preserveFocus: false,
      preview: false,
    });
  }

  broadcastTheme(themeId) {
    for (const set of this.panels.values()) {
      for (const panel of set) {
        panel.webview.postMessage({ type: "theme", theme: themeId });
      }
    }
  }

  async exportActiveDocumentAsPdf() {
    const uri = this.getActiveUri();
    if (!uri) return;
    const set = this.panels.get(uri.toString());
    if (set && set.size > 0) {
      let targetPanel;
      for (const p of set) {
        if (p.active) { targetPanel = p; break; }
        if (!targetPanel) targetPanel = p;
      }
      if (targetPanel) {
        targetPanel.webview.postMessage({ type: "requestPdfHtml" });
        return;
      }
    }
    vscode.window.showInformationMessage("Open the ${config.displayName} preview pane first to export PDF.");
  }

  async exportHtmlToPdf(renderedHtml, dynamicCss, sourceUri) {
    const defaultPdfUri = sourceUri.with({
      path: sourceUri.path.replace(/\\.(md|markdown|mmd|mermaid)$/i, ".pdf"),
    });
    const saveUri = await vscode.window.showSaveDialog({
      defaultUri: defaultPdfUri,
      filters: { PDF: ["pdf"], HTML: ["html"] },
    });
    if (!saveUri) return;

    const baseCssPath = path.join(this.context.extensionUri.fsPath, "media", "preview.css");
    const baseCss = fs.existsSync(baseCssPath) ? fs.readFileSync(baseCssPath, "utf8") : "";
    const cleanedHtml = String(renderedHtml || "").replace(/<svg\\b([^>]*)>/gi, (full, attrs) => {
      return "<svg" + attrs.replace(/\\sstyle\\s*=\\s*(?:"[^"]*"|'[^']*')/gi, "") + ">";
    });
    const printCss = ${JSON.stringify(PRINT_LIGHT_THEME_CSS)};
    const standaloneHtml = "<!doctype html><html><head><meta charset=\\"utf-8\\" /><title>" +
      path.basename(sourceUri.fsPath || sourceUri.path || "document") +
      "</title><style>" + baseCss + "\\n" + dynamicCss + "\\n" + printCss +
      "</style></head><body><article class=\\"marklens-preview\\">" + cleanedHtml + "</article></body></html>";

    if (saveUri.fsPath.endsWith(".html")) {
      fs.writeFileSync(saveUri.fsPath, standaloneHtml, "utf8");
      vscode.window.showInformationMessage("Exported HTML to " + saveUri.fsPath);
      return;
    }

    const browserBin = findBrowserExecutable();
    const tmpHtml = path.join(os.tmpdir(), "marklens-export-" + Date.now() + ".html");
    fs.writeFileSync(tmpHtml, standaloneHtml, "utf8");

    if (browserBin) {
      const fileUrl = require("url").pathToFileURL(tmpHtml).href;
      await new Promise((resolve) => {
        execFile(
          browserBin,
          ["--headless", "--disable-gpu", "--print-to-pdf=" + saveUri.fsPath, fileUrl],
          (err) => {
            try { fs.unlinkSync(tmpHtml); } catch {}
            if (err) {
              const fallbackHtml = saveUri.fsPath.replace(/\\.pdf$/i, ".print.html");
              fs.writeFileSync(fallbackHtml, standaloneHtml, "utf8");
              vscode.window.showWarningMessage("Headless PDF export failed; saved print-ready HTML at " + fallbackHtml);
            } else {
              vscode.window.showInformationMessage("Exported PDF to " + saveUri.fsPath);
            }
            resolve();
          }
        );
      });
      return;
    }

    const fallbackHtml = saveUri.fsPath.replace(/\\.pdf$/i, ".print.html");
    fs.writeFileSync(fallbackHtml, standaloneHtml, "utf8");
    vscode.window.showInformationMessage("Chrome/Edge not detected; saved print-ready HTML at " + fallbackHtml);
  }

  loadCustomCss(relativePath, docUri) {
    if (!relativePath) return "";
    const folder = (docUri && typeof vscode.workspace.getWorkspaceFolder === "function"
      ? vscode.workspace.getWorkspaceFolder(docUri)
      : undefined) || (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0]);
    if (!folder) return "";
    const fullPath = path.join(folder.uri.fsPath, relativePath);
    return fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf8") : "";
  }

  getHtmlForWebview(webview) {
    const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "preview.css"));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, "media", "webview.js"));

    return "<!doctype html><html lang=\\"en\\"><head><meta charset=\\"UTF-8\\" />" +
      "<meta http-equiv=\\"Content-Security-Policy\\" content=\\"default-src 'none'; style-src " + webview.cspSource + " 'unsafe-inline'; script-src " + webview.cspSource + " 'unsafe-eval' 'wasm-unsafe-eval'; img-src " + webview.cspSource + " data: https:; font-src " + webview.cspSource + " data: https:;\\" />" +
      "<meta name=\\"viewport\\" content=\\"width=device-width, initial-scale=1.0\\" />" +
      "<link href=\\"" + cssUri + "\\" rel=\\"stylesheet\\" /></head><body>" +
      "<main id=\\"ml-root\\" class=\\"marklens-preview\\"></main>" +
      "<script src=\\"" + scriptUri + "\\"></script></body></html>";
  }
}

MarkdownCustomEditorProvider.viewType = "marklens.markdownEditor";
exports.MarkdownCustomEditorProvider = MarkdownCustomEditorProvider;
`;
}

export const GITHUB_ACTIONS_WORKFLOW_YML = `name: Build and Publish VS Code Extension

on:
  push:
    tags:
      - "v*"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  package-and-publish:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"
          cache: "npm"

      - name: Install dependencies and compile extension
        run: |
          npm ci
          npm run compile

      - name: Package .vsix into release folder
        run: |
          mkdir -p release
          npx @vscode/vsce package --out release/

      - name: Upload release folder artifact
        uses: actions/upload-artifact@v4
        with:
          name: impactflow-markdown-toolkit-vsix-release
          path: release/*.vsix

      - name: Create GitHub Release with .vsix
        if: startsWith(github.ref, 'refs/tags/v')
        uses: softprops/action-gh-release@v2
        with:
          files: release/*.vsix

      - name: Publish to Open VSX Registry
        env:
          OPEN_VSX_TOKEN: \${{ secrets.OPEN_VSX_TOKEN }}
        run: |
          npx ovsx publish release/*.vsix -p "$OPEN_VSX_TOKEN"
`;

export function generateExtensionFiles(config: ExtensionBuildConfig): ExtensionFile[] {
  const packageJson = buildPackageJsonObject(config);

  const extensionTs = `import * as vscode from 'vscode';
import { MarkdownCustomEditorProvider } from './markdownCustomEditor';

const PREVIEW_PATTERNS = ['*.md', '*.markdown', '*.mmd', '*.mermaid'];
const IGNORED_SCHEMES = new Set([
  'untitled',
  'git',
  'output',
  'vscode-userdata',
  'comment',
  'debug',
  'search-editor',
  'vscode-notebook-cell',
  'vscode-terminal',
  'diff',
]);

function isPreviewableDocument(doc: vscode.TextDocument | undefined): doc is vscode.TextDocument {
  if (!doc || IGNORED_SCHEMES.has(doc.uri.scheme)) return false;
  return /\\.(md|markdown|mmd|mermaid)$/i.test(doc.uri.path || doc.fileName || '');
}

function isTabCustomPreview(tab: vscode.Tab | undefined, uriKey: string): boolean {
  return (
    !!tab &&
    tab.input instanceof vscode.TabInputCustom &&
    tab.input.viewType === MarkdownCustomEditorProvider.viewType &&
    tab.input.uri.toString() === uriKey
  );
}

function hasCustomPreviewTab(uriKey: string): boolean {
  for (const group of vscode.window.tabGroups.all) {
    if (group.tabs.some((tab) => isTabCustomPreview(tab, uriKey))) return true;
  }
  return false;
}

function hasAnyTextTab(uriKey: string): boolean {
  for (const group of vscode.window.tabGroups.all) {
    if (group.tabs.some((tab) => tab.input instanceof vscode.TabInputText && tab.input.uri.toString() === uriKey)) {
      return true;
    }
  }
  return false;
}

async function syncPreviewEditorAssociations(): Promise<void> {
  try {
    const mlCfg = vscode.workspace.getConfiguration('marklens');
    const openInPreview = mlCfg.get<boolean>('openInPreviewByDefault', true);
    const wbCfg = vscode.workspace.getConfiguration('workbench');
    const inspected = wbCfg.inspect<Record<string, string>>('editorAssociations');
    const nextGlobal: Record<string, string> = { ...(inspected?.globalValue ?? wbCfg.get('editorAssociations') ?? {}) };
    let globalChanged = false;

    for (const pattern of PREVIEW_PATTERNS) {
      if (openInPreview && nextGlobal[pattern] !== MarkdownCustomEditorProvider.viewType) {
        nextGlobal[pattern] = MarkdownCustomEditorProvider.viewType;
        globalChanged = true;
      } else if (!openInPreview && nextGlobal[pattern] === MarkdownCustomEditorProvider.viewType) {
        delete nextGlobal[pattern];
        globalChanged = true;
      }
    }

    if (globalChanged) {
      await wbCfg.update('editorAssociations', nextGlobal, vscode.ConfigurationTarget.Global);
    }

    if (inspected?.workspaceValue) {
      const nextWs: Record<string, string> = { ...inspected.workspaceValue };
      let wsChanged = false;
      for (const pattern of PREVIEW_PATTERNS) {
        if (openInPreview && nextWs[pattern] && nextWs[pattern] !== MarkdownCustomEditorProvider.viewType) {
          nextWs[pattern] = MarkdownCustomEditorProvider.viewType;
          wsChanged = true;
        } else if (!openInPreview && nextWs[pattern] === MarkdownCustomEditorProvider.viewType) {
          delete nextWs[pattern];
          wsChanged = true;
        }
      }
      if (wsChanged) {
        await wbCfg.update('editorAssociations', nextWs, vscode.ConfigurationTarget.Workspace);
      }
    }
  } catch {
    // Fallback cleanly to package.json customEditors priority and active-editor redirect
  }
}

export function activate(context: vscode.ExtensionContext): void {
  const provider = new MarkdownCustomEditorProvider(context);
  const redirectingUris = new Set<string>();

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(
      MarkdownCustomEditorProvider.viewType,
      provider,
      {
        webviewOptions: { retainContextWhenHidden: true },
        supportsMultipleEditorsPerDocument: true,
      }
    )
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('marklens.toggleSplitEditor', async () => {
      await provider.toggleSplitPreviewBesideEditor();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('marklens.openSourceEditor', async () => {
      const uri = provider.getActiveUri();
      if (!uri) return;
      provider.allowRawSource(uri);
      await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.Active, preview: false });
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('marklens.exportPdf', async () => {
      await provider.exportActiveDocumentAsPdf();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('marklens.selectTheme', async () => {
      const themes = [
        { label: 'System (Auto)', id: 'system' },
        { label: 'GitHub Clean', id: 'github-clean' },
        { label: 'Editorial Serif', id: 'editorial-serif' },
        { label: 'Technical Dark', id: 'technical-dark' },
        { label: 'Solarized Paper', id: 'solarized-paper' },
        { label: 'Nordic Slate', id: 'nordic-slate' },
      ];
      const pick = await vscode.window.showQuickPick(themes, {
        placeHolder: 'Choose a reading CSS theme (System follows VS Code appearance)',
      });
      if (pick) {
        await vscode.workspace
          .getConfiguration('marklens')
          .update('defaultTheme', pick.id, vscode.ConfigurationTarget.Global);
        provider.broadcastTheme(pick.id);
      }
    })
  );

  async function ensureUriOpensInPreview(uri: vscode.Uri, viewColumn?: vscode.ViewColumn): Promise<void> {
    const openInPreview = vscode.workspace.getConfiguration('marklens').get<boolean>('openInPreviewByDefault', true);
    if (!openInPreview) return;

    const key = uri.toString();
    const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab;
    if (isTabCustomPreview(activeTab, key)) return;
    if (provider.isRawSourceAllowed(key) || redirectingUris.has(key)) return;

    redirectingUris.add(key);
    try {
      await vscode.commands.executeCommand(
        'vscode.openWith',
        uri,
        MarkdownCustomEditorProvider.viewType,
        viewColumn ?? vscode.ViewColumn.Active
      );
      if (hasCustomPreviewTab(key)) {
        for (const group of vscode.window.tabGroups.all) {
          for (const tab of group.tabs) {
            if (tab.input instanceof vscode.TabInputText && tab.input.uri.toString() === key && !tab.isDirty) {
              await vscode.window.tabGroups.close(tab, true).catch(() => undefined);
            }
          }
        }
      }
    } finally {
      setTimeout(() => redirectingUris.delete(key), 50);
    }
  }

  async function ensureEditorOpensInPreview(editor: vscode.TextEditor | undefined): Promise<void> {
    if (!editor || !isPreviewableDocument(editor.document)) return;
    await ensureUriOpensInPreview(editor.document.uri, editor.viewColumn);
  }

  function checkActivePreviewRedirect(): void {
    if (vscode.window.activeTextEditor) {
      void ensureEditorOpensInPreview(vscode.window.activeTextEditor);
      return;
    }
    const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab;
    if (
      activeTab?.input instanceof vscode.TabInputText &&
      !IGNORED_SCHEMES.has(activeTab.input.uri.scheme) &&
      /\\.(md|markdown|mmd|mermaid)$/i.test(activeTab.input.uri.path)
    ) {
      void ensureUriOpensInPreview(activeTab.input.uri, vscode.ViewColumn.Active);
    }
  }

  void syncPreviewEditorAssociations();
  setTimeout(checkActivePreviewRedirect, 40);
  setTimeout(checkActivePreviewRedirect, 380);

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor((editor) => {
      void ensureEditorOpensInPreview(editor);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidCloseTextDocument((doc) => {
      if (!hasAnyTextTab(doc.uri.toString())) {
        provider.clearRawSource(doc.uri);
      }
    })
  );

  context.subscriptions.push(
    vscode.window.tabGroups.onDidChangeTabs((e) => {
      for (const tab of e.closed) {
        if (tab.input instanceof vscode.TabInputText && !hasAnyTextTab(tab.input.uri.toString())) {
          provider.clearRawSource(tab.input.uri);
        }
      }
      for (const tab of [...e.opened, ...e.changed]) {
        if (
          tab.isActive &&
          tab.input instanceof vscode.TabInputText &&
          !IGNORED_SCHEMES.has(tab.input.uri.scheme) &&
          /\\.(md|markdown|mmd|mermaid)$/i.test(tab.input.uri.path)
        ) {
          void ensureUriOpensInPreview(tab.input.uri, vscode.ViewColumn.Active);
        }
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('marklens.openInPreviewByDefault')) {
        void syncPreviewEditorAssociations();
        checkActivePreviewRedirect();
      } else if (e.affectsConfiguration('marklens.defaultTheme') || e.affectsConfiguration('marklens.customCssPath')) {
        const themeId = vscode.workspace.getConfiguration('marklens').get<string>('defaultTheme', 'system');
        provider.broadcastTheme(themeId);
      }
    })
  );
}

export function deactivate(): void {}
`;

  const customEditorTs = `import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';

export class MarkdownCustomEditorProvider implements vscode.CustomTextEditorProvider {
  public static readonly viewType = 'marklens.markdownEditor';
  private activeDocumentUri: vscode.Uri | undefined;
  private panels = new Map<string, Set<vscode.WebviewPanel>>();
  private rawSourceUris = new Set<string>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  public allowRawSource(uri?: vscode.Uri): void {
    if (uri) this.rawSourceUris.add(uri.toString());
  }

  public clearRawSource(uri?: vscode.Uri): void {
    if (uri) this.rawSourceUris.delete(uri.toString());
  }

  public isRawSourceAllowed(uriKey: string): boolean {
    return this.rawSourceUris.has(uriKey);
  }

  public hasOpenPanel(uri?: vscode.Uri): boolean {
    return uri ? (this.panels.get(uri.toString())?.size ?? 0) > 0 : false;
  }

  public getActiveUri(): vscode.Uri | undefined {
    if (this.activeDocumentUri) {
      const activeSet = this.panels.get(this.activeDocumentUri.toString());
      if (activeSet && Array.from(activeSet).some((p) => p.active)) {
        return this.activeDocumentUri;
      }
    }
    for (const [key, set] of this.panels.entries()) {
      for (const panel of set) {
        if (panel.active) return vscode.Uri.parse(key);
      }
    }
    return this.activeDocumentUri ?? vscode.window.activeTextEditor?.document.uri;
  }

  public async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    const key = document.uri.toString();
    this.activeDocumentUri = document.uri;
    const panelSet = this.panels.get(key) ?? new Set<vscode.WebviewPanel>();
    panelSet.add(webviewPanel);
    this.panels.set(key, panelSet);

    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
    };

    webviewPanel.webview.html = this.getHtmlForWebview(webviewPanel.webview);

    const updateWebview = () => {
      const cfg = vscode.workspace.getConfiguration('marklens');
      const theme = cfg.get<string>('defaultTheme', '${config.defaultTheme}');
      const customCss = this.loadCustomCss(cfg.get<string>('customCssPath', ''), document.uri);
      webviewPanel.webview.postMessage({
        type: 'render',
        text: document.getText(),
        fileName: path.basename(document.fileName || document.uri.path),
        theme,
        customCss,
      });
    };

    const changeDocSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === key) {
        updateWebview();
      }
    });

    webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        this.activeDocumentUri = document.uri;
      }
    });

    webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === 'exportPdf') {
        await this.exportHtmlToPdf(msg.html, msg.css ?? '', document.uri);
      } else if (msg.type === 'ready') {
        updateWebview();
      }
    });

    webviewPanel.onDidDispose(() => {
      changeDocSubscription.dispose();
      const set = this.panels.get(key);
      if (set) {
        set.delete(webviewPanel);
        if (set.size === 0) this.panels.delete(key);
      }
      if (this.activeDocumentUri?.toString() === key && !this.panels.has(key)) {
        this.activeDocumentUri = undefined;
      }
    });

    updateWebview();
  }

  public async toggleSplitPreviewBesideEditor(targetUri?: vscode.Uri): Promise<void> {
    const uri = targetUri ?? this.getActiveUri();
    if (!uri) return;

    const activeTextEditor = vscode.window.activeTextEditor;
    if (activeTextEditor && activeTextEditor.document.uri.toString() === uri.toString()) {
      this.allowRawSource(uri);
      await vscode.commands.executeCommand(
        'vscode.openWith',
        uri,
        MarkdownCustomEditorProvider.viewType,
        vscode.ViewColumn.Beside
      );
      return;
    }

    this.allowRawSource(uri);
    const doc = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.Beside,
      preserveFocus: false,
      preview: false,
    });
  }

  public broadcastTheme(themeId: string): void {
    for (const set of this.panels.values()) {
      for (const panel of set) {
        panel.webview.postMessage({ type: 'theme', theme: themeId });
      }
    }
  }

  public async exportActiveDocumentAsPdf(): Promise<void> {
    const uri = this.getActiveUri();
    if (!uri) return;
    const set = this.panels.get(uri.toString());
    const panel = set ? Array.from(set).find((p) => p.active) ?? set.values().next().value : undefined;
    if (panel) {
      panel.webview.postMessage({ type: 'requestPdfHtml' });
    }
  }

  private async exportHtmlToPdf(_html: string, _css: string, _uri: vscode.Uri): Promise<void> {
    // Compiled out/markdownCustomEditor.js performs headless Chrome/Edge --print-to-pdf export
  }

  private loadCustomCss(relativePath: string, docUri?: vscode.Uri): string {
    if (!relativePath) return '';
    const folder = (docUri ? vscode.workspace.getWorkspaceFolder(docUri) : undefined) ?? vscode.workspace.workspaceFolders?.[0];
    if (!folder) return '';
    const fullPath = path.join(folder.uri.fsPath, relativePath);
    return fs.existsSync(fullPath) ? fs.readFileSync(fullPath, 'utf8') : '';
  }

  private getHtmlForWebview(webview: vscode.Webview): string {
    const cssUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'preview.css'));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'webview.js'));

    return \`<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src \${webview.cspSource} 'unsafe-inline'; script-src \${webview.cspSource} 'unsafe-eval' 'wasm-unsafe-eval'; img-src \${webview.cspSource} data: https:; font-src \${webview.cspSource} data: https:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="\${cssUri}" rel="stylesheet" />
</head>
<body>
  <main id="ml-root" class="marklens-preview"></main>
  <script src="\${scriptUri}"></script>
</body>
</html>\`;
  }
}
`;

  const readmeMd = `# ${config.displayName}

A lightweight, preview-first Markdown and Mermaid (\`.mmd\`) Custom Editor extension for Visual Studio Code.

## Key Capabilities

- **Click-to-Render Default**: Registers \`marklens.markdownEditor\` with \`priority: "default"\` on \`*.md\`, \`*.markdown\`, \`*.mmd\`, and \`*.mermaid\` so clicking any Markdown or Mermaid file opens the rendered preview directly.
- **Side-by-Side Split & PDF Export in Title Bar**: Uses VS Code's top editor title bar icons and \`Ctrl+K V\` (\`Cmd+K V\` on macOS) without cluttering the preview canvas.
- **System Theme by Default**: Defaults to \`system\` to match VS Code's light/dark theme automatically, with 5 built-in presets and custom CSS overrides.
- **GFM, Highlighting & Diagrams**: Supports GitHub Flavored Markdown, multi-language code highlighting, Mermaid, Graphviz DOT, and PlantUML diagrams.

## Install .vsix in VS Code

\`\`\`bash
code --install-extension ${config.extensionName}-${EXTENSION_VERSION}.vsix
\`\`\`
`;

  return [
    {
      path: 'extension.vsixmanifest',
      language: 'xml',
      description: 'Open Packaging Conventions (OPC) VSIX manifest with icon and VS Code target metadata',
      content: generateVsixManifestXml(config),
    },
    {
      path: '[Content_Types].xml',
      language: 'xml',
      description: 'OPC content type registry for .vsix archive entries',
      content: generateContentTypesXml(),
    },
    {
      path: 'extension/package.json',
      language: 'json',
      description: 'VS Code Extension Manifest with *.md/*.mmd selectors, system theme default, and icon',
      content: JSON.stringify(packageJson, null, 2),
    },
    {
      path: '.github/workflows/publish-extension.yml',
      language: 'yaml',
      description: 'GitHub Actions workflow to build release/*.vsix and publish to open-vsx.org',
      content: GITHUB_ACTIONS_WORKFLOW_YML,
    },
    {
      path: 'extension/out/extension.js',
      language: 'javascript',
      description: 'Compiled CommonJS Extension Host entry point packaged inside the .vsix',
      content: generateCompiledExtensionJs(),
    },
    {
      path: 'extension/out/markdownCustomEditor.js',
      language: 'javascript',
      description: 'Compiled CommonJS CustomTextEditorProvider with headerless webview and PDF export',
      content: generateCompiledCustomEditorJs(config),
    },
    {
      path: 'extension/media/preview.css',
      language: 'css',
      description: 'Bundled webview stylesheet merged with your active Custom CSS overrides',
      content: buildPreviewCss(config),
    },
    {
      path: 'src/extension.ts',
      language: 'typescript',
      description: 'TypeScript source for Extension Host activation',
      content: extensionTs,
    },
    {
      path: 'src/markdownCustomEditor.ts',
      language: 'typescript',
      description: 'TypeScript source for CustomTextEditorProvider',
      content: customEditorTs,
    },
    {
      path: 'extension/README.md',
      language: 'markdown',
      description: 'Extension documentation and CLI installation command',
      content: readmeMd,
    },
  ];
}

export function buildVsixArchive(
  config: ExtensionBuildConfig,
  webviewBundleJs: string,
  iconPngBytes?: Uint8Array
): JSZip {
  const zip = new JSZip();
  const packageJson = buildPackageJsonObject(config);

  zip.file('[Content_Types].xml', generateContentTypesXml());
  zip.file('extension.vsixmanifest', generateVsixManifestXml(config));
  zip.file('extension/package.json', JSON.stringify(packageJson, null, 2));
  zip.file('extension/out/extension.js', generateCompiledExtensionJs());
  zip.file('extension/out/markdownCustomEditor.js', generateCompiledCustomEditorJs(config));
  zip.file('extension/media/preview.css', buildPreviewCss(config));
  zip.file('extension/media/webview.js', webviewBundleJs);
  if (iconPngBytes) {
    zip.file('extension/media/icon.png', iconPngBytes);
  }
  zip.file(
    'extension/README.md',
    generateExtensionFiles(config).find((f) => f.path === 'extension/README.md')?.content ?? ''
  );

  return zip;
}

export async function buildVsixBlob(
  config: ExtensionBuildConfig,
  webviewBundleJs: string,
  iconPngBytes?: Uint8Array
): Promise<Blob> {
  const zip = buildVsixArchive(config, webviewBundleJs, iconPngBytes);
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vsix',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export async function buildVsixUint8Array(
  config: ExtensionBuildConfig,
  webviewBundleJs: string,
  iconPngBytes?: Uint8Array
): Promise<Uint8Array> {
  const zip = buildVsixArchive(config, webviewBundleJs, iconPngBytes);
  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
