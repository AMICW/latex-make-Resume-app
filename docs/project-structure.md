# Project Structure

This project is organized as a desktop resume studio plus a LaTeX workspace. Keep the top-level directories stable because the Electron app, UI server, package builder, and tests all reference them directly.

## Canonical Source Layout

```text
.
|-- app/                  # Electron main process, preload bridge, and app icons
|-- assets/               # Shared assets used by default content-mode resumes
|-- docs/                 # Project documentation and README media
|-- examples/             # Small third-party templates used to verify imports
|-- resumes/              # Resume instances and editable content
|-- scripts/              # PowerShell build/import/package/maintenance commands
|-- templates/            # Reusable LaTeX templates and sample content
|-- tests/                # Structure checks for repository invariants
|-- ui/                   # Local HTTP API, static UI, and client-side app logic
`-- versions/             # Legacy entry points for older direct-LaTeX builds
```

## Compatibility Layout

These directories are kept for compatibility with earlier versions and should not receive new primary features unless needed for legacy builds:

- `content/`
- `tex/`
- `versions/`

New work should prefer `templates/` plus `resumes/`.

## Generated Or Local-Only Layout

These directories are generated locally and ignored by Git:

- `build/`
- `tmp/`
- `.cache/`
- `node_modules/`
- `release/`
- `test-results/`
- `playwright-report/`

`dist/` is intentionally tracked for deliverable PDF examples. Review it before publishing a public repository.

## Runtime Boundaries

- `app/main.js`: Electron lifecycle, local workspace setup, native dialogs, shell integration.
- `app/preload.js`: narrow IPC bridge exposed to the renderer.
- `ui/server.js`: local JSON API, static file server, build/preview orchestration.
- `ui/app.js`: renderer UI state, editor flow, template import forms, preview updates.
- `scripts/build.ps1`: authoritative PDF build path for both normal builds and live preview.

## Privacy Boundary

The repository currently contains real resume examples and PDFs. Before publishing publicly, review:

- `assets/photo.png`
- `resumes/*/content/zh/header.tex`
- `resumes/*/resume.json`
- `dist/*.pdf`

Use `docs/github-release-checklist.md` as the public-release checklist.
