import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compileDocument,
  compileMarkdown,
  computeDocumentStats,
  extractHeadings,
  isMermaidFilename,
  normalizeDiagramLanguage,
  slugifyHeading,
} from './markdownEngine';

test('isMermaidFilename detects .mmd and .mermaid extensions', () => {
  assert.equal(isMermaidFilename('WORKFLOW.mmd'), true);
  assert.equal(isMermaidFilename('diagram.MERMAID'), true);
  assert.equal(isMermaidFilename('README.md'), false);
});

test('compileDocument compiles standalone .mmd files directly as Mermaid diagrams', () => {
  const res = compileDocument('flowchart LR\n  A --> B', 'WORKFLOW.mmd');
  assert.equal(res.diagrams.length, 1);
  assert.equal(res.diagrams[0].language, 'mermaid');
  assert.equal(res.diagrams[0].code, 'flowchart LR\n  A --> B');
  assert.equal(res.stats.diagrams, 1);
});

test('normalizeDiagramLanguage maps mermaid, graphviz, and plantuml aliases', () => {
  assert.equal(normalizeDiagramLanguage('mermaid'), 'mermaid');
  assert.equal(normalizeDiagramLanguage('dot'), 'graphviz');
  assert.equal(normalizeDiagramLanguage('graphviz'), 'graphviz');
  assert.equal(normalizeDiagramLanguage('plantuml'), 'plantuml');
  assert.equal(normalizeDiagramLanguage('puml'), 'plantuml');
  assert.equal(normalizeDiagramLanguage('typescript'), null);
});

test('extractHeadings ignores code fences and deduplicates slugs', () => {
  const md = `# Overview
\`\`\`bash
# Not a heading
\`\`\`
## Overview
### Details & Notes`;

  const headings = extractHeadings(md);
  assert.equal(headings.length, 3);
  assert.deepEqual(headings[0], { id: 'overview', level: 1, text: 'Overview' });
  assert.deepEqual(headings[1], { id: 'overview-1', level: 2, text: 'Overview' });
  assert.equal(headings[2].id, 'details-notes');
  assert.equal(slugifyHeading('API v2.0 / Auth'), 'api-v20-auth');
});

test('compileMarkdown renders GFM tables, tasks, highlighted code, and extracts diagrams', () => {
  const md = `# Spec & Design
- [x] Done task
- [ ] Open task

| Key | Val |
| --- | --- |
| A | 1 |

\`\`\`typescript
const x: number = 42;
\`\`\`

\`\`\`mermaid
flowchart LR
  A --> B
\`\`\`

\`\`\`dot
digraph G { A -> B; }
\`\`\`

\`\`\`plantuml
@startuml
A -> B : hello
@enduml
\`\`\`
`;

  const res = compileMarkdown(md);
  assert.ok(res.html.includes('<table>'));
  assert.ok(res.html.includes('task-list-item'));
  assert.equal((res.html.match(/type="checkbox"/g) ?? []).length, 2);
  assert.equal(res.headings[0].text, 'Spec & Design');
  assert.ok(res.html.includes('hljs-keyword'));
  assert.equal(res.diagrams.length, 3);
  assert.equal(res.diagrams[0].language, 'mermaid');
  assert.equal(res.diagrams[1].language, 'graphviz');
  assert.equal(res.diagrams[2].language, 'plantuml');

  const stats = computeDocumentStats(md);
  assert.equal(stats.codeBlocks, 1);
  assert.equal(stats.diagrams, 3);
  assert.equal(stats.headings, 1);
});
