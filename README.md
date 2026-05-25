# LaTeX Resume Templates

这是一个中文简历 LaTeX 项目，按“模板库 + 简历实例 + 可视化工作台”的方式组织。

## 目录结构

- `templates/`: 可复用简历模板。每个模板一个目录，包含 `template.json`、入口 `.tex`、预览图和示例内容。
- `resumes/`: 简历实例。每份简历一个目录，包含 `resume.json` 和可编辑内容片段。
- `versions/`: 旧版兼容入口。仍可通过 `-Version` 构建。
- `tex/`: 旧版共享排版配置，保留用于兼容。
- `content/zh/`: 旧版中文内容片段，保留用于兼容。
- `assets/`: 照片等静态资源。
- `build/`: LaTeX 中间产物，已忽略。
- `dist/`: 可投递 PDF 输出目录。
- `scripts/`: 构建、创建、导入和启动工作台脚本。
- `ui/`: 本地可视化模板选择与简历创建界面。
- `examples/`: 用于验证导入流程的第三方模板示例。

## 构建

需要本机已安装 MiKTeX 或 TeX Live，并且 `xelatex` 在 PATH 中。

```powershell
./scripts/build.ps1 -Resume michengwen-transport
```

输出文件：

```text
dist/resume-michengwen-transport.pdf
```

仍可使用旧入口：

```powershell
./scripts/build.ps1 -Version zh-transport
```

## 可视化工作台

工作台写入文件和触发构建需要本机可用 `node`。如果没有 Node.js，仍可直接打开 `ui/index.html` 做静态预览并复制生成的 PowerShell 命令。

启动本地工作台：

```powershell
./scripts/start-ui.ps1
```

默认地址：

```text
http://127.0.0.1:8765/
```

工作台支持：

- 查看模板卡片和模板预览。
- 选择模板后新建简历。
- 基于已有模板制作新模板。
- 导入第三方模板目录或单个 `.tex` 文件。
- 查看已有简历并触发构建；如果当前环境禁止服务端启动构建进程，界面会返回可复制的构建命令。

也可以直接打开 `ui/index.html` 做静态预览。静态模式不会直接写文件，但会生成对应 PowerShell 命令。

## 桌面 App 和安装包

项目现在包含 Electron 桌面 App 外壳，可以打包为 Windows 安装包。首次打包需要联网下载 npm 依赖和 Electron 二进制。

开发方式启动：

```powershell
npm install
./scripts/start-app.ps1
```

生成安装包：

```powershell
./scripts/package-app.ps1
```

输出目录：

```text
release/win-unpacked/
release/LaTeX Resume Studio-0.2.0-Setup.exe
```

`release/`、`node_modules/` 和 `.cache/` 是本机生成物，已加入忽略。安装后的 App 会把模板、简历、脚本复制到用户数据目录下的 workspace，再从该 workspace 读写模板和简历。

## 新建简历

从模板示例内容新建：

```powershell
./scripts/new-resume.ps1 -Id campus-application -Title "张三 - 校招简历" -Template classic-blue
```

从已有简历复制内容：

```powershell
./scripts/new-resume.ps1 -Id transport-v2 -Title "交通运输方向 v2" -Template classic-blue -SourceResume michengwen-transport
```

构建：

```powershell
./scripts/build.ps1 -Resume campus-application
```

## 制作模板

基于现有模板复制：

```powershell
./scripts/new-template.ps1 -Id minimal-blue -Name "Minimal Blue" -FromTemplate classic-blue
```

模板目录约定：

```text
templates/<template-id>/
├─ template.json
├─ main.tex
├─ preview.svg
├─ tex/
└─ sample-content/
```

`template.json` 关键字段：

- `id`: 模板 ID，必须与目录名一致。
- `engine`: 当前支持 `xelatex`。
- `entry`: 模板入口文件。
- `mode`: `content` 表示使用 `resumes/<id>/content/...` 内容片段；`standalone` 表示直接编译导入模板。
- `preview`: 工作台使用的预览图。

## 导入第三方模板

导入一个模板目录：

```powershell
./scripts/import-template.ps1 -Source "D:\templates\awesome-resume" -Id awesome-resume -Name "Awesome Resume"
```

导入单个 `.tex` 文件：

```powershell
./scripts/import-template.ps1 -Source "D:\templates\resume.tex" -Id third-party-simple -Name "Third Party Simple"
```

如果第三方目录已经包含 `template.json`，会保留其配置并更新 `id/name`。如果没有，导入脚本会创建一个 `standalone` 模板清单和默认预览图。

从 GitHub 仓库导入：

```powershell
./scripts/import-github-template.ps1 -Repository "https://github.com/owner/repo" -Id github-template -Name "GitHub Template"
```

如果模板不在仓库根目录，可以指定子目录：

```powershell
./scripts/import-github-template.ps1 -Repository "https://github.com/owner/repo" -Id github-template -Name "GitHub Template" -Subdirectory "templates/resume"
```

导入目录时会完整复制仓库内的图片、样式文件和子目录。`standalone` 模板会在自己的模板目录中编译，因此常见的相对图片路径和 `\input{sections/...}` 能正常工作。

仓库内包含一个最小第三方模板示例，可用于验证导入链路：

```powershell
./scripts/import-template.ps1 -Source examples/third-party-simple/resume.tex -Id my-imported-demo -Name "My Imported Demo"
./scripts/new-resume.ps1 -Id my-imported-demo -Title "My Imported Demo" -Template my-imported-demo
./scripts/build.ps1 -Resume my-imported-demo
```

## 测试

```powershell
./scripts/test.ps1
```

这个测试会检查模板、简历实例、创建/导入脚本、UI 文件和 catalog 数据是否齐全。

## 版本命名

版本入口放在 `versions/` 下，文件名即构建参数。例如：

- `versions/zh-transport.tex` -> `./scripts/build.ps1 -Version zh-transport`
- `versions/zh-general.tex` -> `./scripts/build.ps1 -Version zh-general`

新增中文岗位版本时，优先复用 `tex/` 和 `content/zh/` 中的共享内容，只在 `versions/` 中控制组合差异。

新项目建议优先使用 `templates/` + `resumes/`，`versions/` 仅作为兼容层保留。
