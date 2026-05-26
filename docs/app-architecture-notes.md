# App Architecture Notes

## References Checked

- Electron Process Model: https://www.electronjs.org/docs/latest/tutorial/process-model
- Electron Security: https://www.electronjs.org/docs/latest/tutorial/security
- VS Code source organization: https://github.com/microsoft/vscode/wiki/source-code-organization
- GitHub Desktop repository: https://github.com/desktop/desktop

## Decisions Applied

- Keep Electron native capabilities in `app/main.js` and expose only narrow APIs through `app/preload.js`.
- Keep resume operations behind the local HTTP service in `ui/server.js`, so the renderer calls stable JSON APIs instead of touching the filesystem.
- Serve generated preview PDFs from `dist/` with workspace path checks.
- Reuse the real `scripts/build.ps1` LaTeX build for preview generation instead of maintaining a separate approximate renderer.
- Debounce editor changes before preview generation to avoid overlapping LaTeX builds.
- Summarize LaTeX build logs in the UI so routine preview refreshes do not flood the workflow panel.

## Final Check Focus

- Local template import copies nested assets and creates standalone template metadata.
- Content-mode resumes can edit text, photo path, page limit, preview, and build.
- Standalone imported templates compile from their own template directory so relative images and `\input{...}` paths work.
- Electron packaging keeps `contextIsolation` enabled and uses preload IPC for file dialogs and opening output folders.
