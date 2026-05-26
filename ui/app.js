const state = {
  catalog: window.ResumeCatalog || { templates: [], resumes: [] },
  selectedTemplate: null,
  selectedResume: null,
  activeContent: null,
  apiAvailable: false,
  previewUrl: "",
  previewTimer: null,
  previewInFlight: false,
  previewQueued: false,
};

const templateGrid = document.querySelector("#templateGrid");
const resumeList = document.querySelector("#resumeList");
const resumeCount = document.querySelector("#resumeCount");
const commandBox = document.querySelector("#commandBox");
const serverStatus = document.querySelector("#serverStatus");
const editorPanel = document.querySelector("#editorPanel");
const editorTitle = document.querySelector("#editorTitle");
const editorMode = document.querySelector("#editorMode");
const sectionEditors = document.querySelector("#sectionEditors");
const pageLimitInput = document.querySelector("#pageLimitInput");
const photoSourceInput = document.querySelector("#photoSourceInput");
const importSourceInput = document.querySelector("#importSourceInput");
const sourceTypeSelect = document.querySelector("#sourceTypeSelect");
const previewPanel = document.querySelector("#previewPanel");
const previewStatus = document.querySelector("#previewStatus");
const previewFrame = document.querySelector("#previewFrame");
const previewButton = document.querySelector("#previewButton");
const openPreviewButton = document.querySelector("#openPreviewButton");

const workflowSteps = [...document.querySelectorAll(".workflow-step")];

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}

function setCommand(text) {
  commandBox.textContent = text;
}

function summarizeBuildMessage(message) {
  const text = String(message || "").trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const builtLine = [...lines].reverse().find((line) => line.startsWith("Built "));
  if (builtLine) return builtLine;
  const fallbackLine = lines.find((line) => line.includes("./scripts/build.ps1"));
  if (fallbackLine) return fallbackLine;
  return text.length > 1200 ? `${text.slice(0, 1200)}\n...` : text;
}

function setWorkflowStep(index) {
  workflowSteps.forEach((step, itemIndex) => {
    step.classList.toggle("active", itemIndex === index);
  });
}

function setPreviewStatus(text, isReady = false) {
  previewStatus.textContent = text;
  previewStatus.classList.toggle("online", isReady);
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `请求失败: ${response.status}`);
  }
  return data;
}

async function loadCatalog() {
  try {
    const catalog = await api("/api/catalog");
    state.catalog = catalog;
    state.apiAvailable = true;
    serverStatus.textContent = "服务已连接";
    serverStatus.classList.add("online");
  }
  catch {
    state.catalog = window.ResumeCatalog || { templates: [], resumes: [] };
    state.apiAvailable = false;
    serverStatus.textContent = "静态预览";
    serverStatus.classList.remove("online");
  }

  if (!state.selectedTemplate && state.catalog.templates.length) {
    state.selectedTemplate = state.catalog.templates[0].id;
  }
  render();
}

function renderTemplates() {
  templateGrid.innerHTML = state.catalog.templates.map((template) => {
    const selected = template.id === state.selectedTemplate ? " selected" : "";
    return `
      <article class="template-card${selected}" data-template="${escapeText(template.id)}">
        <img src="${escapeText(template.preview)}" alt="${escapeText(template.name)} 预览">
        <div class="template-card-body">
          <h3>${escapeText(template.name)}</h3>
          <p>${escapeText(template.description)}</p>
          <div class="template-meta">
            <span>${escapeText(template.engine)}</span>
            <span>${escapeText(template.mode)}</span>
            <span>${escapeText(template.language || "multi")}</span>
          </div>
        </div>
      </article>
    `;
  }).join("");

  for (const card of templateGrid.querySelectorAll(".template-card")) {
    card.addEventListener("click", () => {
      state.selectedTemplate = card.dataset.template;
      document.querySelector("#resumeTemplateSelect").value = state.selectedTemplate;
      setWorkflowStep(0);
      renderTemplates();
    });
  }
}

