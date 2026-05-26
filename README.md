# LaTeX Resume Studio

<p align="center">
  <img src="app/assets/icon.png" width="84" height="84" alt="LaTeX Resume Studio icon">
</p>

<h3 align="center">A desktop-first LaTeX resume workspace for importing templates, editing content, previewing PDFs, and packaging Windows apps.</h3>

<p align="center">
  <a href="#中文">中文</a> ·
  <a href="#english">English</a> ·
  <a href="docs/github-release-checklist.md">GitHub release checklist</a>
</p>

<p align="center">
  <img alt="Windows" src="https://img.shields.io/badge/Windows-10%2F11-0078D4?logo=windows&logoColor=white">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-42-47848F?logo=electron&logoColor=white">
  <img alt="XeLaTeX" src="https://img.shields.io/badge/XeLaTeX-required-008080">
  <img alt="Status" src="https://img.shields.io/badge/status-pre--release-f59e0b">
</p>

![Workbench preview](docs/images/readme/workbench-preview.png)

---

## 中文

**LaTeX Resume Studio** 是一个面向中文简历制作的本地桌面工作台。它把 LaTeX 模板、简历内容、照片资源、实时 PDF 预览和 Windows 安装包封装放在同一个项目里，适合维护多版本中文简历，也适合导入第三方 LaTeX 模板后快速生成可投递 PDF。

### 核心能力

- **模板库**：用 `templates/` 管理可复用 LaTeX 模板。
- **简历实例**：用 `resumes/` 管理不同岗位、不同投递版本的内容。
- **第三方导入**：支持本地目录、单个 `.tex` 文件，以及 GitHub 仓库导入。
- **资源适配**：standalone 模板会在自己的模板目录中编译，常见相对图片路径和 `\input{...}` 能正常工作。
- **实时预览**：编辑文字、照片或页数后，自动保存并使用真实 XeLaTeX 构建结果刷新 PDF 预览。
- **桌面 App**：Electron 外壳提供文件选择、输出目录打开、工作区隔离和 Windows 安装包。

![Workflow](docs/images/readme/workflow.svg)

### 界面示例

| 模板预览 | 工作台与实时 PDF 预览 |
| --- | --- |
| ![Classic Blue template](templates/classic-blue/preview.svg) | ![Workbench preview](docs/images/readme/workbench-preview.png) |
| ![Starter Blue template](templates/starter-blue/preview.svg) | 导入模板、创建简历、编辑内容和预览 PDF 都在同一界面完成。 |

### 项目结构

```text
.
├─ app/                  # Electron main/preload and app icon
├─ assets/               # Shared images, including the default photo
├─ content/              # Legacy shared content fragments
├─ dist/                 # Deliverable PDFs
├─ docs/                 # GitHub notes, release checklist, README images
├─ examples/             # Import smoke-test templates
├─ resumes/              # Resume instances and editable content
├─ scripts/              # Build, import, package, and sync scripts
├─ templates/            # Reusable LaTeX templates
├─ tests/                # Project and app structure checks
├─ tex/                  # Legacy shared LaTeX helpers
├─ ui/                   # Local web UI and API server
└─ versions/             # Legacy version entry points
```

### 快速开始

环境要求：

- Windows 10/11
- Node.js
- MiKTeX 或 TeX Live，并确保 `xelatex` 在 `PATH` 中
- PowerShell

```powershell
npm install
.\scripts\start-ui.ps1
```

默认打开：

```text
http://127.0.0.1:8765/
```

直接构建一份简历：

```powershell
.\scripts\build.ps1 -Resume michengwen-transport
```

输出文件：

```text
dist/resume-michengwen-transport.pdf
```

### 桌面 App

开发模式：

```powershell
.\scripts\start-app.ps1
```

打包未安装目录：

```powershell
.\scripts\package-app.ps1 -Mode pack
```

生成 Windows 安装包：

```powershell
.\scripts\package-app.ps1 -Mode dist
```

