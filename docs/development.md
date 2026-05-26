# Development Guide

## Daily Commands

```powershell
npm install
npm test
npm run check
npm run doctor
```

Start the local web UI:

```powershell
.\scripts\start-ui.ps1
```

Start the Electron app:

```powershell
.\scripts\start-app.ps1
```

Build a resume:

```powershell
.\scripts\build.ps1 -Resume michengwen-transport
```

Package the app:

```powershell
.\scripts\package-app.ps1 -SkipInstall -Mode pack
.\scripts\package-app.ps1 -SkipInstall -Mode dist
```

## Maintenance

Clean local generated files:

```powershell
.\scripts\clean.ps1
```

Also remove installer outputs:

```powershell
.\scripts\clean.ps1 -IncludeRelease
```

Also remove deliverable PDFs:

```powershell
.\scripts\clean.ps1 -IncludeDist
```

## Expected Warnings

- MiKTeX may warn that it cannot write user-level log files under `AppData`. This does not block PDF generation when `scripts/build.ps1` exits successfully.
- Some resume content can trigger LaTeX `Overfull \hbox` warnings. Treat them as layout polish issues unless the PDF output is broken.

## Verification Matrix

| Area | Command |
| --- | --- |
| Repository structure | `.\scripts\test.ps1` |
| npm test alias | `npm test` |
| Environment | `npm run doctor` |
| JavaScript syntax | `npm run check` |
| Content-mode resume | `.\scripts\build.ps1 -Resume michengwen-transport` |
| Standalone imported template | `.\scripts\build.ps1 -Resume imported-simple-demo` |
| Electron package directory | `.\scripts\package-app.ps1 -SkipInstall -Mode pack` |
| Windows installer | `.\scripts\package-app.ps1 -SkipInstall -Mode dist` |