function renderSelects() {
  const templateOptions = state.catalog.templates.map((template) =>
    `<option value="${escapeText(template.id)}">${escapeText(template.name)}</option>`
  ).join("");
  document.querySelector("#resumeTemplateSelect").innerHTML = templateOptions;
  document.querySelector("#fromTemplateSelect").innerHTML = templateOptions;

  if (state.selectedTemplate) {
    document.querySelector("#resumeTemplateSelect").value = state.selectedTemplate;
    document.querySelector("#fromTemplateSelect").value = state.selectedTemplate;
  }

  const sourceOptions = [
    '<option value="">使用模板示例内容</option>',
    ...state.catalog.resumes.map((resume) =>
      `<option value="${escapeText(resume.id)}">${escapeText(resume.title)}</option>`
    ),
  ].join("");
  document.querySelector("#sourceResumeSelect").innerHTML = sourceOptions;
}

function renderResumes() {
  resumeCount.textContent = `${state.catalog.resumes.length} 份`;
  resumeList.innerHTML = state.catalog.resumes.map((resume) => `
    <article class="resume-row">
      <div>
        <h3>${escapeText(resume.title)}</h3>
        <p>${escapeText(resume.id)} · ${escapeText(resume.template)} · ${escapeText(resume.outputName)}</p>
      </div>
      <div class="resume-actions">
        <button type="button" data-edit="${escapeText(resume.id)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          编辑
        </button>
        <button type="button" data-build="${escapeText(resume.id)}">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>
          构建
        </button>
      </div>
    </article>
  `).join("");

  for (const button of resumeList.querySelectorAll("[data-build]")) {
    button.addEventListener("click", () => buildResume(button.dataset.build));
  }
  for (const button of resumeList.querySelectorAll("[data-edit]")) {
    button.addEventListener("click", () => loadResumeContent(button.dataset.edit));
  }
}

function renderContentEditor() {
  if (!state.activeContent) {
    editorPanel.hidden = true;
    previewPanel.hidden = true;
    return;
  }

  const content = state.activeContent;
  editorPanel.hidden = false;
  previewPanel.hidden = false;
  editorTitle.textContent = `编辑：${content.resume.title}`;
  editorMode.textContent = content.mode;
  pageLimitInput.value = content.pageLimit || 1;
  photoSourceInput.value = "";

  if (content.mode !== "content") {
    sectionEditors.innerHTML = `
      <div class="command-box">这是 standalone 模板。可以设置照片路径和页数；模板正文请在 templates/${escapeText(content.resume.template)} 中编辑。</div>
    `;
    attachPreviewInputs();
    renderPreviewPanel();
    return;
  }

  sectionEditors.innerHTML = content.sections.map((section) => `
    <label class="section-editor">
      ${escapeText(section.file)}
      <textarea name="${escapeText(section.file)}" spellcheck="false">${escapeText(section.text)}</textarea>
    </label>
  `).join("");
  attachPreviewInputs();
  renderPreviewPanel();
}

function renderPreviewPanel() {
  previewPanel.hidden = !state.activeContent;
  openPreviewButton.disabled = !state.previewUrl;
  if (state.previewUrl && previewFrame.src !== state.previewUrl) {
    previewFrame.src = state.previewUrl;
  }
}

function attachPreviewInputs() {
  for (const textarea of sectionEditors.querySelectorAll("textarea")) {
    textarea.addEventListener("input", () => schedulePreview());
  }
}

function render() {
  renderTemplates();
  renderSelects();
  renderResumes();
  renderContentEditor();
}

function commandForResume(form) {
  const data = new FormData(form);
  const source = data.get("sourceResume");
  return `./scripts/new-resume.ps1 -Id ${data.get("id")} -Title "${data.get("title")}" -Template ${data.get("template")} -Language zh${source ? ` -SourceResume ${source}` : ""}`;
}

async function submitResume(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  data.language = "zh";

  if (!state.apiAvailable) {
    setCommand(commandForResume(form));
    return;
  }

  const result = await api("/api/resumes", {
    method: "POST",
    body: JSON.stringify(data),
  });
  state.catalog = result.catalog;
  setWorkflowStep(1);
  setCommand(result.message.trim());
  render();
}

