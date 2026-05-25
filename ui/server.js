const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const root = path.resolve(__dirname, "..");
const uiDir = __dirname;
const portArgIndex = process.argv.indexOf("--port");
const port = portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : 8765;

function assertId(id, label) {
  if (!/^[A-Za-z0-9_-]+$/.test(id || "")) {
    throw new Error(`${label} must use only letters, numbers, hyphens, and underscores.`);
  }
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
}

function writeJson(filePath, data) {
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
      fs.copyFileSync(sourcePath, targetPath);
    }
  }
}

function removeIfInsideWorkspace(relativePath) {
  const target = path.resolve(root, relativePath);
  if (!target.startsWith(root + path.sep)) {
    throw new Error(`Refusing to remove outside workspace: ${relativePath}`);
  }
  fs.rmSync(target, { recursive: true, force: true });
}

function getCatalog() {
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
        preview: `../templates/${config.id}/${config.preview}`,
        contentSections: config.contentSections || [],
      });
    }
  }

  if (fs.existsSync(resumesDir)) {
    for (const id of fs.readdirSync(resumesDir)) {
      const manifest = path.join(resumesDir, id, "resume.json");
      if (!fs.existsSync(manifest)) continue;
      const config = readJson(manifest);
      resumes.push(config);
    }
  }

  templates.sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
  resumes.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));

  return {
    generatedAt: new Date().toISOString(),
    templates,
    resumes,
  };
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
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
    ".pdf": "application/pdf",
  }[extension] || "application/octet-stream";
  const bytes = fs.readFileSync(filePath);
  response.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": bytes.length,
  });
  response.end(bytes);
}

function createResume(body) {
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
  });
}

function createTemplate(body) {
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
  manifest.description = `基于 ${body.fromTemplate} 创建的新简历模板。`;
  writeJson(manifestPath, manifest);
}

function importTemplate(body) {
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
  const sourceStat = fs.statSync(source);
  let entry = "main.tex";

  if (sourceStat.isDirectory()) {
    copyDir(source, targetDir);
    const texFile = fs.readdirSync(targetDir).find((name) => name.toLowerCase().endsWith(".tex"));
    if (texFile) entry = texFile;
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
}

function powershellPath() {
  const systemRoot = process.env.SystemRoot || "C:\\Windows";
  const windowsPowerShell = path.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  if (fs.existsSync(windowsPowerShell)) return windowsPowerShell;
  return "powershell.exe";
}

function buildResume(resumeId) {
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

async function handleApi(request, response, pathname) {
  if (request.method === "GET" && pathname === "/api/catalog") {
    sendJson(response, 200, getCatalog());
    return;
  }

  const body = await readBody(request);
  if (request.method === "POST" && pathname === "/api/resumes") {
    createResume(body);
    sendJson(response, 201, { ok: true, message: `Created resume ${body.id}.`, catalog: getCatalog() });
    return;
  }
  if (request.method === "POST" && pathname === "/api/templates") {
    createTemplate(body);
    sendJson(response, 201, { ok: true, message: `Created template ${body.id}.`, catalog: getCatalog() });
    return;
  }
  if (request.method === "POST" && pathname === "/api/templates/import") {
    importTemplate(body);
    sendJson(response, 201, { ok: true, message: `Imported template ${body.id}.`, catalog: getCatalog() });
    return;
  }
  if (request.method === "POST" && pathname === "/api/build") {
    const message = await buildResume(body.resume);
    sendJson(response, 200, { ok: true, message });
    return;
  }

  sendJson(response, 404, { ok: false, error: "API route not found." });
}

function serveStatic(request, response, pathname) {
  let safePath = decodeURIComponent(pathname);
  if (safePath === "/") safePath = "/index.html";
  safePath = safePath.replace(/^\/+/, "");

  const staticRoot = safePath.startsWith("templates/") || safePath.startsWith("assets/")
    ? root
    : uiDir;
  const filePath = path.resolve(staticRoot, safePath);
  if (!filePath.startsWith(staticRoot + path.sep) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    sendJson(response, 404, { ok: false, error: "Not found." });
    return;
  }
  sendFile(response, filePath);
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  if (url.pathname.startsWith("/api/")) {
    handleApi(request, response, url.pathname).catch((error) => {
      sendJson(response, 500, { ok: false, error: error.message });
    });
    return;
  }
  serveStatic(request, response, url.pathname);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Resume template UI running at http://127.0.0.1:${port}/`);
  console.log("Press Ctrl+C to stop.");
});
