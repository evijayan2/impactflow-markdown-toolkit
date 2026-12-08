import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import JSZip from 'jszip';
import {
  buildVsixUint8Array,
  EXTENSION_VERSION,
  generateCompiledCustomEditorJs,
  generateCompiledExtensionJs,
  generateExtensionFiles,
} from './extensionGenerator';

test('generateExtensionFiles configures *.md, *.mmd selectors, icon, license, system theme, and GitHub Actions Open VSX workflow', () => {
  const files = generateExtensionFiles({
    publisher: 'impactflowlabs',
    extensionName: 'impactflow-markdown-toolkit',
    displayName: 'ImpactFlow Markdown Toolkit',
    defaultTheme: 'system',
    customCss: '.marklens-preview { color: #111; }',
    defaultOpenBehavior: 'preview',
  });

  const pkgFile = files.find((f) => f.path === 'extension/package.json');
  assert.ok(pkgFile);
  const pkg = JSON.parse(pkgFile.content);
  assert.equal(pkg.version, EXTENSION_VERSION);
  assert.equal(pkg.publisher, 'impactflowlabs');
  assert.equal(pkg.name, 'impactflow-markdown-toolkit');
  assert.equal(pkg.displayName, 'ImpactFlow Markdown Toolkit');
  assert.equal(pkg.contributes.customEditors[0].priority, 'default');
  assert.equal(pkg.contributes.configuration.properties['marklens.openInPreviewByDefault'].default, true);
  assert.ok(pkg.activationEvents.includes('onStartupFinished'));
  assert.ok(pkg.activationEvents.includes('onLanguage:markdown'));
  assert.equal(pkg.icon, 'media/icon.png');
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.contributes.configuration.properties['marklens.defaultTheme'].default, 'system');

  const patterns = pkg.contributes.customEditors[0].selector.map((s: { filenamePattern: string }) => s.filenamePattern);
  assert.ok(patterns.includes('*.md'));
  assert.ok(patterns.includes('*.mmd'));
  assert.ok(patterns.includes('*.mermaid'));

  const workflow = files.find((f) => f.path === '.github/workflows/publish-extension.yml');
  assert.ok(workflow);
  assert.ok(workflow.content.includes('npx ovsx publish'));
  assert.ok(workflow.content.includes('release/'));
});

test('generateExtensionFiles sets option priority when source-first behavior is chosen', () => {
  const files = generateExtensionFiles({
    publisher: 'impactflowlabs',
    extensionName: 'impactflow-markdown-toolkit',
    displayName: 'ImpactFlow Markdown Toolkit',
    defaultTheme: 'technical-dark',
    customCss: '',
    defaultOpenBehavior: 'source',
  });

  const pkgFile = files.find((f) => f.path === 'extension/package.json');
  assert.ok(pkgFile);
  const pkg = JSON.parse(pkgFile.content);
  assert.equal(pkg.contributes.customEditors[0].priority, 'option');
  assert.equal(pkg.contributes.configuration.properties['marklens.openInPreviewByDefault'].default, false);
});

test('compiled extension host CommonJS files have valid syntax and headerless webview', () => {
  const extJs = generateCompiledExtensionJs();
  const editorJs = generateCompiledCustomEditorJs({
    publisher: 'impactflowlabs',
    extensionName: 'impactflow-markdown-toolkit',
    displayName: 'ImpactFlow Markdown Toolkit',
    defaultTheme: 'system',
    customCss: '.marklens-preview { font-size: 16px; }',
    defaultOpenBehavior: 'preview',
  });

  assert.doesNotThrow(() => new vm.Script(extJs));
  assert.doesNotThrow(() => new vm.Script(editorJs));
  assert.ok(extJs.includes('syncPreviewEditorAssociations'));
  assert.ok(extJs.includes('ensureEditorOpensInPreview'));
  assert.ok(extJs.includes('editorAssociations'));
  assert.ok(editorJs.includes('allowRawSource'));
  assert.equal(editorJs.includes('ml-toolbar'), false);
  assert.equal(editorJs.includes('ml-split-btn'), false);
  assert.equal(editorJs.includes('ml-pdf-btn'), false);
  assert.equal(editorJs.includes('Markdown Preview'), false);
  assert.equal(editorJs.includes('Toggle Split Editor'), false);
  assert.equal(editorJs.includes('Export PDF'), false);
});

