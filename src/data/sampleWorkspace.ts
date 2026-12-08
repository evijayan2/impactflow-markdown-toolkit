export interface WorkspaceDocFile {
  id: string;
  name: string;
  folder: string;
  content: string;
  updatedAt: string;
}

export const INITIAL_WORKSPACE_FILES: WorkspaceDocFile[] = [
  {
    id: 'readme',
    name: 'README.md',
    folder: 'docs',
    updatedAt: 'Today, 09:42',
    content: `# ImpactFlow Markdown Toolkit Custom Editor

Welcome to **ImpactFlow Markdown Toolkit**, a lightweight VS Code extension that replaces raw Markdown source with a crisp, rendered reading surface the moment you click any \`.md\` file in the Explorer.

> Tip: Click **Split Editor** in the toolbar above (or press \`Ctrl+K V\`) to inspect and edit the raw Markdown source side-by-side with live synchronized rendering.

## Core Capabilities

- [x] **Preview-First File Opening** via \`CustomTextEditorProvider\` with \`priority: "default"\`
- [x] **Side-by-Side Split Toggle** between rendered presentation and raw Markdown source
- [x] **GitHub Flavored Markdown (GFM)** including tables, task lists, ~~strikethrough~~, and autolinks
- [x] **Syntax Highlighting** across TypeScript, Rust, Python, SQL, YAML, and shell snippets
- [x] **Inline Technical Diagrams** supporting Mermaid, Graphviz DOT, and PlantUML
- [x] **Custom CSS Themes & PDF Export** with clean pagination and print-safe diagrams

## Performance & Footprint Matrix

| Capability | Engine | Execution Mode | Typical Render Time |
| :--- | :--- | :--- | :--- |
| GFM Parser | \`marked\` v15 | Incremental AST | 2.4 ms |
| Syntax Highlight | \`highlight.js\` | On-demand tokenizing | 3.8 ms |
| Flow & Sequence | \`mermaid\` v11 | Client SVG | 18.0 ms |
| Directed Graphs | \`@viz-js/viz\` | Embedded WASM | 14.5 ms |
| UML Modeling | Built-in SVG Engine | Zero-network TS | 1.9 ms |

## Quick Extension Registration

\`\`\`typescript
import * as vscode from 'vscode';
import { MarkdownCustomEditorProvider } from './markdownCustomEditor';

export function activate(context: vscode.ExtensionContext): void {
  const provider = new MarkdownCustomEditorProvider(context);
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider('marklens.markdownEditor', provider, {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: true,
    })
  );
}
\`\`\`

## Extension Request Flow

\`\`\`mermaid
flowchart LR
  A[Click .md in Explorer] --> B{CustomEditor Priority}
  B -->|Default| C[Open Rendered Preview]
  C --> D[Toggle Split Button]
  D --> E[Source Editor Beside Preview]
  E -->|Live Edit| C
\`\`\`
`,
  },
  {
    id: 'architecture',
    name: 'ARCHITECTURE.md',
    folder: 'docs',
    updatedAt: 'Today, 09:18',
    content: `# System Architecture

ImpactFlow Markdown Toolkit separates the **VS Code Extension Host** from the **Sandboxed Webview Renderer** so typing stays responsive even on 2,000-line technical specifications.

## Component Topology (Graphviz DOT)

\`\`\`dot
digraph ImpactFlowMarkdownToolkitArchitecture {
  rankdir=LR;
  node [shape=box, style="rounded,filled", fillcolor="#f8fafc", color="#475569", fontname="Plus Jakarta Sans"];
  edge [color="#64748b", fontname="Plus Jakarta Sans", fontsize=10];

  Explorer [label="VS Code Explorer"];
  Host [label="Extension Host\\n(CustomTextEditorProvider)"];
  Webview [label="Sandboxed Webview\\n(GFM + Diagrams)"];
  Theme [label="CSS Theme Engine"];
  PDF [label="Print / PDF Pipeline"];

  Explorer -> Host [label="click *.md"];
  Host -> Webview [label="postMessage(doc)"];
  Theme -> Webview [label="inject CSS vars"];
  Webview -> PDF [label="export"];
}
\`\`\`

## Editor Synchronization Sequence (PlantUML)

\`\`\`plantuml
@startuml
title Bidirectional Document Sync
actor Engineer
participant "TextDocument" as Doc
participant "CustomEditorProvider" as Provider
participant "WebviewRenderer" as Webview

Engineer -> Doc : Edit Markdown line
Doc -> Provider : onDidChangeTextDocument
Provider -> Webview : postMessage({ text, theme })
Webview -> Webview : Compile GFM + Highlight + SVG
Webview --> Engineer : Updated Preview (< 25ms)
@enduml
\`\`\`

## Security & Content Isolation

1. Every rendered HTML fragment passes through **DOMPurify** before DOM attachment.
2. External \`@import\` directives in custom CSS are stripped in preview mode to preserve offline speed.
3. Diagrams compile locally inside the client runtime with zero third-party telemetry calls.
`,
  },
  {
    id: 'workflow-mmd',
    name: 'WORKFLOW.mmd',
    folder: 'specs',
    updatedAt: 'Today, 09:50',
    content: `flowchart TD
  Start([Click .md or .mmd File]) --> Detect{Extension Type}
  Detect -->|.md / .markdown| GFM[Compile GFM + Highlight + Diagrams]
  Detect -->|.mmd / .mermaid| MMD[Compile Direct Mermaid SVG]
  GFM --> Theme[Apply System or Custom CSS Theme]
  MMD --> Theme
  Theme --> Render[Display in VS Code Preview Pane]
`,
  },
  {
    id: 'diagrams-showcase',
    name: 'DIAGRAMS_SHOWCASE.md',
    folder: 'specs',
    updatedAt: 'Yesterday',
    content: `# Technical Modeling & Diagram Showcase

ImpactFlow Markdown Toolkit renders **Mermaid**, **Graphviz DOT**, and **PlantUML** fenced code blocks directly inside the reading surface.

## 1. Mermaid Sequence Diagram

\`\`\`mermaid
sequenceDiagram
  autonumber
  participant Author as Technical Writer
  participant Editor as VS Code Source
  participant Preview as ImpactFlow Markdown Toolkit Webview
  Author->>Editor: Save architecture.md
  Editor-->>Preview: Sync buffer diff
  Preview->>Preview: Render SVG diagrams
  Preview-->>Author: Crisp documentation view
\`\`\`

## 2. PlantUML Component Pipeline

\`\`\`plantuml
@startuml
title Diagram Compilation Pipeline
[Markdown Buffer] --> [Fence Extractor] : detect lang
[Fence Extractor] --> [Mermaid Engine] : mermaid
[Fence Extractor] --> [Viz WASM] : dot / graphviz
[Fence Extractor] --> [PlantUML SVG] : plantuml / puml
[Mermaid Engine] --> [Preview Pane] : SVG
[Viz WASM] --> [Preview Pane] : SVG
[PlantUML SVG] --> [Preview Pane] : SVG
@enduml
\`\`\`

## 3. Graphviz Dependency Graph

\`\`\`graphviz
digraph Dependencies {
  rankdir=TB;
  node [shape=box, style="rounded,filled", fillcolor="#eff6ff", color="#2563eb", fontname="Plus Jakarta Sans"];
  edge [color="#475569"];

  "marklens-core" -> "marked";
  "marklens-core" -> "highlight.js";
  "marklens-core" -> "dompurify";
  "marklens-diagrams" -> "mermaid";
  "marklens-diagrams" -> "@viz-js/viz";
  "marklens-diagrams" -> "plantuml-svg";
}
\`\`\`

## 4. PlantUML Class Model

\`\`\`plantuml
@startuml
title Custom Editor Provider Model
class MarkdownCustomEditorProvider {
  +viewType: string
  +resolveCustomTextEditor()
  +toggleSplitPreview()
  +exportPdf()
}
class ThemeRegistry {
  +activeThemeId: string
  +customCss: string
  +buildScopedCss()
}
MarkdownCustomEditorProvider --> ThemeRegistry : applies
@enduml
\`\`\`
`,
  },
  {
    id: 'api-reference',
    name: 'API_REFERENCE.md',
    folder: 'specs',
    updatedAt: 'Nov 28',
    content: `# Extension Configuration & Commands

Configure **ImpactFlow Markdown Toolkit** in user or workspace \`settings.json\`, or invoke commands from the VS Code Command Palette.

## Extension Manifest Contribution

\`\`\`json
{
  "contributes": {
    "customEditors": [
      {
        "viewType": "marklens.markdownEditor",
        "displayName": "ImpactFlow Markdown Toolkit Preview",
        "selector": [{ "filenamePattern": "*.md" }],
        "priority": "default"
      }
    ]
  }
}
\`\`\`

## Multi-Language Snippet Verification

### Rust Parser Hook

\`\`\`rust
pub fn is_diagram_fence(lang: &str) -> bool {
    matches!(lang.trim().to_lowercase().as_str(), "mermaid" | "dot" | "graphviz" | "plantuml" | "puml")
}
\`\`\`

### SQL Documentation Index Query

\`\`\`sql
SELECT file_path, heading_slug, updated_at
FROM workspace_docs
WHERE word_count > 150
ORDER BY updated_at DESC;
\`\`\`

### Shell Packaging Command

\`\`\`bash
npm install && npm run compile
npx @vscode/vsce package
\`\`\`
`,
  },
  {
    id: 'release-notes',
    name: 'RELEASE_NOTES.md',
    folder: 'changelog',
    updatedAt: 'Nov 24',
    content: `# Release Notes

## v1.0.0 — Preview-First Release

- **Default Click-to-Render**: Clicking any \`.md\` file opens ImpactFlow Markdown Toolkit Preview directly instead of raw text.
- **Side-by-Side Toggle**: Added editor title bar action and \`Ctrl+K V\` keybinding to open source beside preview.
- **5 Built-in CSS Themes**: GitHub Clean, Editorial Serif, Technical Dark, Solarized Paper, and Nordic Slate.
- **PDF & Standalone HTML Export**: Print-isolated A4 layout preserving diagrams and code highlighting.

### Upgrade Checklist

- [x] Verify \`customEditors\` priority is set to \`default\`
- [x] Confirm Mermaid, Graphviz DOT, and PlantUML render offline
- [ ] Publish \`.vsix\` bundle to internal extension registry
`,
  },
];
