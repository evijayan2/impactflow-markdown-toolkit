import JSZip from 'jszip';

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

const EXTENSION_VERSION = '1.0.0';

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
    'Preview-first Markdown Custom Editor for VS Code with side-by-side split toggle, GFM, syntax highlighting, custom CSS themes, Mermaid/Graphviz/PlantUML diagrams, and PDF export.';
  return `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${escapeXml(config.extensionName)}" Version="${EXTENSION_VERSION}" Publisher="${escapeXml(config.publisher)}" />
    <DisplayName>${escapeXml(config.displayName)}</DisplayName>
    <Description xml:space="preserve">${escapeXml(description)}</Description>
    <Categories>Other,Formatters,Visualization</Categories>
    <Tags>markdown,preview,mermaid,graphviz,plantuml,pdf,gfm</Tags>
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
  </Assets>
</PackageManifest>
`;
}

function buildPackageJsonObject(config: ExtensionBuildConfig) {
  return {
    name: config.extensionName,
    displayName: config.displayName,
    description:
      'Preview-first Markdown Custom Editor for VS Code with side-by-side split toggle, GFM, syntax highlighting, custom CSS themes, Mermaid/Graphviz/PlantUML diagrams, and PDF export.',
    version: EXTENSION_VERSION,
    publisher: config.publisher,
    engines: {
      vscode: '^1.88.0',
    },
    categories: ['Other', 'Formatters', 'Visualization'],
    activationEvents: ['onCustomEditor:marklens.markdownEditor', 'onCommand:marklens.toggleSplitEditor'],
    main: './out/extension.js',
    contributes: {
      customEditors: [
        {
          viewType: 'marklens.markdownEditor',
          displayName: `${config.displayName} Preview`,
          selector: [
            {
              filenamePattern: '*.md',
            },
            {
              filenamePattern: '*.markdown',
            },
          ],
          priority: config.defaultOpenBehavior === 'source' ? 'option' : 'default',
        },
      ],
      commands: [
        {
          command: 'marklens.toggleSplitEditor',
          title: 'MarkLens: Toggle Preview Alongside Editor',
          icon: '$(split-horizontal)',
        },
        {
          command: 'marklens.openSourceEditor',
          title: 'MarkLens: Open Raw Markdown Source',
          icon: '$(code)',
        },
        {
          command: 'marklens.exportPdf',
          title: 'MarkLens: Export Rendered Markdown as PDF',
          icon: '$(file-pdf)',
        },
        {
          command: 'marklens.selectTheme',
          title: 'MarkLens: Select Reading Theme',
          icon: '$(color-mode)',
        },
      ],
      menus: {
        'editor/title': [
          {
            command: 'marklens.toggleSplitEditor',
            when: 'activeCustomEditorId == marklens.markdownEditor || editorLangId == markdown',
            group: 'navigation@1',
          },
          {
            command: 'marklens.openSourceEditor',
            when: 'activeCustomEditorId == marklens.markdownEditor',
            group: 'navigation@2',
          },
          {
            command: 'marklens.exportPdf',
            when: 'activeCustomEditorId == marklens.markdownEditor || editorLangId == markdown',
            group: 'navigation@3',
          },
          {
            command: 'marklens.selectTheme',
            when: 'activeCustomEditorId == marklens.markdownEditor',
            group: 'navigation@4',
          },
        ],
      },
      keybindings: [
        {
          command: 'marklens.toggleSplitEditor',
          key: 'ctrl+k v',
          mac: 'cmd+k v',
          when: 'editorLangId == markdown || activeCustomEditorId == marklens.markdownEditor',
        },
        {
          command: 'marklens.exportPdf',
          key: 'ctrl+shift+e',
          mac: 'cmd+shift+e',
          when: 'activeCustomEditorId == marklens.markdownEditor',
        },
      ],
      configuration: {
        title: config.displayName,
        properties: {
          'marklens.defaultTheme': {
            type: 'string',
            default: config.defaultTheme,
            enum: ['github-clean', 'editorial-serif', 'technical-dark', 'solarized-paper', 'nordic-slate'],
            description: 'Built-in CSS readability theme applied to rendered Markdown previews.',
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
  return `/* MarkLens VS Code Webview Stylesheet */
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

.ml-toolbar {
  position: sticky;
  top: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 20px;
  border-bottom: 1px solid var(--ml-border);
  background: var(--ml-bg);
  z-index: 10;
}

.ml-actions {
  display: flex;
  gap: 8px;
}

.ml-actions button {
  padding: 5px 12px;
  border: 1px solid var(--ml-border);
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
}

.ml-actions button:hover {
  opacity: 0.8;
}

.marklens-preview {
  padding: 28px 24px 64px;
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

@media print {
  @page { size: A4; margin: 16mm 14mm; }
  .ml-toolbar, .ml-code-copy-btn { display: none !important; }
  .marklens-preview { padding: 0; background: #fff !important; color: #0f172a !important; }
  pre, table, blockquote, .ml-diagram-card { break-inside: avoid; }
}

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

function activate(context) {
  const provider = new MarkdownCustomEditorProvider(context);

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
        { label: "GitHub Clean", id: "github-clean" },
        { label: "Editorial Serif", id: "editorial-serif" },
        { label: "Technical Dark", id: "technical-dark" },
        { label: "Solarized Paper", id: "solarized-paper" },
        { label: "Nordic Slate", id: "nordic-slate" },
      ];
      const pick = await vscode.window.showQuickPick(themes, {
        placeHolder: "Choose a reading CSS theme for Markdown previews",
      });
      if (pick) {
        await vscode.workspace
          .getConfiguration("marklens")
          .update("defaultTheme", pick.id, vscode.ConfigurationTarget.Global);
        provider.broadcastTheme(pick.id);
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
  }

  getActiveUri() {
    var _a;
    return this.activeDocumentUri || ((_a = vscode.window.activeTextEditor) === null || _a === void 0 ? void 0 : _a.document.uri);
  }

  async resolveCustomTextEditor(document, webviewPanel) {
    this.activeDocumentUri = document.uri;
    this.panels.set(document.uri.toString(), webviewPanel);

    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, "media")],
    };

    webviewPanel.webview.html = this.getHtmlForWebview(webviewPanel.webview);

    const updateWebview = () => {
      const cfg = vscode.workspace.getConfiguration("marklens");
      const theme = cfg.get("defaultTheme", ${safeDefaultTheme});
      const fileCss = this.loadCustomCss(cfg.get("customCssPath", ""));
      webviewPanel.webview.postMessage({
        type: "render",
        text: document.getText(),
        fileName: path.basename(document.fileName),
        theme,
        customCss: fileCss || ${safeEmbeddedCss},
      });
    };

    const changeDocSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === document.uri.toString()) {
        updateWebview();
      }
    });

    webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        this.activeDocumentUri = document.uri;
      }
    });

    webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === "toggleSplit") {
        await this.toggleSplitPreviewBesideEditor(document.uri);
      } else if (msg.type === "exportPdf") {
        await this.exportHtmlToPdf(msg.html, msg.css || "", document.uri);
      } else if (msg.type === "ready") {
        updateWebview();
      }
    });

    webviewPanel.onDidDispose(() => {
      changeDocSubscription.dispose();
      this.panels.delete(document.uri.toString());
    });

    updateWebview();
  }

  async toggleSplitPreviewBesideEditor(targetUri) {
    const uri = targetUri || this.getActiveUri();
    if (!uri) return;

    const activeTextEditor = vscode.window.activeTextEditor;
    if (activeTextEditor && activeTextEditor.document.uri.toString() === uri.toString()) {
      await vscode.commands.executeCommand(
        "vscode.openWith",
        uri,
        MarkdownCustomEditorProvider.viewType,
        vscode.ViewColumn.Beside
      );
      return;
    }

    const doc = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.Beside,
      preserveFocus: false,
      preview: false,
    });
  }

  broadcastTheme(themeId) {
    for (const panel of this.panels.values()) {
      panel.webview.postMessage({ type: "theme", theme: themeId });
    }
  }

  async exportActiveDocumentAsPdf() {
    const uri = this.getActiveUri();
    if (!uri) return;
    const panel = this.panels.get(uri.toString());
    if (panel) {
      panel.webview.postMessage({ type: "requestPdfHtml" });
    } else {
      vscode.window.showInformationMessage("Open the MarkLens preview pane first to export PDF.");
    }
  }

  async exportHtmlToPdf(renderedHtml, dynamicCss, sourceUri) {
    const defaultPdfUri = sourceUri.with({
      path: sourceUri.path.replace(/\\.(md|markdown)$/i, ".pdf"),
    });
    const saveUri = await vscode.window.showSaveDialog({
      defaultUri: defaultPdfUri,
      filters: { PDF: ["pdf"], HTML: ["html"] },
    });
    if (!saveUri) return;

    const baseCssPath = path.join(this.context.extensionUri.fsPath, "media", "preview.css");
    const baseCss = fs.existsSync(baseCssPath) ? fs.readFileSync(baseCssPath, "utf8") : "";
    const standaloneHtml = "<!doctype html><html><head><meta charset=\\"utf-8\\" /><title>" +
      path.basename(sourceUri.fsPath) +
      "</title><style>" + baseCss + "\\n" + dynamicCss +
      "\\n@page { size: A4; margin: 16mm 14mm; } body { background: #fff !important; color: #0f172a !important; } .ml-toolbar, .ml-code-copy-btn { display: none !important; }" +
      "</style></head><body><article class=\\"marklens-preview\\">" + renderedHtml + "</article></body></html>";

    if (saveUri.fsPath.endsWith(".html")) {
      fs.writeFileSync(saveUri.fsPath, standaloneHtml, "utf8");
      vscode.window.showInformationMessage("Exported HTML to " + saveUri.fsPath);
      return;
    }

    const browserBin = findBrowserExecutable();
    const tmpHtml = path.join(os.tmpdir(), "marklens-export-" + Date.now() + ".html");
    fs.writeFileSync(tmpHtml, standaloneHtml, "utf8");

    if (browserBin) {
      await new Promise((resolve) => {
        execFile(
          browserBin,
          ["--headless", "--disable-gpu", "--print-to-pdf=" + saveUri.fsPath, "file://" + tmpHtml],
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

  loadCustomCss(relativePath) {
    if (!relativePath) return "";
    const folder = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders[0];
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
      "<header class=\\"ml-toolbar\\"><span id=\\"ml-filename\\">Markdown Preview</span>" +
      "<div class=\\"ml-actions\\"><button id=\\"ml-split-btn\\" type=\\"button\\">Toggle Split Editor</button>" +
      "<button id=\\"ml-pdf-btn\\" type=\\"button\\">Export PDF</button></div></header>" +
      "<main id=\\"ml-root\\" class=\\"marklens-preview\\"></main>" +
      "<script src=\\"" + scriptUri + "\\"></script></body></html>";
  }
}

MarkdownCustomEditorProvider.viewType = "marklens.markdownEditor";
exports.MarkdownCustomEditorProvider = MarkdownCustomEditorProvider;
`;
}

export function generateExtensionFiles(config: ExtensionBuildConfig): ExtensionFile[] {
  const packageJson = buildPackageJsonObject(config);

  const extensionTs = `import * as vscode from 'vscode';
import { MarkdownCustomEditorProvider } from './markdownCustomEditor';

export function activate(context: vscode.ExtensionContext): void {
  const provider = new MarkdownCustomEditorProvider(context);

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
        { label: 'GitHub Clean', id: 'github-clean' },
        { label: 'Editorial Serif', id: 'editorial-serif' },
        { label: 'Technical Dark', id: 'technical-dark' },
        { label: 'Solarized Paper', id: 'solarized-paper' },
        { label: 'Nordic Slate', id: 'nordic-slate' },
      ];
      const pick = await vscode.window.showQuickPick(themes, {
        placeHolder: 'Choose a reading CSS theme for Markdown previews',
      });
      if (pick) {
        await vscode.workspace
          .getConfiguration('marklens')
          .update('defaultTheme', pick.id, vscode.ConfigurationTarget.Global);
        provider.broadcastTheme(pick.id);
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
  private panels = new Map<string, vscode.WebviewPanel>();

  constructor(private readonly context: vscode.ExtensionContext) {}

  public getActiveUri(): vscode.Uri | undefined {
    return this.activeDocumentUri ?? vscode.window.activeTextEditor?.document.uri;
  }

  public async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    this.activeDocumentUri = document.uri;
    this.panels.set(document.uri.toString(), webviewPanel);

    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.context.extensionUri, 'media')],
    };

    webviewPanel.webview.html = this.getHtmlForWebview(webviewPanel.webview);

    const updateWebview = () => {
      const cfg = vscode.workspace.getConfiguration('marklens');
      const theme = cfg.get<string>('defaultTheme', '${config.defaultTheme}');
      const customCss = this.loadCustomCss(cfg.get<string>('customCssPath', ''));
      webviewPanel.webview.postMessage({
        type: 'render',
        text: document.getText(),
        fileName: path.basename(document.fileName),
        theme,
        customCss,
      });
    };

    const changeDocSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === document.uri.toString()) {
        updateWebview();
      }
    });

    webviewPanel.onDidChangeViewState((e) => {
      if (e.webviewPanel.active) {
        this.activeDocumentUri = document.uri;
      }
    });

    webviewPanel.webview.onDidReceiveMessage(async (msg) => {
      if (msg.type === 'toggleSplit') {
        await this.toggleSplitPreviewBesideEditor(document.uri);
      } else if (msg.type === 'exportPdf') {
        await this.exportHtmlToPdf(msg.html, msg.css ?? '', document.uri);
      } else if (msg.type === 'ready') {
        updateWebview();
      }
    });

    webviewPanel.onDidDispose(() => {
      changeDocSubscription.dispose();
      this.panels.delete(document.uri.toString());
    });

    updateWebview();
  }

  public async toggleSplitPreviewBesideEditor(targetUri?: vscode.Uri): Promise<void> {
    const uri = targetUri ?? this.getActiveUri();
    if (!uri) return;

    const activeTextEditor = vscode.window.activeTextEditor;
    if (activeTextEditor && activeTextEditor.document.uri.toString() === uri.toString()) {
      await vscode.commands.executeCommand(
        'vscode.openWith',
        uri,
        MarkdownCustomEditorProvider.viewType,
        vscode.ViewColumn.Beside
      );
      return;
    }

    const doc = await vscode.workspace.openTextDocument(uri);
    await vscode.window.showTextDocument(doc, {
      viewColumn: vscode.ViewColumn.Beside,
      preserveFocus: false,
      preview: false,
    });
  }

  public broadcastTheme(themeId: string): void {
    for (const panel of this.panels.values()) {
      panel.webview.postMessage({ type: 'theme', theme: themeId });
    }
  }

  public async exportActiveDocumentAsPdf(): Promise<void> {
    const uri = this.getActiveUri();
    if (!uri) return;
    const panel = this.panels.get(uri.toString());
    if (panel) {
      panel.webview.postMessage({ type: 'requestPdfHtml' });
    }
  }

  private async exportHtmlToPdf(_html: string, _css: string, _uri: vscode.Uri): Promise<void> {
    // Compiled out/markdownCustomEditor.js performs headless Chrome/Edge --print-to-pdf export
  }

  private loadCustomCss(relativePath: string): string {
    if (!relativePath) return '';
    const folder = vscode.workspace.workspaceFolders?.[0];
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
  <header class="ml-toolbar">
    <span id="ml-filename">Markdown Preview</span>
    <div class="ml-actions">
      <button id="ml-split-btn" type="button">Toggle Split Editor</button>
      <button id="ml-pdf-btn" type="button">Export PDF</button>
    </div>
  </header>
  <main id="ml-root" class="marklens-preview"></main>
  <script src="\${scriptUri}"></script>
</body>
</html>\`;
  }
}
`;

  const readmeMd = `# ${config.displayName}

A lightweight, preview-first Markdown Custom Editor extension for Visual Studio Code.

## Key Capabilities

- **Click-to-Render Default**: Registers \`marklens.markdownEditor\` with \`priority: "default"\` on \`*.md\` and \`*.markdown\` so clicking any Markdown file in Explorer opens the rendered document instead of raw source code.
- **Side-by-Side Split Toggle**: Use the editor title bar button or \`Ctrl+K V\` (\`Cmd+K V\` on macOS) to toggle raw source alongside the live rendered preview.
- **GFM & Syntax Highlighting**: Supports GitHub Flavored Markdown tables, task lists, strikethrough, and multi-language code block highlighting.
- **Diagrams**: Renders **Mermaid**, **Graphviz DOT**, and **PlantUML** blocks inline as crisp SVGs.
- **Custom CSS Themes & PDF Export**: Switch between 5 built-in readability themes or customize CSS, and export clean PDFs.

## Install .vsix in VS Code

\`\`\`bash
code --install-extension ${config.extensionName}-${EXTENSION_VERSION}.vsix
\`\`\`
`;

  return [
    {
      path: 'extension.vsixmanifest',
      language: 'xml',
      description: 'Open Packaging Conventions (OPC) VSIX manifest required by VS Code installer',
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
      description: 'VS Code Extension Manifest with customEditors default priority, commands, and keybindings',
      content: JSON.stringify(packageJson, null, 2),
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
      description: 'Compiled CommonJS CustomTextEditorProvider with split editor toggle, theme sync, and PDF export',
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

export function buildVsixArchive(config: ExtensionBuildConfig, webviewBundleJs: string): JSZip {
  const zip = new JSZip();
  const packageJson = buildPackageJsonObject(config);

  zip.file('[Content_Types].xml', generateContentTypesXml());
  zip.file('extension.vsixmanifest', generateVsixManifestXml(config));
  zip.file('extension/package.json', JSON.stringify(packageJson, null, 2));
  zip.file('extension/out/extension.js', generateCompiledExtensionJs());
  zip.file('extension/out/markdownCustomEditor.js', generateCompiledCustomEditorJs(config));
  zip.file('extension/media/preview.css', buildPreviewCss(config));
  zip.file('extension/media/webview.js', webviewBundleJs);
  zip.file(
    'extension/README.md',
    generateExtensionFiles(config).find((f) => f.path === 'extension/README.md')?.content ?? ''
  );

  return zip;
}

export async function buildVsixBlob(
  config: ExtensionBuildConfig,
  webviewBundleJs: string
): Promise<Blob> {
  const zip = buildVsixArchive(config, webviewBundleJs);
  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vsix',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export async function buildVsixUint8Array(
  config: ExtensionBuildConfig,
  webviewBundleJs: string
): Promise<Uint8Array> {
  const zip = buildVsixArchive(config, webviewBundleJs);
  return zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