test('buildVsixUint8Array produces a valid OPC .vsix archive with icon, manifest, and headerless bundled webview', async () => {
  const webviewBundle = fs.readFileSync('public/vsix/webview.bundle.js', 'utf8');
  assert.equal(webviewBundle.includes('Toggle Split Editor'), false);
  assert.equal(webviewBundle.includes('Markdown Preview'), false);
  assert.equal(webviewBundle.includes('Export PDF'), false);

  const iconBytes = new Uint8Array(fs.readFileSync('public/vsix/icon.png'));
  const bytes = await buildVsixUint8Array(
    {
      publisher: 'impactflowlabs',
      extensionName: 'impactflow-markdown-toolkit',
      displayName: 'ImpactFlow Markdown Toolkit',
      defaultTheme: 'system',
      customCss: '.marklens-preview { color: #222; }',
      defaultOpenBehavior: 'preview',
    },
    webviewBundle,
    iconBytes
  );

  const archive = await JSZip.loadAsync(bytes);
  assert.ok(archive.file('[Content_Types].xml'));
  assert.ok(archive.file('extension.vsixmanifest'));
  assert.ok(archive.file('extension/package.json'));
  assert.ok(archive.file('extension/out/extension.js'));
  assert.ok(archive.file('extension/out/markdownCustomEditor.js'));
  assert.ok(archive.file('extension/media/preview.css'));
  assert.ok(archive.file('extension/media/webview.js'));
  assert.ok(archive.file('extension/media/icon.png'));

  const manifestXml = await archive.file('extension.vsixmanifest')!.async('string');
  assert.ok(manifestXml.includes('<Icon>extension/media/icon.png</Icon>'));
  assert.ok(manifestXml.includes(`Version="${EXTENSION_VERSION}"`));
  assert.ok(manifestXml.includes('Id="impactflow-markdown-toolkit"'));
});

