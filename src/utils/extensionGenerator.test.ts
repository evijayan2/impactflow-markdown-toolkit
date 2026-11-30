import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import JSZip from 'jszip';
import {
  buildVsixUint8Array,
  generateCompiledCustomEditorJs,
  generateCompiledExtensionJs,
  generateExtensionFiles,
} from './extensionGenerator';

test('generateExtensionFiles configures default custom editor priority when preview-first is active', () => {
  const files = generateExtensionFiles({
    publisher: 'marklens',
    extensionName: 'marklens-markdown-preview',
    displayName: 'MarkLens',
    defaultTheme: 'github-clean',
    customCss: '.marklens-preview { color: #111; }',
    defaultOpenBehavior: 'preview',
  });

  const pkgFile = files.find((f) => f.path === 'extension/package.json');
  assert.ok(pkgFile);
  const pkg = JSON.parse(pkgFile.content);
  assert.equal(pkg.contributes.customEditors[0].priority, 'default');
  assert.equal(pkg.contributes.customEditors[0].viewType, 'marklens.markdownEditor');
  assert.ok(pkg.contributes.commands.some((c: { command: string }) => c.command === 'marklens.toggleSplitEditor'));
  assert.ok(pkg.contributes.commands.some((c: { command: string }) => c.command === 'marklens.exportPdf'));
});

test('generateExtensionFiles sets option priority when source-first behavior is chosen', () => {
  const files = generateExtensionFiles({
    publisher: 'marklens',
    extensionName: 'marklens-markdown-preview',
    displayName: 'MarkLens',
    defaultTheme: 'technical-dark',
    customCss: '',
    defaultOpenBehavior: 'source',
  });

  const pkgFile = files.find((f) => f.path === 'extension/package.json');
  assert.ok(pkgFile);
  const pkg = JSON.parse(pkgFile.content);
  assert.equal(pkg.contributes.customEditors[0].priority, 'option');
});

test('compiled extension host CommonJS files have valid JavaScript syntax', () => {
  const extJs = generateCompiledExtensionJs();
  const editorJs = generateCompiledCustomEditorJs({
    publisher: 'marklens',
    extensionName: 'marklens-markdown-preview',
    displayName: 'MarkLens',
    defaultTheme: 'github-clean',
    customCss: '.marklens-preview { font-size: 16px; }',
    defaultOpenBehavior: 'preview',
  });

  assert.doesNotThrow(() => new vm.Script(extJs));
  assert.doesNotThrow(() => new vm.Script(editorJs));
});

test('buildVsixUint8Array produces a valid OPC .vsix archive with manifest and bundled webview', async () => {
  const webviewBundle = fs.readFileSync('public/vsix/webview.bundle.js', 'utf8');
  const bytes = await buildVsixUint8Array(
    {
      publisher: 'marklens',
      extensionName: 'marklens-markdown-preview',
      displayName: 'MarkLens',
      defaultTheme: 'editorial-serif',
      customCss: '.marklens-preview { color: #222; }',
      defaultOpenBehavior: 'preview',
    },
    webviewBundle
  );

  const archive = await JSZip.loadAsync(bytes);
  assert.ok(archive.file('[Content_Types].xml'));
  assert.ok(archive.file('extension.vsixmanifest'));
  assert.ok(archive.file('extension/package.json'));
  assert.ok(archive.file('extension/out/extension.js'));
  assert.ok(archive.file('extension/out/markdownCustomEditor.js'));
  assert.ok(archive.file('extension/media/preview.css'));
  assert.ok(archive.file('extension/media/webview.js'));

  const manifestXml = await archive.file('extension.vsixmanifest')!.async('string');
  assert.ok(manifestXml.includes('Id="marklens-markdown-preview"'));
  assert.ok(manifestXml.includes('Path="extension/package.json"'));
  assert.ok(manifestXml.includes('Microsoft.VisualStudio.Code'));

  const css = await archive.file('extension/media/preview.css')!.async('string');
  assert.ok(css.includes('.marklens-preview { color: #222; }'));
});
