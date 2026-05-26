const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const defaultRoot = path.resolve(__dirname, "..");
const defaultUiDir = __dirname;

function assertId(id, label) {
  if (!/^[A-Za-z0-9_-]+$/.test(id || "")) {
    throw new Error(`${label} must use only letters, numbers, hyphens, and underscores.`);
  }
}

function assertSectionFile(name) {
  if (!/^[A-Za-z0-9_.-]+\.tex$/.test(name || "")) {
    throw new Error("Section file names must be .tex files using letters, numbers, dots, hyphens, or underscores.");
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
}

function writeJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function copyDir(source, target) {
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const sourcePath = path.join(source, entry.name);
    const targetPath = path.join(target, entry.name);
    if (entry.isDirectory()) {
      copyDir(sourcePath, targetPath);
    } else {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

function findTemplateEntry(templateDir) {
  const candidates = [];
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        visit(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".tex")) {
        candidates.push(path.relative(templateDir, fullPath).replace(/\\/g, "/"));
      }
    }
  }
  visit(templateDir);
  candidates.sort((a, b) => {
    if (a === "main.tex") return -1;
    if (b === "main.tex") return 1;
    return a.localeCompare(b);
  });
  return candidates[0] || "";
}

function safeResolve(root, relativePath) {
  const target = path.resolve(root, relativePath || ".");
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error(`Path escapes the workspace: ${relativePath}`);
  }
  return target;
}

function getCatalog(root) {
  const templatesDir = path.join(root, "templates");
  const resumesDir = path.join(root, "resumes");
  const templates = [];
  const resumes = [];

  if (fs.existsSync(templatesDir)) {
    for (const id of fs.readdirSync(templatesDir)) {
      const manifest = path.join(templatesDir, id, "template.json");
      if (!fs.existsSync(manifest)) continue;
      const config = readJson(manifest);
      templates.push({
        id: config.id,
        name: config.name,
        description: config.description,
        engine: config.engine,
        entry: config.entry,
        mode: config.mode,
        language: config.language,
        preview: `../templates/${config.id}/${config.preview || "preview.svg"}`,
        contentSections: config.contentSections || [],
      });
    }
  }

  if (fs.existsSync(resumesDir)) {
    for (const id of fs.readdirSync(resumesDir)) {
      const manifest = path.join(resumesDir, id, "resume.json");
      if (!fs.existsSync(manifest)) continue;
      resumes.push(readJson(manifest));
    }
  }

  templates.sort((a, b) => String(a.name).localeCompare(String(b.name), "zh-CN"));
  resumes.sort((a, b) => String(a.title).localeCompare(String(b.title), "zh-CN"));

  return {
    generatedAt: new Date().toISOString(),
    templates,
    resumes,
  };
}

function getResume(root, id) {
  assertId(id, "Resume ID");
  const resumeFile = path.join(root, "resumes", id, "resume.json");
  if (!fs.existsSync(resumeFile)) {
    throw new Error(`Resume not found: ${id}`);
  }
  return {
    file: resumeFile,
    config: readJson(resumeFile),
  };
}

function getResumeContent(root, id) {
  const { config } = getResume(root, id);
  const templateFile = path.join(root, "templates", config.template, "template.json");
  const template = fs.existsSync(templateFile) ? readJson(templateFile) : {};
  const mode = template.mode || "content";
  const contentDir = safeResolve(root, config.contentDir || `resumes/${id}/content/${config.language || "zh"}`);
  const sections = [];

  if (mode === "content" && fs.existsSync(contentDir)) {
    for (const file of fs.readdirSync(contentDir).filter((name) => name.endsWith(".tex")).sort()) {
      sections.push({
        file,
        text: fs.readFileSync(path.join(contentDir, file), "utf8"),
      });
    }
  }

  return {
    resume: config,
    template,
    mode,
    contentDir: path.relative(root, contentDir).replace(/\\/g, "/"),
    photo: config.photo || "assets/photo.png",
    pageLimit: config.pageLimit || 1,
    sections,
  };
}