输出目录：

```text
release/win-unpacked/
release/LaTeX Resume Studio-0.2.0-Setup.exe
```

### 导入第三方模板

导入本地目录：

```powershell
.\scripts\import-template.ps1 -Source "D:\templates\awesome-resume" -Id awesome-resume -Name "Awesome Resume"
```

导入单个 `.tex` 文件：

```powershell
.\scripts\import-template.ps1 -Source "D:\templates\resume.tex" -Id third-party-simple -Name "Third Party Simple"
```

从 GitHub 仓库导入：

```powershell
.\scripts\import-github-template.ps1 -Repository "https://github.com/owner/repo" -Id github-template -Name "GitHub Template"
```

仓库内模板不在根目录时：

```powershell
.\scripts\import-github-template.ps1 -Repository "https://github.com/owner/repo" -Id github-template -Name "GitHub Template" -Subdirectory "templates/resume"
```

### 创建和编辑简历

```powershell
.\scripts\new-resume.ps1 -Id campus-application -Title "张三 - 校招简历" -Template classic-blue
.\scripts\build.ps1 -Resume campus-application
```

App 内编辑流程：

1. 选择或导入模板。
2. 新建简历实例。
3. 编辑照片路径、页数上限和各个 `.tex` 内容片段。
4. 自动刷新 PDF 预览。
5. 构建可投递 PDF。

### 架构

![Architecture](docs/images/readme/architecture.svg)

设计参考和取舍见 [docs/app-architecture-notes.md](docs/app-architecture-notes.md)。

### 测试

```powershell
.\scripts\test.ps1
npm run check
npm audit --omit=dev
```

常用完整验证：

```powershell
.\scripts\build.ps1 -Resume michengwen-transport
.\scripts\build.ps1 -Resume imported-simple-demo
.\scripts\package-app.ps1 -SkipInstall -Mode pack
```

### GitHub 发布前提醒

这个仓库目前包含真实简历内容和照片示例。公开上传前请先阅读 [GitHub release checklist](docs/github-release-checklist.md)，确认是否需要替换姓名、电话、邮箱、照片和 PDF 成品。

---

## English

**LaTeX Resume Studio** is a local desktop workspace for building LaTeX resumes. It organizes templates, resume instances, photos, live PDF preview, and Windows packaging into one project.

### Highlights

- **Template library**: reusable templates live under `templates/`.
- **Resume instances**: each resume version lives under `resumes/`.
- **Third-party imports**: import local folders, single `.tex` files, or GitHub repositories.
- **Asset-friendly builds**: standalone templates compile inside their own template directory, so relative images and `\input{...}` paths work.
- **Live PDF preview**: editor changes are saved and rendered through the real XeLaTeX output.
- **Desktop packaging**: Electron provides native file dialogs, output-folder opening, workspace isolation, and Windows installers.

### Install And Run

Requirements:

- Windows 10/11
- Node.js
- MiKTeX or TeX Live with `xelatex` on `PATH`
- PowerShell

```powershell
npm install
.\scripts\start-ui.ps1
```

Build a resume:

```powershell
.\scripts\build.ps1 -Resume michengwen-transport
```

Package the desktop app:

```powershell
.\scripts\package-app.ps1 -Mode dist
```

### Import Templates

```powershell
.\scripts\import-template.ps1 -Source "D:\templates\awesome-resume" -Id awesome-resume -Name "Awesome Resume"
.\scripts\import-github-template.ps1 -Repository "https://github.com/owner/repo" -Id github-template -Name "GitHub Template"
```

### Validate

```powershell
.\scripts\test.ps1
npm run check
npm audit --omit=dev
```

### Documentation

- [Architecture notes](docs/app-architecture-notes.md)
- [Project structure](docs/project-structure.md)
- [Development guide](docs/development.md)
- [GitHub release checklist](docs/github-release-checklist.md)

### License

No public license has been selected yet. Choose a license before publishing this repository as open source.