async function submitTemplate(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));

  if (!state.apiAvailable) {
    setCommand(`./scripts/new-template.ps1 -Id ${data.id} -Name "${data.name}" -FromTemplate ${data.fromTemplate}`);
    return;
  }

  const result = await api("/api/templates", {
    method: "POST",
    body: JSON.stringify(data),
  });
  state.catalog = result.catalog;
  setWorkflowStep(0);
  setCommand(result.message.trim());
  render();
}

async function submitImport(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.currentTarget));
  const sourceType = data.sourceType;

  if (!state.apiAvailable) {
    const command = sourceType === "github"
      ? `./scripts/import-github-template.ps1 -Repository "${data.source}" -Id ${data.id} -Name "${data.name}"${data.subdirectory ? ` -Subdirectory "${data.subdirectory}"` : ""}`
      : `./scripts/import-template.ps1 -Source "${data.source}" -Id ${data.id} -Name "${data.name}"`;
    setCommand(command);
    return;
  }

  const endpoint = sourceType === "github" ? "/api/templates/import-github" : "/api/templates/import";
  const body = sourceType === "github"
    ? { repository: data.source, id: data.id, name: data.name, subdirectory: data.subdirectory }
    : data;

  const result = await api(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
  });
  state.catalog = result.catalog;
  setWorkflowStep(0);
  setCommand(result.message.trim());
  render();
}

