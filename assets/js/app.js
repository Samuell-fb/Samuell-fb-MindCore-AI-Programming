(() => {
  "use strict";
  const config = window.MINDCORE_CONFIG || {};
  const state = { files: [], view: "workspace", toastTimer: null };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const viewNames = { workspace: "Espacio de trabajo", skills: "Skills de IA", files: "Mis archivos", memory: "Memoria", models: "Modelos de IA" };

  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => element.classList.remove("visible"), 3000);
  }

  function navigate(view) {
    if (!viewNames[view]) return;
    state.view = view;
    $$("[data-view]").forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    $$("[data-view-panel]").forEach((panel) => {
      const active = panel.dataset.viewPanel === view;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
    $("#breadcrumb-current").textContent = viewNames[view];
    $("#sidebar").classList.remove("sidebar-open");
  }
  $$("[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
  $("#menu-button").addEventListener("click", () => $("#sidebar").classList.toggle("sidebar-open"));
  $("#help-button").addEventListener("click", () => toast("La documentación inicial está en el README del repositorio."));
  $("#create-skill").addEventListener("click", () => toast("El editor de Skills personalizadas se habilitará en la fase 4."));
  $("#clear-chat").addEventListener("click", () => {
    $("#chat-log").replaceChildren();
    toast("Vista de conversación reiniciada. No se había guardado información.");
  });

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "Tamaño desconocido";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function renderAttachmentTray() {
    const tray = $("#file-tray");
    tray.replaceChildren();
    tray.hidden = state.files.length === 0;
    state.files.forEach((file, index) => {
      const chip = document.createElement("div");
      chip.className = "file-chip";
      const name = document.createElement("span");
      name.textContent = file.name + " · " + formatBytes(file.size);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.setAttribute("aria-label", "Quitar " + file.name);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        state.files.splice(index, 1);
        renderAttachmentTray();
        renderFileList();
      });
      chip.append(name, remove);
      tray.append(chip);
    });
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    state.files.push(...incoming);
    renderAttachmentTray();
    renderFileList();
    toast(incoming.length + " archivo(s) añadido(s) a la vista previa local.");
  }
  $("#attach-button").addEventListener("click", () => $("#file-picker").click());
  $("#file-picker").addEventListener("change", (event) => { addFiles(event.target.files); event.target.value = ""; });
  $("#files-add-button").addEventListener("click", () => $("#files-picker").click());
  $("#files-browse-button").addEventListener("click", () => $("#files-picker").click());
  $("#files-picker").addEventListener("change", (event) => { addFiles(event.target.files); event.target.value = ""; });

  const uploadZone = $("#upload-zone");
  ["dragenter", "dragover"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadZone.classList.remove("dragging");
  }));
  uploadZone.addEventListener("drop", (event) => addFiles(event.dataTransfer.files));

  function renderFileList() {
    const list = $("#file-list");
    $("#file-count").textContent = state.files.length + (state.files.length === 1 ? " elemento" : " elementos");
    list.replaceChildren();
    if (!state.files.length) {
      const empty = document.createElement("div");
      empty.className = "empty-files";
      const symbol = document.createElement("span"); symbol.textContent = "▤";
      const title = document.createElement("strong"); title.textContent = "Aún no hay archivos";
      const description = document.createElement("p"); description.textContent = "Los archivos que selecciones aparecerán aquí durante esta sesión.";
      empty.append(symbol, title, description); list.append(empty); return;
    }
    state.files.forEach((file, index) => {
      const row = document.createElement("div"); row.className = "file-row";
      const icon = document.createElement("div"); icon.className = "file-row-icon"; icon.textContent = "▤";
      const copy = document.createElement("div"); copy.className = "file-row-copy";
      const name = document.createElement("strong"); name.textContent = file.name;
      const detail = document.createElement("small"); detail.textContent = (file.type || "Tipo no especificado") + " · " + formatBytes(file.size);
      copy.append(name, detail);
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Quitar";
      remove.addEventListener("click", () => { state.files.splice(index, 1); renderFileList(); renderAttachmentTray(); });
      row.append(icon, copy, remove); list.append(row);
    });
  }

  function appendMessage(kind, text, attachments) {
    const wrapper = document.createElement("div"); wrapper.className = "chat-message " + kind;
    const bubble = document.createElement("div"); bubble.className = "message-bubble"; bubble.textContent = text;
    if (attachments && attachments.length) bubble.textContent += "\n\nAdjuntos locales: " + attachments.map((file) => file.name).join(", ");
    wrapper.append(bubble); $("#chat-log").append(wrapper);
    wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  $("#composer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#prompt-input");
    const message = input.value.trim();
    if (!message && state.files.length === 0) { toast("Escribe un mensaje o adjunta un archivo primero."); input.focus(); return; }
    const attached = state.files.slice();
    appendMessage("user", message || "He adjuntado archivos para este proyecto.", attached);
    appendMessage("assistant", "Tu mensaje quedó registrado en esta vista previa local. La respuesta de Gemini, Groq u OpenRouter se activará cuando conectemos el enrutador seguro de IA en la fase 3. No se ha enviado ningún contenido a un proveedor.");
    input.value = ""; state.files = []; renderAttachmentTray(); renderFileList();
  });

  $$("[data-prompt]").forEach((button) => button.addEventListener("click", () => {
    $("#prompt-input").value = button.dataset.prompt;
    $("#prompt-input").focus();
  }));

  $("#model-select").addEventListener("change", (event) => {
    const labels = { auto: "Enrutador automático", gemini: "Gemini", groq: "Groq", openrouter: "OpenRouter" };
    toast(labels[event.target.value] + " seleccionado. El conector real se añadirá en la fase 3.");
  });

  $("#skills-search").addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    $$(".skill-card").forEach((card) => { card.hidden = !card.textContent.toLowerCase().includes(query); });
  });
  $$(".skill-open").forEach((button) => button.addEventListener("click", () => {
    toast(button.dataset.skill + ": paquete de ejemplo. Su archivo SKILL.md está en el repositorio.");
  }));

  const authDialog = $("#auth-dialog");
  function openAuth() {
    if (typeof authDialog.showModal === "function") authDialog.showModal();
    else toast("El acceso estará disponible al configurar Supabase Auth.");
  }
  $("#auth-button").addEventListener("click", openAuth);
  $("#top-auth-button").addEventListener("click", openAuth);
  $("#close-auth").addEventListener("click", () => authDialog.close());
  $("#model-select").value = "auto";

  async function checkSupabase() {
    const pill = $("#connection-pill");
    const label = $("#connection-label");
    if (!config.supabaseUrl || !config.supabasePublishableKey) {
      label.textContent = "Falta configurar Supabase";
      return;
    }
    try {
      const response = await fetch(config.supabaseUrl + "/auth/v1/settings", {
        method: "GET", headers: { apikey: config.supabasePublishableKey }
      });
      if (!response.ok) throw new Error("Supabase respondió " + response.status);
      pill.classList.add("online");
      label.textContent = "Supabase conectado";
    } catch (error) {
      label.textContent = "Supabase configurado";
      pill.title = "No se pudo verificar la conexión: " + error.message;
    }
  }
  renderFileList();
  checkSupabase();
})();