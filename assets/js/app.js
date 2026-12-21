(() => {
  "use strict";

  const config = window.MINDCORE_CONFIG || {};
  const modelCatalog = Array.isArray(window.MINDCORE_MODELS) ? window.MINDCORE_MODELS : [];
  const state = {
    files: [],
    view: "workspace",
    toastTimer: null,
    supabase: null,
    user: null,
    authMode: "login",
    captchaToken: "",
    turnstileWidgetId: null,
    selectedModel: "auto",
    personalSkills: [],
    catalogSkills: [],
    plugins: []
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const viewNames = {
    workspace: "Espacio de trabajo",
    skills: "Skills de IA",
    files: "Mis archivos",
    memory: "Memoria",
    models: "Modelos de IA",
    plugins: "Complementos"
  };

  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => element.classList.remove("visible"), 3200);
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
    const crumb = $("#breadcrumb-current");
    if (crumb) crumb.textContent = viewNames[view];
    $("#sidebar")?.classList.remove("sidebar-open");
    if (view === "skills") loadPersonalSkills();
    if (view === "plugins") loadPlugins();
  }

  $$("[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
  $("#menu-button")?.addEventListener("click", () => $("#sidebar")?.classList.toggle("sidebar-open"));
  $("#help-button")?.addEventListener("click", () => toast("Consulta README.md y docs/ para ver la arquitectura y la configuración."));

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "Tamaño desconocido";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }

  function renderAttachmentTray() {
    const tray = $("#file-tray");
    if (!tray) return;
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
    toast(incoming.length + " archivo(s) añadido(s) a la vista previa local. Todavía no se han subido.");
  }

  $("#attach-button")?.addEventListener("click", () => $("#file-picker")?.click());
  $("#file-picker")?.addEventListener("change", (event) => {
    addFiles(event.target.files);
    event.target.value = "";
  });
  $("#files-add-button")?.addEventListener("click", () => $("#files-picker")?.click());
  $("#files-browse-button")?.addEventListener("click", () => $("#files-picker")?.click());
  $("#files-picker")?.addEventListener("change", (event) => {
    addFiles(event.target.files);
    event.target.value = "";
  });

  const uploadZone = $("#upload-zone");
  if (uploadZone) {
    ["dragenter", "dragover"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      uploadZone.classList.add("dragging");
    }));
    ["dragleave", "drop"].forEach((eventName) => uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      uploadZone.classList.remove("dragging");
    }));
    uploadZone.addEventListener("drop", (event) => addFiles(event.dataTransfer.files));
  }

  function renderFileList() {
    const list = $("#file-list");
    const count = $("#file-count");
    if (!list || !count) return;
    count.textContent = state.files.length + (state.files.length === 1 ? " elemento" : " elementos");
    list.replaceChildren();
    if (!state.files.length) {
      const empty = document.createElement("div");
      empty.className = "empty-files";
      const symbol = document.createElement("span"); symbol.textContent = "▤";
      const title = document.createElement("strong"); title.textContent = "Aún no hay archivos";
      const description = document.createElement("p"); description.textContent = "Los archivos seleccionados aparecerán aquí durante esta sesión.";
      empty.append(symbol, title, description);
      list.append(empty);
      return;
    }
    state.files.forEach((file, index) => {
      const row = document.createElement("div"); row.className = "file-row";
      const icon = document.createElement("div"); icon.className = "file-row-icon"; icon.textContent = "▤";
      const copy = document.createElement("div"); copy.className = "file-row-copy";
      const name = document.createElement("strong"); name.textContent = file.name;
      const detail = document.createElement("small"); detail.textContent = (file.type || "Tipo no especificado") + " · " + formatBytes(file.size);
      copy.append(name, detail);
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Quitar";
      remove.addEventListener("click", () => {
        state.files.splice(index, 1);
        renderFileList();
        renderAttachmentTray();
      });
      row.append(icon, copy, remove);
      list.append(row);
    });
  }

  function appendMessage(kind, message, attachments) {
    const wrapper = document.createElement("div");
    wrapper.className = "chat-message " + kind;
    const bubble = document.createElement("div");
    bubble.className = "message-bubble";
    bubble.textContent = message;
    if (attachments && attachments.length) {
      bubble.textContent += "\n\nAdjuntos locales: " + attachments.map((file) => file.name).join(", ");
    }
    wrapper.append(bubble);
    $("#chat-log")?.append(wrapper);
    wrapper.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return wrapper;
  }

  function verifiedModels() {
    return modelCatalog.filter((model) => model.status === "verified" && model.apiModelId);
  }

  function chosenModel() {
    if (state.selectedModel === "auto") return modelCatalog.find((model) => model.key === "gemini-3.8-flash" && model.apiModelId) || verifiedModels()[0] || null;
    return modelCatalog.find((model) => model.key === state.selectedModel && model.apiModelId) || null;
  }

  function renderModels() {
    const select = $("#model-select");
    const grid = $("#models-grid");
    if (!select || !grid) return;

    select.replaceChildren();
    const auto = document.createElement("option");
    auto.value = "auto";
    auto.textContent = "Auto · Gemini 3.8 Flash";
    select.append(auto);

    modelCatalog.forEach((model) => {
      const option = document.createElement("option");
      option.value = model.key;
      option.textContent = model.name + " · " + model.provider;
      option.disabled = !model.apiModelId;
      select.append(option);
    });
    select.value = state.selectedModel;

    const brandClass = { gemini: "gemini-brand", groq: "groq-brand", openrouter: "openrouter-brand" };
    const brandLetter = { gemini: "G", groq: "ϟ", openrouter: "O" };
    grid.replaceChildren();
    modelCatalog.forEach((model) => {
      const card = document.createElement("article");
      card.className = "model-card";
      const brand = document.createElement("div");
      brand.className = "model-brand " + (brandClass[model.providerKey] || "groq-brand");
      brand.textContent = brandLetter[model.providerKey] || "AI";

      const copy = document.createElement("div");
      copy.className = "model-card-copy";
      const provider = document.createElement("small");
      provider.className = "model-provider-label";
      provider.textContent = model.provider;

      const title = document.createElement("h3");
      title.textContent = model.name;
      const description = document.createElement("p");
      description.textContent = model.description;

      const context = document.createElement("small");
      context.className = "model-context-label";
      context.textContent = (model.contextLabel || "Contexto no publicado") +
        (model.priceLabel ? " · " + model.priceLabel : "");

      const useCase = document.createElement("small");
      useCase.className = "model-use-label";
      useCase.textContent = "Mejor uso: " + (model.useCase || "General");

      const status = document.createElement("span");
      status.className = "model-state";
      status.textContent = model.status === "verified"
        ? "ID verificado · conexión API pendiente"
        : "Pendiente de verificar";
      card.append(brand, copy);
      copy.append(provider, title, description, context, useCase, status);
      if (!model.apiModelId) card.classList.add("model-unavailable");
      grid.append(card);
    });

    const count = $("#model-count");
    if (count) count.textContent = verifiedModels().length + " MODELOS CON ID VERIFICADO";
  }
  $("#model-select")?.addEventListener("change", (event) => {
    state.selectedModel = event.target.value;
    const model = chosenModel();
    const chip = $(".model-chip");
    if (chip) chip.textContent = model ? model.name : "Sin modelo válido";
    toast(model ? model.name + " seleccionado. La conexión del proveedor se activará al desplegar ai-gateway y configurar la API key." : "Selecciona un modelo verificado.");
  });

  $("#clear-chat")?.addEventListener("click", () => {
    const log = $("#chat-log");
    if (log) log.replaceChildren();
    toast("Vista de conversación reiniciada. El historial aún no se guarda.");
  });

  async function sendToAiGateway(message) {
    if (!config.aiGatewayEnabled) {
      return "El enrutador de IA todavía no está activado. El código de ai-gateway ya está en GitHub, pero falta configurar sus secretos y desplegar la función en Supabase.";
    }
    if (!state.supabase || !state.user) {
      openAuth();
      throw new Error("Inicia sesión antes de usar el asistente.");
    }
    const model = chosenModel();
    if (!model) throw new Error("El modelo seleccionado todavía no tiene un ID API verificado.");
    const { data, error } = await state.supabase.functions.invoke("ai-gateway", {
      body: { model: model.apiModelId, messages: [{ role: "user", content: message }] }
    });
    if (error) throw new Error(error.message || "No se pudo contactar con ai-gateway.");
    if (!data || typeof data.text !== "string") throw new Error(data?.error || "Respuesta no válida del proveedor.");
    return data.text;
  }

  $("#composer-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = $("#prompt-input");
    const message = input.value.trim();
    if (!message && state.files.length === 0) {
      toast("Escribe un mensaje o adjunta un archivo primero.");
      input.focus();
      return;
    }
    if (!message) {
      toast("La carga real de archivos todavía está pendiente. Escribe una instrucción para continuar.");
      return;
    }
    const attached = state.files.slice();
    appendMessage("user", message, attached);
    input.value = "";
    state.files = [];
    renderAttachmentTray();
    renderFileList();

    const pending = appendMessage("assistant", "Procesando solicitud...");
    try {
      const response = await sendToAiGateway(message);
      pending.querySelector(".message-bubble").textContent = response;
    } catch (error) {
      pending.querySelector(".message-bubble").textContent = "No se pudo completar la solicitud: " + error.message;
    }
  });

  $$("[data-prompt]").forEach((button) => button.addEventListener("click", () => {
    $("#prompt-input").value = button.dataset.prompt;
    $("#prompt-input").focus();
  }));

  function slugify(value) {
    return String(value || "")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
      .slice(0, 80) || "skill-personalizada";
  }

  function parseSkillMarkdown(markdown) {
    const source = String(markdown || "").replace(/^\uFEFF/, "").trim();
    let name = "";
    let description = "";
    let instructions = source;
    const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
    if (match) {
      const frontmatter = match[1];
      instructions = match[2].trim();
      const nameMatch = frontmatter.match(/^name:\s*["']?(.+?)["']?\s*$/m);
      const descMatch = frontmatter.match(/^description:\s*["']?(.+?)["']?\s*$/m);
      name = nameMatch ? nameMatch[1].trim() : "";
      description = descMatch ? descMatch[1].trim() : "";
    }
    if (!name) {
      const heading = instructions.match(/^#\s+(.+)$/m);
      name = heading ? heading[1].trim() : "";
    }
    if (!description) {
      const firstParagraph = instructions.split(/\n\s*\n/).find((part) => part.trim() && !part.trim().startsWith("#"));
      description = firstParagraph ? firstParagraph.replace(/\s+/g, " ").trim().slice(0, 500) : "Skill importada desde Markdown.";
    }
    return { name: name.slice(0, 100), description: description.slice(0, 500), instructions };
  }

  function buildSkillCard(skill, isBuiltin = false) {
    const card = document.createElement("article");
    card.className = "skill-card " + (isBuiltin ? "catalog-skill-card" : "personal-skill-card");
    card.dataset.customSkill = isBuiltin ? "false" : "true";
    card.dataset.catalogSkill = isBuiltin ? "true" : "false";
    const top = document.createElement("div"); top.className = "skill-card-top";
    const icon = document.createElement("span"); icon.className = "skill-large-icon " + (isBuiltin ? "cyan" : "purple"); icon.textContent = isBuiltin ? "✦" : "✳";
    const category = document.createElement("span"); category.className = "skill-category"; category.textContent = isBuiltin ? "CATÁLOGO OFICIAL" : "MI BIBLIOTECA";
    top.append(icon, category);
    const title = document.createElement("h3"); title.textContent = skill.name;
    const description = document.createElement("p"); description.textContent = skill.description || "Skill personalizada.";
    const tags = document.createElement("div"); tags.className = "skill-tags";
    (isBuiltin ? ["Integrada", "MindCore", "Markdown"] : ["Personal", "Supabase", "Markdown"]).forEach((tag) => {
      const item = document.createElement("span"); item.textContent = tag; tags.append(item);
    });
    const footer = document.createElement("div"); footer.className = "skill-card-footer";
    const label = document.createElement("span"); label.className = "built-in-label";
    label.textContent = isBuiltin ? "● SINCRONIZADA DESDE GITHUB" : "● GUARDADA EN SUPABASE";
    const details = document.createElement("button"); details.type = "button"; details.className = "text-action";
    details.textContent = "Ver instrucciones ↗";
    details.addEventListener("click", () => {
      const dialog = document.createElement("dialog");
      dialog.className = "auth-dialog";
      const close = document.createElement("button"); close.type = "button"; close.className = "icon-button"; close.textContent = "×";
      close.addEventListener("click", () => dialog.close());
      const titleNode = document.createElement("h2"); titleNode.textContent = skill.name;
      const pre = document.createElement("pre"); pre.className = "skill-preview"; pre.textContent = skill.instructions_md || "";
      dialog.append(close, titleNode, pre);
      document.body.append(dialog);
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      dialog.showModal();
    });
    footer.append(label, details);
    card.append(top, title, description, tags, footer);
    return card;
  }

  async function loadPersonalSkills() {
    const grid = $("#skills-grid");
    if (!grid) return;
    $$("[data-custom-skill='true'], [data-catalog-skill='true']", grid).forEach((item) => item.remove());
    if (!state.supabase || !state.user) {
      updateSkillCount();
      return;
    }

    const [catalogResult, personalResult] = await Promise.all([
      state.supabase.from("skills")
        .select("id,slug,name,description,instructions_md,created_at")
        .eq("origin", "builtin")
        .eq("is_public", true)
        .order("name", { ascending: true }),
      state.supabase.from("skills")
        .select("id,slug,name,description,instructions_md,created_at")
        .eq("owner_id", state.user.id)
        .eq("origin", "custom")
        .order("created_at", { ascending: false })
    ]);

    if (catalogResult.error) {
      toast("No se pudo consultar el catálogo de Skills: " + catalogResult.error.message);
    } else {
      state.catalogSkills = catalogResult.data || [];
      if (state.catalogSkills.length) {
        $$(".skill-card:not([data-custom-skill='true'])", grid).forEach((item) => item.remove());
        state.catalogSkills.forEach((skill) => grid.append(buildSkillCard(skill, true)));
      }
    }

    if (personalResult.error) {
      toast("No se pudo cargar tu biblioteca personal: " + personalResult.error.message);
      return;
    }
    state.personalSkills = personalResult.data || [];
    state.personalSkills.forEach((skill) => grid.append(buildSkillCard(skill, false)));
    updateSkillCount();
  }

  function pluginEmpty(message, title = "Catálogo de complementos") {
    const grid = $("#plugins-grid");
    if (!grid) return;
    grid.replaceChildren();
    const empty = document.createElement("div");
    empty.className = "empty-plugins";
    const icon = document.createElement("span");
    icon.textContent = "⌘";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const description = document.createElement("p");
    description.textContent = message;
    empty.append(icon, heading, description);
    grid.append(empty);
  }

  function buildPluginCard(plugin) {
    const card = document.createElement("article");
    card.className = "plugin-card";
    const header = document.createElement("div");
    header.className = "plugin-card-header";
    const icon = document.createElement("span");
    icon.className = "plugin-card-icon";
    icon.textContent = plugin.category === "storage" ? "▤" : plugin.category === "ai" ? "✦" : "⌘";
    const stateLabel = document.createElement("span");
    stateLabel.className = "plugin-state";
    stateLabel.textContent = plugin.origin === "builtin" ? "INTEGRADO" : "PERSONAL";
    header.append(icon, stateLabel);

    const name = document.createElement("h3");
    name.textContent = plugin.name;
    const description = document.createElement("p");
    description.textContent = plugin.description || "Complemento sin descripción.";
    const metadata = document.createElement("div");
    metadata.className = "plugin-meta";
    const provider = document.createElement("span");
    provider.textContent = plugin.provider || "Comunidad";
    const category = document.createElement("span");
    category.textContent = plugin.category || "Integración";
    const auth = document.createElement("span");
    const authNames = {
      none: "Sin credenciales",
      api_key: "Requiere API key",
      oauth2: "OAuth 2.0",
      service_token: "Token de servicio"
    };
    auth.textContent = authNames[plugin.auth_type] || "Permisos pendientes";
    metadata.append(provider, category, auth);
    card.append(header, name, description, metadata);

    const links = document.createElement("div");
    links.className = "plugin-card-links";
    for (const [label, rawUrl] of [
      ["Sitio web", plugin.website_url],
      ["Documentación", plugin.documentation_url]
    ]) {
      if (!rawUrl) continue;
      try {
        const url = new URL(rawUrl);
        if (url.protocol !== "https:") continue;
        const link = document.createElement("a");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = label + " ↗";
        links.append(link);
      } catch {
        // Ignore malformed catalogue URLs.
      }
    }
    card.append(links);
    return card;
  }

  async function loadPlugins() {
    const count = $("#plugins-count");
    const status = $("#plugins-status");
    const grid = $("#plugins-grid");
    if (!grid) return;

    if (!state.supabase) {
      if (status) status.textContent = "SUPABASE PENDIENTE";
      if (count) count.textContent = "CATÁLOGO NO DISPONIBLE";
      pluginEmpty("Conecta Supabase para consultar el catálogo de complementos.");
      return;
    }

    if (!state.user) {
      if (status) status.textContent = "INICIA SESIÓN";
      if (count) count.textContent = "CATÁLOGO PRIVADO";
      pluginEmpty("Inicia sesión para consultar los complementos públicos y los complementos privados de tu cuenta.");
      return;
    }

    if (status) status.textContent = "CARGANDO CATÁLOGO";
    const { data, error } = await state.supabase
      .from("plugins")
      .select("id,owner_id,slug,name,description,provider,category,auth_type,website_url,documentation_url,origin,status,visibility")
      .order("name", { ascending: true });

    if (error) {
      const missingSchema = error.code === "42P01" || error.code === "PGRST205" ||
        /relation .*plugins.* does not exist|plugins.*schema cache/i.test(error.message || "");
      const permissionDenied = error.code === "42501" || /permission denied/i.test(error.message || "");
      if (status) status.textContent = missingSchema ? "ESQUEMA POR ACTUALIZAR" : permissionDenied ? "PERMISOS PENDIENTES" : "ERROR DEL CATÁLOGO";
      if (count) count.textContent = "NO SE PUDO CARGAR";
      const message = missingSchema
        ? "Supabase todavía no reconoce public.plugins desde su API. Comprueba que la migración esté aplicada y recarga la página."
        : permissionDenied
        ? "La cuenta no tiene permisos para consultar el catálogo. Revisa la sesión y las políticas RLS."
        : "No se pudo cargar el catálogo. Detalle: " + String(error.message || "error desconocido");
      pluginEmpty(message, "No se pudo conectar al catálogo de complementos");
      return;
    }

    state.plugins = (data || []).filter((plugin) =>
      (plugin.origin === "builtin" && plugin.status === "active" && plugin.visibility === "public") ||
      plugin.owner_id === state.user.id
    );
    grid.replaceChildren();
    if (!state.plugins.length) {
      pluginEmpty("Todavía no hay complementos aprobados. Los complementos personalizados aparecerán después de registrarlos y pasar la revisión.");
    } else {
      state.plugins.forEach((plugin) => grid.append(buildPluginCard(plugin)));
    }
    if (status) status.textContent = "CATÁLOGO CONECTADO";
    if (count) count.textContent = state.plugins.length + " COMPLEMENTOS";
  }

  const pluginDialog = $("#plugin-dialog");
  $("#create-plugin")?.addEventListener("click", () => {
    if (!state.user) {
      openAuth();
      toast("Inicia sesión para registrar un complemento.");
      return;
    }
    if (typeof pluginDialog?.showModal === "function") pluginDialog.showModal();
  });

  function optionalHttpsUrl(value, label) {
    const clean = String(value || "").trim();
    if (!clean) return null;
    let parsed;
    try {
      parsed = new URL(clean);
    } catch {
      throw new Error(label + " no es una URL válida.");
    }
    if (parsed.protocol !== "https:") {
      throw new Error(label + " debe comenzar con https://");
    }
    return parsed.href;
  }

  $("#plugin-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.supabase || !state.user) {
      openAuth();
      return;
    }

    const form = $("#plugin-form");
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;

    try {
      const name = $("#plugin-name").value.trim().slice(0, 120);
      const description = $("#plugin-description").value.trim().slice(0, 2000);
      if (name.length < 2 || description.length < 12) {
        throw new Error("Escribe un nombre y una descripción más completa.");
      }

      const websiteUrl = optionalHttpsUrl($("#plugin-website").value, "El sitio web");
      const docsUrl = optionalHttpsUrl($("#plugin-docs").value, "La documentación");
      const { error } = await state.supabase.from("plugins").insert({
        owner_id: state.user.id,
        slug: slugify(name),
        name,
        description,
        provider: $("#plugin-provider").value.trim().slice(0, 120) || "Comunidad",
        category: $("#plugin-category").value,
        auth_type: $("#plugin-auth-type").value,
        website_url: websiteUrl,
        documentation_url: docsUrl,
        origin: "custom",
        status: "pending",
        visibility: "private"
      });

      if (error) {
        if (error.code === "42P01" || error.code === "PGRST205" || /plugins.*schema cache|relation .*plugins.* does not exist/i.test(error.message || "")) {
          throw new Error("La tabla public.plugins todavía no existe. Primero hay que aprobar y aplicar la migración 0003_plugin_catalog.sql.");
        }
        throw new Error(error.message || "No se pudo guardar el complemento.");
      }

      form.reset();
      pluginDialog.close();
      toast("Complemento guardado como privado y pendiente de revisión.");
      await loadPlugins();
    } catch (error) {
      toast(error.message || "No se pudo registrar el complemento.");
    } finally {
      submit.disabled = false;
    }
  });

  $("#plugins-search")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    $$(".plugin-card", $("#plugins-grid")).forEach((card) => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  });

  function updateSkillCount() {
    const count = $("#skill-count");
    if (!count) return;
    const builtins = state.catalogSkills.length || 4;
    count.textContent = (builtins + state.personalSkills.length) + " SKILLS";
  }

  async function saveSkill(name, description, instructions) {
    if (!state.supabase || !state.user) {
      openAuth();
      throw new Error("Inicia sesión para guardar Skills en tu cuenta.");
    }
    const cleanName = String(name || "").trim().slice(0, 100);
    const cleanDescription = String(description || "").trim().slice(0, 500);
    const cleanInstructions = String(instructions || "").trim();
    if (!cleanName || !cleanDescription || cleanInstructions.length < 20) {
      throw new Error("Completa nombre, descripción e instrucciones (mínimo 20 caracteres).");
    }
    if (cleanInstructions.length > 30000) throw new Error("Las instrucciones superan el máximo de 30 KB.");
    const { error } = await state.supabase.from("skills").insert({
      owner_id: state.user.id,
      slug: slugify(cleanName),
      name: cleanName,
      description: cleanDescription,
      instructions_md: cleanInstructions,
      origin: "custom",
      is_public: false
    });
    if (error) throw new Error(error.message);
    await loadPersonalSkills();
    return true;
  }

  const skillDialog = $("#skill-dialog");
  $("#create-skill")?.addEventListener("click", () => {
    if (typeof skillDialog?.showModal === "function") skillDialog.showModal();
  });

  $("#skill-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = $("#skill-form button[type='submit']");
    submit.disabled = true;
    try {
      await saveSkill($("#skill-name").value, $("#skill-description").value, $("#skill-instructions").value);
      skillDialog.close();
      $("#skill-form").reset();
      toast("Skill guardada en tu catálogo personal de Supabase.");
    } catch (error) {
      toast(error.message);
    } finally {
      submit.disabled = false;
    }
  });

  $("#import-skill-button")?.addEventListener("click", () => $("#skill-file-picker")?.click());
  $("#skill-file-picker")?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 30000) {
      toast("El archivo SKILL.md no puede superar 30 KB.");
      return;
    }
    try {
      const parsed = parseSkillMarkdown(await file.text());
      if (!parsed.name || parsed.instructions.length < 20) {
        throw new Error("El archivo debe incluir name, description e instrucciones Markdown.");
      }
      $("#skill-name").value = parsed.name;
      $("#skill-description").value = parsed.description;
      $("#skill-instructions").value = parsed.instructions;
      skillDialog.showModal();
    } catch (error) {
      toast(error.message);
    }
  });

  $("#skills-search")?.addEventListener("input", (event) => {
    const query = event.target.value.trim().toLowerCase();
    $$(".skill-card", $("#skills-grid")).forEach((card) => {
      card.hidden = !card.textContent.toLowerCase().includes(query);
    });
  });

  const authDialog = $("#auth-dialog");
  function openAuth() {
    if (typeof authDialog?.showModal === "function") authDialog.showModal();
    else toast("El acceso se configura con Supabase Auth.");
  }
  $("#auth-button")?.addEventListener("click", openAuth);
  $("#top-auth-button")?.addEventListener("click", openAuth);
  $("#close-auth")?.addEventListener("click", () => authDialog.close());

  function updateAuthMode() {
    const isSignup = state.authMode === "signup";
    const isRecovery = state.authMode === "recovery";
    const isReset = state.authMode === "reset";
    const identifier = $("#account-email");
    const identifierLabel = $("#account-identifier-label");
    const passwordField = $("#account-password");
    const passwordLabel = $('label[for="account-password"]');
    const turnstileContainer = $("#turnstile-container");

    $("#auth-title").textContent = isSignup
      ? "Crea tu cuenta."
      : isRecovery
      ? "Recupera tu cuenta."
      : isReset
      ? "Establece una contraseña nueva."
      : "Accede a tu espacio.";
    $("#auth-description").textContent = isSignup
      ? "Regístrate con correo y contraseña. Supabase asignará un número de usuario único."
      : isRecovery
      ? "Escribe el correo que usaste al registrarte. Enviaremos un enlace de recuperación."
      : isReset
      ? "El enlace fue validado. Elige una contraseña nueva para tu cuenta."
      : "Inicia sesión con tu número de usuario y tu contraseña.";

    $("#display-name-wrap").hidden = !isSignup;
    $("#auth-submit").textContent = isSignup
      ? "Crear cuenta"
      : isRecovery
      ? "Enviar enlace"
      : isReset
      ? "Actualizar contraseña"
      : "Iniciar sesión";
    $("#auth-submit").hidden = false;
    $("#auth-mode-toggle").hidden = isReset;
    $("#auth-mode-toggle").textContent = isSignup
      ? "¿Ya tienes cuenta? Iniciar sesión"
      : isRecovery
      ? "Volver a iniciar sesión"
      : "¿Aún no tienes cuenta? Crear una";
    $("#auth-forgot-password").hidden = state.authMode !== "login";

    identifier.hidden = isReset;
    if (identifierLabel) identifierLabel.hidden = isReset;
    identifier.disabled = isReset;
    identifier.required = !isReset;
    passwordField.hidden = isRecovery;
    if (passwordLabel) passwordLabel.hidden = isRecovery;
    passwordField.required = !isRecovery;
    passwordField.placeholder = isReset ? "Nueva contraseña" : "Mínimo 8 caracteres";
    $("#auth-signout").hidden = !isReset && !state.user ? true : isReset;

    if (turnstileContainer) turnstileContainer.hidden = isReset;
    if (!config.turnstileSiteKey && !isReset) {
      $("#auth-message").textContent = "Cloudflare Turnstile todavía no está configurado. Registro, acceso y recuperación requieren la Site Key y la clave secreta en sus paneles.";
    } else {
      $("#auth-message").textContent = isRecovery
        ? "El enlace se enviará al correo asociado a tu cuenta."
        : isSignup
        ? "Usa un correo válido para confirmar y recuperar tu cuenta."
        : isReset
        ? "Tu contraseña nueva debe tener al menos 8 caracteres."
        : "Tu número de usuario es el identificador que recibiste al registrarte.";
      if (!isReset) renderTurnstile();
    }
  }

  $("#auth-mode-toggle")?.addEventListener("click", () => {
    state.authMode = "login";
    updateAuthMode();
  });
  $("#auth-forgot-password")?.addEventListener("click", () => {
    state.authMode = "recovery";
    updateAuthMode();
  });

  function renderTurnstile() {
    const container = $("#turnstile-container");
    if (!container || !config.turnstileSiteKey) return;
    if (!window.turnstile) {
      container.textContent = "Cargando verificación CAPTCHA…";
      return;
    }
    if (state.turnstileWidgetId !== null) return;
    container.replaceChildren();
    state.turnstileWidgetId = window.turnstile.render(container, {
      sitekey: config.turnstileSiteKey,
      callback: (token) => { state.captchaToken = token; },
      "expired-callback": () => { state.captchaToken = ""; },
      "error-callback": () => { state.captchaToken = ""; toast("No se pudo completar Turnstile."); }
    });
  }

  function loadTurnstileScript() {
    if (!config.turnstileSiteKey) return;
    if (window.turnstile) {
      renderTurnstile();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = renderTurnstile;
    script.onerror = () => toast("No se pudo cargar Cloudflare Turnstile.");
    document.head.append(script);
  }

  async function refreshUser() {
    if (!state.supabase) return;
    const { data } = await state.supabase.auth.getUser();
    state.user = data?.user || null;
    const sideName = $(".sidebar-user-copy strong");
    const sideMeta = $(".sidebar-user-copy small");
    const topButton = $("#top-auth-button span:last-child");
    const identifier = $("#account-email");
    const identifierLabel = $("#account-identifier-label");

    if (state.user) {
      let display = state.user.email || "Cuenta MindCore";
      let number = "";
      const { data: profile } = await state.supabase
        .from("profiles")
        .select("user_number,display_name")
        .eq("id", state.user.id)
        .maybeSingle();

      if (profile) {
        number = String(profile.user_number || "");
        display = profile.display_name || display;
      }

      if (sideName) sideName.textContent = display;
      if (sideMeta) sideMeta.textContent = number ? "Usuario #" + number : "Cuenta activa";
      if (topButton) topButton.textContent = "Mi cuenta";
      $("#auth-mode-toggle").hidden = true;
      $("#auth-submit").hidden = true;
      $("#auth-signout").hidden = false;
      identifier.type = "email";
      identifier.inputMode = "email";
      identifier.autocomplete = "email";
      identifier.value = state.user.email || "";
      identifier.disabled = true;
      if (identifierLabel) identifierLabel.textContent = "Correo de la cuenta";
      $("#account-password").hidden = true;
      $("#account-number-note").hidden = false;
      $("#account-number-note").textContent = number
        ? "Tu número de usuario MindCore: " + number
        : "Tu perfil está sincronizándose.";
      $("#auth-title").textContent = "Tu cuenta está activa.";
      $("#auth-description").textContent = "Tu sesión está protegida por Supabase Auth.";
      await loadPersonalSkills();
    } else {
      if (sideName) sideName.textContent = "Invitado";
      if (sideMeta) sideMeta.textContent = "Inicia sesión";
      if (topButton) topButton.textContent = "Acceder";
      $("#auth-mode-toggle").hidden = false;
      $("#auth-submit").hidden = false;
      $("#auth-signout").hidden = true;
      identifier.disabled = false;
      $("#account-password").hidden = false;
      $("#account-number-note").hidden = true;
      updateAuthMode();
    }
  }

  $("#account-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.supabase) {
      toast("No se pudo inicializar Supabase.");
      return;
    }

    const button = $("#auth-submit");
    button.disabled = true;
    const identifier = $("#account-email").value.trim();
    const password = $("#account-password").value;
    const captchaToken = state.captchaToken;

    try {
      if (state.authMode === "reset") {
        const { error } = await state.supabase.auth.updateUser({ password });
        if (error) throw error;
        state.authMode = "login";
        $("#account-password").value = "";
        await refreshUser();
        authDialog.close();
        toast("Contraseña actualizada correctamente.");
      } else {
        if (!config.turnstileSiteKey || !captchaToken) {
          throw new Error("Completa primero Cloudflare Turnstile. La protección CAPTCHA aún no está configurada.");
        }

        if (state.authMode === "recovery") {
        const { error } = await state.supabase.auth.resetPasswordForEmail(identifier, {
          captchaToken
        });
        if (error) throw error;
        $("#auth-message").textContent = "Si el correo corresponde a una cuenta, recibirás las instrucciones de recuperación.";
        toast("Solicitud de recuperación enviada. Revisa tu correo.");
      } else if (state.authMode === "signup") {
        const { data, error } = await state.supabase.auth.signUp({
          email: identifier,
          password,
          options: {
            data: { display_name: $("#account-display-name").value.trim() },
            captchaToken
          }
        });
        if (error) throw error;

        if (data.session) {
          await refreshUser();
          toast("Cuenta creada correctamente.");
          authDialog.close();
        } else {
          $("#auth-message").textContent = "Cuenta creada. Revisa tu correo y confirma la dirección antes de iniciar sesión.";
          toast("Te enviamos un correo de confirmación.");
        }
      } else {
        const { data, error } = await state.supabase.functions.invoke("login-by-number", {
          body: {
            userNumber: identifier,
            password,
            captchaToken
          }
        });
        if (error) throw new Error("No se pudo validar el acceso. Comprueba el número, la contraseña y Turnstile.");
        if (!data?.access_token || !data?.refresh_token) {
          throw new Error(data?.message || "Número o contraseña no válidos.");
        }

        const { error: sessionError } = await state.supabase.auth.setSession({
          access_token: data.access_token,
          refresh_token: data.refresh_token
        });
        if (sessionError) throw sessionError;

        await refreshUser();
        toast("Sesión iniciada con tu número de usuario.");
        authDialog.close();
        }
      }
    } catch (error) {
      toast(error.message || "No se pudo completar la autenticación.");
    } finally {
      if (window.turnstile && state.turnstileWidgetId !== null) {
        window.turnstile.reset(state.turnstileWidgetId);
      }
      state.captchaToken = "";
      button.disabled = false;
    }
  });

  $("#auth-signout")?.addEventListener("click", async () => {
    const { error } = await state.supabase.auth.signOut();
    if (error) {
      toast(error.message);
      return;
    }
    state.user = null;
    await refreshUser();
    authDialog.close();
    toast("Sesión cerrada.");
  });

  function initSupabase() {
    const sdk = window.supabase;
    if (!sdk || typeof sdk.createClient !== "function" || !config.supabaseUrl || !config.supabasePublishableKey) {
      $("#connection-label").textContent = "Supabase sin inicializar";
      return;
    }
    state.supabase = sdk.createClient(config.supabaseUrl, config.supabasePublishableKey);
    $("#connection-label").textContent = "Supabase configurado";
    state.supabase.auth.getSession().then(({ data }) => {
      if (data?.session) refreshUser();
    }).catch(() => {
      $("#connection-label").textContent = "Supabase configurado";
    });
    state.supabase.auth.onAuthStateChange((event, session) => {
      state.user = session?.user || null;
      window.setTimeout(async () => {
        await refreshUser().catch(() => {});
        if (event === "PASSWORD_RECOVERY") {
          state.authMode = "reset";
          updateAuthMode();
          if (!authDialog.open) authDialog.showModal();
        }
      }, 0);
    });
    fetch(config.supabaseUrl + "/auth/v1/settings", {
      headers: { apikey: config.supabasePublishableKey }
    }).then((response) => {
      if (!response.ok) throw new Error("Supabase respondió " + response.status);
      $("#connection-pill")?.classList.add("online");
      $("#connection-label").textContent = "Supabase conectado";
    }).catch(() => {
      $("#connection-label").textContent = "Supabase configurado";
    });
  }

  $("#model-select").value = "auto";
  renderModels();
  updateSkillCount();
  renderFileList();
  updateAuthMode();
  loadTurnstileScript();
  initSupabase();
})();