async function chooseLocalSource() {
  if (!window.ResumeStudio?.chooseFile || !window.ResumeStudio?.chooseDirectory) {
    setCommand("桌面 App 中可使用系统文件选择器；当前模式请手动输入路径。");
    return;
  }

  const sourceType = sourceTypeSelect.value;
  if (sourceType === "github") {
    setCommand("GitHub 导入请粘贴 https://github.com/owner/repo 仓库地址。");
    return;
  }

  const pickedDirectory = await window.ResumeStudio.chooseDirectory({ title: "选择模板目录" });
  if (pickedDirectory) {
    importSourceInput.value = pickedDirectory;
    return;
  }

  const pickedFile = await window.ResumeStudio.chooseFile({
    title: "选择单个 LaTeX 模板文件",
    filters: [
      { name: "LaTeX template", extensions: ["tex"] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  if (pickedFile) {
    importSourceInput.value = pickedFile;
  }
}

async function choosePhotoSource() {
  if (!window.ResumeStudio?.chooseFile) {
    setCommand("桌面 App 中可使用系统文件选择器；当前模式请手动输入照片路径。");
    return;
  }

  const pickedFile = await window.ResumeStudio.chooseFile({
    title: "选择照片文件",
    filters: [
      { name: "Image or PDF", extensions: ["png", "jpg", "jpeg", "pdf"] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  if (pickedFile) {
    photoSourceInput.value = pickedFile;
    schedulePreview(300);
  }
}

async function openDistFolder() {
  if (window.ResumeStudio?.openPath) {
    const error = await window.ResumeStudio.openPath("dist");
    if (error) setCommand(error);
    return;
  }
  setCommand("桌面 App 中可直接打开输出目录；当前可手动打开项目下的 dist/。");
}

async function loadResumeContent(resumeId) {
  if (!state.apiAvailable) {
    setCommand(`启动服务后可编辑内容；当前可手动编辑 resumes/${resumeId}/content/zh/*.tex`);
    return;
  }
  state.selectedResume = resumeId;
  state.previewUrl = "";
  previewFrame.removeAttribute("src");
  setPreviewStatus("未生成");
  state.activeContent = await api(`/api/resumes/${encodeURIComponent(resumeId)}/content`);
  setWorkflowStep(2);
  renderContentEditor();
  editorPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  schedulePreview(300);
}

function collectEditorPayload() {
  const sections = [...sectionEditors.querySelectorAll("textarea")].map((textarea) => ({
    file: textarea.name,
    text: textarea.value,
  }));
  return {
    sections,
    photoSource: photoSourceInput.value.trim(),
    pageLimit: pageLimitInput.value,
  };
}

async function saveActiveContent(options = {}) {
  if (!state.selectedResume || !state.activeContent) return null;

  if (!state.apiAvailable) {
    setCommand("启动服务后可保存内容。");
    return null;
  }

  const result = await api(`/api/resumes/${encodeURIComponent(state.selectedResume)}/content`, {
    method: "PUT",
    body: JSON.stringify(collectEditorPayload()),
  });
  state.activeContent = result.content;
  if (!options.silent) {
    setWorkflowStep(2);
    setCommand(`Saved content for ${state.selectedResume}.`);
    renderContentEditor();
  }
  return result.content;
}

async function saveResumeContent(event) {
  event.preventDefault();
  await saveActiveContent();
}

function schedulePreview(delay = 1200) {
  if (!state.selectedResume || !state.activeContent) return;
  clearTimeout(state.previewTimer);
  setPreviewStatus("等待更新");
  state.previewTimer = setTimeout(() => {
    previewResume({ saveFirst: true }).catch((error) => {
      setPreviewStatus("预览失败");
      setCommand(error.message);
    });
  }, delay);
}

async function previewResume(options = {}) {
  if (!state.selectedResume) return;

  if (!state.apiAvailable) {
    setCommand(`./scripts/build.ps1 -Resume ${state.selectedResume}`);
    return;
  }

  if (state.previewInFlight) {
    state.previewQueued = true;
    return;
  }

  state.previewInFlight = true;
  setPreviewStatus("生成中");
  try {
    if (options.saveFirst && state.activeContent) {
      await saveActiveContent({ silent: true });
    }
    const result = await api("/api/preview", {
      method: "POST",
      body: JSON.stringify({ resume: state.selectedResume }),
    });
    if (result.pdfUrl) {
      state.previewUrl = result.pdfUrl;
      previewFrame.src = result.pdfUrl;
      openPreviewButton.disabled = false;
      setPreviewStatus("已更新", true);
    } else {
      setPreviewStatus("未生成");
    }
    setCommand(summarizeBuildMessage(result.message));
  } finally {
    state.previewInFlight = false;
    if (state.previewQueued) {
      state.previewQueued = false;
      schedulePreview(250);
    }
  }
}

async function buildResume(resumeId) {
  if (!state.apiAvailable) {
    setCommand(`./scripts/build.ps1 -Resume ${resumeId}`);
    return;
  }

  const result = await api("/api/build", {
    method: "POST",
    body: JSON.stringify({ resume: resumeId }),
  });
  setWorkflowStep(3);
  setCommand(summarizeBuildMessage(result.message));
}

function openPreviewPdf() {
  if (!state.previewUrl) return;
  window.open(state.previewUrl, "_blank");
}

for (const tab of document.querySelectorAll(".tab")) {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".form").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`[data-form="${tab.dataset.tab}"]`).classList.add("active");
  });
}

document.querySelector("#resumeForm").addEventListener("submit", (event) => {
  submitResume(event).catch((error) => setCommand(error.message));
});
document.querySelector("#templateForm").addEventListener("submit", (event) => {
  submitTemplate(event).catch((error) => setCommand(error.message));
});
document.querySelector("#importForm").addEventListener("submit", (event) => {
  submitImport(event).catch((error) => setCommand(error.message));
});
document.querySelector("#contentForm").addEventListener("submit", (event) => {
  saveResumeContent(event).catch((error) => setCommand(error.message));
});
document.querySelector("#refreshButton").addEventListener("click", () => {
  loadCatalog().catch((error) => setCommand(error.message));
});
document.querySelector("#chooseImportSourceButton").addEventListener("click", () => {
  chooseLocalSource().catch((error) => setCommand(error.message));
});
document.querySelector("#choosePhotoButton").addEventListener("click", () => {
  choosePhotoSource().catch((error) => setCommand(error.message));
});
document.querySelector("#openDistButton").addEventListener("click", () => {
  openDistFolder().catch((error) => setCommand(error.message));
});
previewButton.addEventListener("click", () => {
  previewResume({ saveFirst: true }).catch((error) => {
    setPreviewStatus("预览失败");
    setCommand(error.message);
  });
});
openPreviewButton.addEventListener("click", openPreviewPdf);
pageLimitInput.addEventListener("input", () => schedulePreview());
photoSourceInput.addEventListener("input", () => schedulePreview());

setWorkflowStep(0);
loadCatalog().catch((error) => setCommand(error.message));
