import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';
import { buildVsixUint8Array, EXTENSION_VERSION } from '../src/utils/extensionGenerator';

const root = process.cwd();
const config = {
  publisher: 'impactflowlabs',
  extensionName: 'impactflow-markdown-toolkit',
  displayName: 'ImpactFlow Markdown Toolkit',
  defaultTheme: 'system',
  customCss: '',
  defaultOpenBehavior: 'preview' as const,
};

const [{ outputFiles }, icon] = await Promise.all([
  build({
    entryPoints: [path.join(root, 'src', 'extension-runtime', 'webviewEntry.ts')],
    outfile: path.join(root, 'webview.bundle.js'),
    bundle: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    write: false,
  }),
  readFile(path.join(root, 'public', 'vsix', 'icon.png')),
]);
const webviewBundle = outputFiles[0]?.text;
if (!webviewBundle) {
  throw new Error('Failed to bundle the VS Code webview runtime');
}
const vsix = await buildVsixUint8Array(config, webviewBundle, icon);

const releaseDirectory = path.join(root, 'release');
await mkdir(releaseDirectory, { recursive: true });
const outputPath = path.join(releaseDirectory, `${config.extensionName}-${EXTENSION_VERSION}.vsix`);
await writeFile(outputPath, vsix);
console.log(`Created ${path.relative(root, outputPath)}`);