function saveResumeContent(root, id, body) {
  const { file, config } = getResume(root, id);
  const contentDir = safeResolve(root, config.contentDir || `resumes/${id}/content/${config.language || "zh"}`);
  fs.mkdirSync(contentDir, { recursive: true });

  for (const section of body.sections || []) {
    assertSectionFile(section.file);
    fs.writeFileSync(path.join(contentDir, section.file), String(section.text ?? ""), "utf8");
  }

  if (body.photoSource) {
    const photoSource = path.resolve(String(body.photoSource));
    if (!fs.existsSync(photoSource) || fs.statSync(photoSource).isDirectory()) {
      throw new Error(`Photo source not found: ${photoSource}`);
    }
    const extension = path.extname(photoSource).toLowerCase();
    if (![".png", ".jpg", ".jpeg", ".pdf"].includes(extension)) {
      throw new Error("Photo source must be a .png, .jpg, .jpeg, or .pdf file.");
    }
    const photoDir = path.join(root, "resumes", id, "assets");
    fs.mkdirSync(photoDir, { recursive: true });
    const target = path.join(photoDir, `photo${extension}`);
    fs.copyFileSync(photoSource, target);
    config.photo = path.relative(root, target).replace(/\\/g, "/");
  }

  if (body.pageLimit) {
    const pageLimit = Number(body.pageLimit);
    if (!Number.isInteger(pageLimit) || pageLimit < 1 || pageLimit > 5) {
      throw new Error("Page limit must be an integer from 1 to 5.");
    }
    config.pageLimit = pageLimit;
  }

  writeJson(file, config);
  return getResumeContent(root, id);
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024 * 5) {
        reject(new Error("Request body is too large."));
        request.destroy();
      }
    });
    request.on("end", () => {
      if (!body) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(body));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function sendJson(response, statusCode, payload) {
  const bytes = Buffer.from(JSON.stringify(payload, null, 2), "utf8");
  response.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": bytes.length,
  });
  response.end(bytes);
}

function sendFile(response, filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".pdf": "application/pdf",
  }[extension] || "application/octet-stream";
  const bytes = fs.readFileSync(filePath);
  response.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": bytes.length,
  });
  response.end(bytes);
}

function createResume(root, body) {
  assertId(body.id, "Resume ID");
  assertId(body.template, "Template ID");
  const language = body.language || "zh";
  assertId(language, "Language");

  const templateDir = path.join(root, "templates", body.template);
  const templateManifest = path.join(templateDir, "template.json");
  if (!fs.existsSync(templateManifest)) {
    throw new Error(`Template not found: ${body.template}`);
  }
  const templateConfig = readJson(templateManifest);

  const resumeDir = path.join(root, "resumes", body.id);
  if (fs.existsSync(resumeDir)) {
    throw new Error(`Resume already exists: ${body.id}`);
  }

  if ((templateConfig.mode || "content") === "content") {
    const contentDir = path.join(resumeDir, "content", language);
    const sourceDir = body.sourceResume
      ? path.join(root, "resumes", body.sourceResume, "content", language)
      : path.join(templateDir, "sample-content", language);

    if (!fs.existsSync(sourceDir)) {
      throw new Error(`Content source not found: ${sourceDir}`);
    }

    copyDir(sourceDir, contentDir);
  } else {
    fs.mkdirSync(resumeDir, { recursive: true });
  }
  writeJson(path.join(resumeDir, "resume.json"), {
    id: body.id,
    title: body.title || body.id,
    template: body.template,
    language,
    contentDir: `resumes/${body.id}/content/${language}`,
    outputName: `resume-${body.id}.pdf`,
    pageLimit: 1,
  });
}

function createTemplate(root, body) {
  assertId(body.id, "Template ID");
  assertId(body.fromTemplate, "Source template ID");
  const sourceDir = path.join(root, "templates", body.fromTemplate);
  const targetDir = path.join(root, "templates", body.id);

  if (!fs.existsSync(path.join(sourceDir, "template.json"))) {
    throw new Error(`Source template not found: ${body.fromTemplate}`);
  }
  if (fs.existsSync(targetDir)) {
    throw new Error(`Template already exists: ${body.id}`);
  }

  copyDir(sourceDir, targetDir);
  const manifestPath = path.join(targetDir, "template.json");
  const manifest = readJson(manifestPath);
  manifest.id = body.id;
  manifest.name = body.name || body.id;
  manifest.description = `Template copied from ${body.fromTemplate}.`;
  writeJson(manifestPath, manifest);
}

