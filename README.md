
# ImpactFlow Markdown Toolkit

A workbench for building and previewing a VS Code Markdown extension, including themes, diagrams, and VSIX packaging.

## Run locally

**Prerequisite:** Node.js

1. Install dependencies:
   ```sh
   npm install
   ```
2. Start the app:
   ```sh
   npm run dev
   ```

## Build the VSIX

Build the app and package the extension:

```sh
npm run build
npm run package:extension
```

The VSIX is written to `release/impactflow-markdown-toolkit-<version>.vsix`.

## Publish to Open VSX

The GitHub Actions workflow builds the VSIX and creates a GitHub Release, then publishes the package to Open VSX. Publishing requires both:

- An Open VSX publisher namespace that you own or have permission to publish under. The package publisher is currently `impactflowlabs`, configured in `scripts/package-extension.ts` and `src/App.tsx`. If your Open VSX namespace differs, update both values to match it.
- A GitHub Actions repository secret named `OPEN_VSX_TOKEN` containing a token with publish rights for that namespace.


The workflow runs on `v*` tags or via **workflow_dispatch**. Manual runs require a release tag in `vMAJOR.MINOR.PATCH` format; use a tag that matches the extension version.