test('compiled extension host redirects .md/.mmd (file and vscode-remote) to preview and syncs workspace/global editorAssociations', async () => {
  const os = await import('node:os');
  const path = await import('node:path');
  const { createRequire } = await import('node:module');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'marklens-host-test-'));
  const extJs = generateCompiledExtensionJs();
  const editorJs = generateCompiledCustomEditorJs({
    publisher: 'impactflowlabs',
    extensionName: 'impactflow-markdown-toolkit',
    displayName: 'ImpactFlow Markdown Toolkit',
    defaultTheme: 'system',
    customCss: '',
    defaultOpenBehavior: 'preview',
  });
  fs.writeFileSync(path.join(tmpDir, 'extension.js'), extJs, 'utf8');
  fs.writeFileSync(path.join(tmpDir, 'markdownCustomEditor.js'), editorJs, 'utf8');

  class TabInputText {
    constructor(public uri: { scheme: string; path: string; fsPath: string; toString: () => string }) {}
  }
  class TabInputCustom {
    constructor(
      public uri: { scheme: string; path: string; fsPath: string; toString: () => string },
      public viewType: string
    ) {}
  }

  const executedCommands: Array<{ cmd: string; args: unknown[] }> = [];
  const configUpdates: Array<{ section: string; key: string; val: unknown; target: number }> = [];
  let activeEditorListener: ((ed: unknown) => void) | undefined;
  let tabsListener: ((e: { opened: unknown[]; closed: unknown[]; changed: unknown[] }) => void) | undefined;
  let registeredProvider: { resolveCustomTextEditor: Function } | undefined;

  const makeUri = (scheme: string, p: string) => ({
    scheme,
    path: p,
    fsPath: p,
    toString: () => `${scheme}://${p}`,
    with: (opts: { path?: string }) => makeUri(scheme, opts.path ?? p),
  });

  const mdUri = makeUri('file', '/repo/README.md');
  const mmdUri = makeUri('vscode-remote', '/wsl/WORKFLOW.mmd');
  const gitUri = makeUri('git', '/repo/README.md');

  const groupTabs: Array<{ input: unknown; isActive: boolean; isDirty: boolean }> = [
    { input: new TabInputText(mdUri), isActive: true, isDirty: false },
  ];

  const mockVscode = {
    Uri: {
      file: (p: string) => makeUri('file', p),
      parse: (s: string) => {
        const idx = s.indexOf('://');
        return idx >= 0 ? makeUri(s.slice(0, idx), s.slice(idx + 3)) : makeUri('file', s);
      },
      joinPath: (base: { path: string }, ...parts: string[]) => makeUri('file', path.join(base.path, ...parts)),
    },
    ViewColumn: { Active: -1, Beside: -2, One: 1 },
    ConfigurationTarget: { Global: 1, Workspace: 2 },
    TabInputText,
    TabInputCustom,
    workspace: {
      workspaceFolders: [{ uri: makeUri('file', '/repo') }],
      getWorkspaceFolder: () => ({ uri: makeUri('file', '/repo') }),
      getConfiguration: (section: string) => ({
        get: (key: string, defVal?: unknown) => {
          if (section === 'marklens' && key === 'openInPreviewByDefault') return true;
          if (section === 'workbench' && key === 'editorAssociations') return { '*.md': 'default' };
          return defVal;
        },
        inspect: (key: string) => {
          if (section === 'workbench' && key === 'editorAssociations') {
            return { globalValue: {}, workspaceValue: { '*.md': 'default' } };
          }
          return undefined;
        },
        update: async (key: string, val: unknown, target: number) => {
          configUpdates.push({ section, key, val, target });
        },
      }),
      onDidChangeTextDocument: () => ({ dispose: () => {} }),
      onDidCloseTextDocument: () => ({ dispose: () => {} }),
      onDidChangeConfiguration: () => ({ dispose: () => {} }),
      openTextDocument: async (uri: unknown) => ({ uri }),
    },
    window: {
      activeTextEditor: undefined,
      registerCustomEditorProvider: (_viewType: string, prov: { resolveCustomTextEditor: Function }) => {
        registeredProvider = prov;
        return { dispose: () => {} };
      },
      onDidChangeActiveTextEditor: (fn: (ed: unknown) => void) => {
        activeEditorListener = fn;
        return { dispose: () => {} };
      },
      showTextDocument: async (uri: { scheme: string; path: string; fsPath: string; toString: () => string }) => {
        groupTabs.forEach((t) => { t.isActive = false; });
        groupTabs.push({ input: new TabInputText(uri), isActive: true, isDirty: false });
        return {};
      },
      showInformationMessage: () => {},
      showWarningMessage: () => {},
      tabGroups: {
        all: [{ tabs: groupTabs }],
        activeTabGroup: {
          get activeTab() {
            return groupTabs.find((t) => t.isActive);
          },
        },
        onDidChangeTabs: (fn: (e: { opened: unknown[]; closed: unknown[]; changed: unknown[] }) => void) => {
          tabsListener = fn;
          return { dispose: () => {} };
        },
        close: async (tab: { input: unknown; isActive: boolean; isDirty: boolean }) => {
          const idx = groupTabs.indexOf(tab);
          if (idx >= 0) groupTabs.splice(idx, 1);
        },
      },
    },
    commands: {
      registered: new Map<string, (...args: unknown[]) => Promise<unknown>>(),
      registerCommand: (cmd: string, fn: (...args: unknown[]) => Promise<unknown>) => {
        mockVscode.commands.registered.set(cmd, fn);
        return { dispose: () => {} };
      },
      executeCommand: async (cmd: string, ...args: unknown[]) => {
        executedCommands.push({ cmd, args });
        if (cmd === 'vscode.openWith') {
          const [uri, viewType] = args as [{ scheme: string; path: string; fsPath: string; toString: () => string }, string];
          groupTabs.forEach((t) => { t.isActive = false; });
          groupTabs.push({ input: new TabInputCustom(uri, viewType), isActive: true, isDirty: false });
          if (registeredProvider) {
            await registeredProvider.resolveCustomTextEditor(
              { uri, fileName: uri.fsPath, getText: () => '# Test' },
              {
                active: true,
                webview: { options: {}, html: '', postMessage: () => {}, onDidReceiveMessage: () => ({ dispose: () => {} }), asWebviewUri: (u: unknown) => u, cspSource: 'vscode-webview:' },
                onDidChangeViewState: () => ({ dispose: () => {} }),
                onDidDispose: () => ({ dispose: () => {} }),
              },
              {}
            );
          }
        }
      },
    },
  };

  const req = createRequire(import.meta.url);
  const Module = req('node:module');
  const origLoad = Module._load;
  Module._load = function (request: string, parent: unknown, isMain: boolean) {
    if (request === 'vscode') return mockVscode;
    return origLoad.call(this, request, parent, isMain);
  };

  try {
    const extMod = req(path.join(tmpDir, 'extension.js'));
    const subscriptions: Array<{ dispose: () => void }> = [];
    extMod.activate({
      extensionUri: makeUri('file', tmpDir),
      subscriptions,
    });

    assert.ok(registeredProvider, 'custom editor provider should register synchronously on activate');
    await new Promise((r) => setTimeout(r, 90));

    // Verify Global + Workspace editorAssociations synced
    const globalSync = configUpdates.find((u) => u.key === 'editorAssociations' && u.target === 1);
    const wsSync = configUpdates.find((u) => u.key === 'editorAssociations' && u.target === 2);
    assert.ok(globalSync);
    assert.equal((globalSync!.val as Record<string, string>)['*.mmd'], 'marklens.markdownEditor');
    assert.ok(wsSync);
    assert.equal((wsSync!.val as Record<string, string>)['*.md'], 'marklens.markdownEditor');

    // Startup active TabInputText for mdUri should have redirected & closed raw TabInputText
    assert.ok(executedCommands.some((c) => c.cmd === 'vscode.openWith' && String(c.args[0]) === 'file:///repo/README.md'));
    assert.equal(groupTabs.some((t) => t.input instanceof TabInputText && String((t.input as TabInputText).uri) === 'file:///repo/README.md'), false);

    // Git scheme must NEVER redirect
    activeEditorListener!({ document: { uri: gitUri, fileName: '/repo/README.md', isDirty: false }, viewColumn: 1 });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(executedCommands.some((c) => String(c.args[0]) === 'git:///repo/README.md'), false);

    // Remote-WSL .mmd URI must redirect even if dirty
    groupTabs.forEach((t) => { t.isActive = false; });
    groupTabs.push({ input: new TabInputText(mmdUri), isActive: true, isDirty: true });
    activeEditorListener!({ document: { uri: mmdUri, fileName: '/wsl/WORKFLOW.mmd', isDirty: true }, viewColumn: 1 });
    await new Promise((r) => setTimeout(r, 70));
    assert.ok(executedCommands.some((c) => c.cmd === 'vscode.openWith' && String(c.args[0]) === 'vscode-remote:///wsl/WORKFLOW.mmd'));

    // Explicitly opening Raw Source keeps text tab without fighting, and closing clears allowlist
    const openSourceFn = mockVscode.commands.registered.get('marklens.openSourceEditor');
    assert.ok(openSourceFn);
    await openSourceFn!();
    const countBefore = executedCommands.length;
    activeEditorListener!({ document: { uri: mmdUri, fileName: '/wsl/WORKFLOW.mmd', isDirty: false }, viewColumn: 1 });
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(executedCommands.length, countBefore);

    // Close text tab & switch back to opening mmdUri as text -> must redirect back to preview
    for (let i = groupTabs.length - 1; i >= 0; i--) {
      if (groupTabs[i].input instanceof TabInputText && String((groupTabs[i].input as TabInputText).uri) === 'vscode-remote:///wsl/WORKFLOW.mmd') {
        groupTabs.splice(i, 1);
      } else {
        groupTabs[i].isActive = false;
      }
    }
    tabsListener!({ opened: [], changed: [], closed: [{ input: new TabInputText(mmdUri), isActive: false, isDirty: false }] });
    groupTabs.push({ input: new TabInputText(mmdUri), isActive: true, isDirty: false });
    activeEditorListener!({ document: { uri: mmdUri, fileName: '/wsl/WORKFLOW.mmd', isDirty: false }, viewColumn: 1 });
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(executedCommands.length, countBefore + 1);
  } finally {
    Module._load = origLoad;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