function importTemplate(root, body) {
  assertId(body.id, "Template ID");
  const source = path.resolve(String(body.source || ""));
  const targetDir = path.join(root, "templates", body.id);

  if (!fs.existsSync(source)) {
    throw new Error(`Source not found: ${source}`);
  }
  if (fs.existsSync(targetDir)) {
    throw new Error(`Template already exists: ${body.id}`);
  }

  fs.mkdirSync(targetDir, { recursive: true });
  try {
    const sourceStat = fs.statSync(source);
    let entry = "main.tex";

    if (sourceStat.isDirectory()) {
      copyDir(source, targetDir);
      entry = findTemplateEntry(targetDir);
      if (!entry) {
        throw new Error("Imported template does not contain a .tex entry file.");
      }
    } else {
      if (path.extname(source).toLowerCase() !== ".tex") {
        throw new Error("Single-file imports must be .tex files.");
      }
      fs.copyFileSync(source, path.join(targetDir, entry));
    }

    const manifestPath = path.join(targetDir, "template.json");
    if (fs.existsSync(manifestPath)) {
      const manifest = readJson(manifestPath);
      manifest.id = body.id;
      manifest.name = body.name || manifest.name || body.id;
      writeJson(manifestPath, manifest);
    } else {
      writeJson(manifestPath, {
        id: body.id,
        name: body.name || body.id,
        description: "Imported third-party LaTeX resume template.",
        engine: "xelatex",
        entry,
        mode: "standalone",
        preview: "preview.svg",
        language: "unknown",
        contentSections: [],
        defaultOutputName: `resume-${body.id}`,
      });
    }

    const previewPath = path.join(targetDir, "preview.svg");
    if (!fs.existsSync(previewPath)) {
      fs.writeFileSync(previewPath, `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="900" viewBox="0 0 640 900"><rect width="640" height="900" fill="#f6f8fb"/><rect x="56" y="48" width="528" height="804" rx="10" fill="#fff" stroke="#cfd8e3"/><text x="96" y="128" font-family="Arial" font-size="34" font-weight="700" fill="#263238">Imported Template</text><rect x="96" y="182" width="448" height="14" rx="2" fill="#607d8b"/><rect x="96" y="236" width="448" height="10" rx="2" fill="#90a4ae"/></svg>\n`, "utf8");
    }
  } catch (error) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    throw error;
  }
}

function importGithubTemplate(root, body) {
  assertId(body.id, "Template ID");
  const repository = String(body.repository || body.url || "").trim();
  if (!/^https:\/\/github\.com\/[^/]+\/[^/]+(\.git)?$/.test(repository)) {
    throw new Error("Repository must be an https://github.com/<owner>/<repo> URL.");
  }
  const tempRoot = path.join(root, "tmp", "github-imports");
  const cloneDir = path.join(tempRoot, `${body.id}-${Date.now()}`);
  fs.mkdirSync(tempRoot, { recursive: true });

  const git = spawnSync("git", ["clone", "--depth", "1", repository, cloneDir], {
    cwd: root,
    encoding: "utf8",
    windowsHide: true,
  });

  if (git.error) {
    if (git.error.code === "EPERM") {
      return {
        command: `./scripts/import-github-template.ps1 -Repository "${repository}" -Id ${body.id} -Name "${body.name || body.id}"`,
      };
    }
    throw git.error;
  }
  if (git.status !== 0) {
    throw new Error(git.stderr || git.stdout || `git clone failed with exit code ${git.status}`);
  }

  try {
    const source = body.subdirectory ? path.join(cloneDir, body.subdirectory) : cloneDir;
    importTemplate(root, {
      source,
      id: body.id,
      name: body.name || body.id,
    });
  } finally {
    fs.rmSync(cloneDir, { recursive: true, force: true });
  }

  return { command: "" };
}

function powershellPath() {
  const systemRoot = process.env.SystemRoot || "C:\\Windows";
  const windowsPowerShell = path.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  if (fs.existsSync(windowsPowerShell)) return windowsPowerShell;
  return "powershell.exe";
}

function buildResume(root, resumeId) {
  assertId(resumeId, "Resume ID");
  return new Promise((resolve, reject) => {
    let child;
    try {
      child = spawn(powershellPath(), [
        "-NoProfile",
        "-ExecutionPolicy",
        "Bypass",
        "-File",
        path.join(root, "scripts", "build.ps1"),
        "-Resume",
        resumeId,
      ], { cwd: root, windowsHide: true });
    } catch (error) {
      if (error.code === "EPERM") {
        resolve(`The local server could not start a build process in this environment. Run this command from the project root:\n./scripts/build.ps1 -Resume ${resumeId}\n`);
        return;
      }
      reject(error);
      return;
    }

    let output = "";
    child.stdout.on("data", (chunk) => { output += chunk.toString(); });
    child.stderr.on("data", (chunk) => { output += chunk.toString(); });
    child.on("error", (error) => {
      if (error.code === "EPERM") {
        resolve(`The local server could not start a build process in this environment. Run this command from the project root:\n./scripts/build.ps1 -Resume ${resumeId}\n`);
        return;
      }
      reject(error);
    });
    child.on("close", (code) => {
      if (code === 0) resolve(output);
      else reject(new Error(output || `Build failed with exit code ${code}`));
    });
  });
}

function getResumeDistPdf(root, resumeId) {
  const { config } = getResume(root, resumeId);
  const outputName = config.outputName || `resume-${resumeId}.pdf`;
  if (path.basename(outputName) !== outputName || path.extname(outputName).toLowerCase() !== ".pdf") {
    throw new Error(`Resume outputName must be a PDF filename: ${outputName}`);
  }
  return {
    outputName,
    file: path.join(root, "dist", outputName),
  };
}

async function previewResume(root, resumeId) {
  const message = await buildResume(root, resumeId);
  const pdf = getResumeDistPdf(root, resumeId);
  const pdfExists = fs.existsSync(pdf.file);
  return {
    message,
    pdfUrl: pdfExists ? `/dist/${encodeURIComponent(pdf.outputName)}?t=${Date.now()}` : "",
    generatedAt: new Date().toISOString(),
  };
}

async function handleApi(root, request, response, pathname) {
  if (request.method === "GET" && pathname === "/api/catalog") {
    sendJson(response, 200, getCatalog(root));
    return;
  }

  const contentMatch = pathname.match(/^\/api\/resumes\/([^/]+)\/content$/);
  if (contentMatch && request.method === "GET") {
    sendJson(response, 200, getResumeContent(root, contentMatch[1]));
    return;
  }
  if (contentMatch && request.method === "PUT") {
    const body = await readBody(request);
    sendJson(response, 200, { ok: true, content: saveResumeContent(root, contentMatch[1], body) });
    return;
  }

  const body = await readBody(request);
  if (request.method === "POST" && pathname === "/api/resumes") {
    createResume(root, body);
    sendJson(response, 201, { ok: true, message: `Created resume ${body.id}.`, catalog: getCatalog(root) });
    return;
  }
  if (request.method === "POST" && pathname === "/api/templates") {
    createTemplate(root, body);
    sendJson(response, 201, { ok: true, message: `Created template ${body.id}.`, catalog: getCatalog(root) });
    return;
  }
  if (request.method === "POST" && pathname === "/api/templates/import") {
    importTemplate(root, body);
    sendJson(response, 201, { ok: true, message: `Imported template ${body.id}.`, catalog: getCatalog(root) });
    return;
  }
  if (request.method === "POST" && pathname === "/api/templates/import-github") {
    const result = importGithubTemplate(root, body);
    const message = result.command
      ? `The local server could not start git in this environment. Run this command from the project root:\n${result.command}`
      : `Imported GitHub template ${body.id}.`;
    sendJson(response, 201, { ok: true, message, catalog: getCatalog(root) });
    return;
  }
  if (request.method === "POST" && pathname === "/api/build") {
    const message = await buildResume(root, body.resume);
    sendJson(response, 200, { ok: true, message });
    return;
  }
  if (request.method === "POST" && pathname === "/api/preview") {
    const preview = await previewResume(root, body.resume);
    sendJson(response, 200, { ok: true, ...preview });
    return;
  }

  sendJson(response, 404, { ok: false, error: "API route not found." });
}

function serveStatic(root, uiDir, response, pathname) {
  let safePath = decodeURIComponent(pathname);
  if (safePath === "/") safePath = "/index.html";
  safePath = safePath.replace(/^\/+/, "");

  const staticRoot = safePath.startsWith("templates/") || safePath.startsWith("assets/") || safePath.startsWith("dist/")
    ? root
    : uiDir;
  const filePath = path.resolve(staticRoot, safePath);
  if (!filePath.startsWith(staticRoot + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    sendJson(response, 404, { ok: false, error: "Not found." });
    return;
  }
  sendFile(response, filePath);
}

function createResumeServer(options = {}) {
  const root = path.resolve(options.root || process.env.RESUME_APP_ROOT || defaultRoot);
  const uiDir = path.resolve(options.uiDir || defaultUiDir);

  return http.createServer((request, response) => {
    const url = new URL(request.url, `http://${request.headers.host}`);
    if (url.pathname.startsWith("/api/")) {
      handleApi(root, request, response, url.pathname).catch((error) => {
        sendJson(response, 500, { ok: false, error: error.message });
      });
      return;
    }
    serveStatic(root, uiDir, response, url.pathname);
  });
}

function startResumeServer(options = {}) {
  const host = options.host || "127.0.0.1";
  const port = options.port === undefined ? 8765 : options.port;
  const server = createResumeServer(options);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve(server);
    });
  });
}

if (require.main === module) {
  const portArgIndex = process.argv.indexOf("--port");
  const port = portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : 8765;
  startResumeServer({ port }).then((server) => {
    const address = server.address();
    console.log(`Resume template UI running at http://127.0.0.1:${address.port}/`);
    console.log("Press Ctrl+C to stop.");
  }).catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = {
  createResumeServer,
  startResumeServer,
  getCatalog,
  getResumeContent,
  saveResumeContent,
  previewResume,
};
