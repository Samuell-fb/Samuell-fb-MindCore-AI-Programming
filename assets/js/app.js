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
    turnstileScriptLoading: false,
    selectedModel: "auto",
    personalSkills: [],
    catalogSkills: [],
    plugins: [],
    projects: [],
    selectedProjectId: "",
    projectsLoadRequestId: 0,
    projectsBusy: false,
    memories: [],
    editingMemoryId: null,
    memoryBusy: false,
    libraryFiles: [],
    libraryBusy: false,
    libraryOwnerId: null,
    previewObjectUrl: null,
    studioFiles: {},
    activeStudioFile: "index.html",
    studioDirty: false,
    studioSaving: false,
    studioOwnerId: null
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function showLanding(show) {
    const landing = $("#public-landing");
    const shell = $(".app-shell");
    if (landing) landing.hidden = !show;
    if (shell) shell.hidden = Boolean(show);
    document.body.classList.toggle("landing-active", Boolean(show));
  }
  const viewNames = {
    workspace: "Dashboard",
    chat: "Chat",
    projects: "Proyectos",
    skills: "Skills de IA",
    files: "Mis archivos",
    memory: "Memoria",
    models: "Modelos de IA",
    plugins: "Complementos",
    "code-studio": "Code Studio",
    "ai-agents": "AI Agents",
    "3d-studio": "3D Studio"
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
    if (view === "projects") loadProjects();
    if (view === "chat") renderProjectPicker();
    if (view === "skills") loadPersonalSkills();
    if (view === "plugins") loadPlugins();
    if (view === "memory") loadMemories();
    if (view === "files") loadUserFileLibrary();
    if (view === "code-studio") window.MINDCORE_CODE_STUDIO?.reload?.();
  }

  $$("[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
  $("#chat-back-button")?.addEventListener("click", () => navigate("workspace"));
  $("#chat-page-new-button")?.addEventListener("click", () => $("#chat-new-button")?.click());
  $("#menu-button")?.addEventListener("click", () => $("#sidebar")?.classList.toggle("sidebar-open"));
  $("#help-button")?.addEventListener("click", () => toast("Consulta README.md y docs/ para ver la arquitectura y la configuración."));
  $("#mobile-account-tab")?.addEventListener("click", () => $("#top-auth-button")?.click());


  function projectStorageKey(owner) {
    return "mindcore.selected-project." + owner;
  }

  function selectedProject() {
    return state.projects.find(project => project.id === state.selectedProjectId) || null;
  }

  function renderProjectPicker() {
    const select = $("#chat-project-select");
    if (!select) return;
    const current = state.selectedProjectId || "";
    select.replaceChildren();
    const none = document.createElement("option");
    none.value = "";
    none.textContent = "Sin proyecto";
    select.append(none);
    state.projects
      .filter(project => !project.is_archived || project.id === current)
      .forEach(project => {
        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.name + (project.is_archived ? " · Archivado" : "");
        if (project.is_archived) option.disabled = true;
        select.append(option);
      });
    select.value = current;
    const note = $("#chat-project-context-note");
    if (note) {
      const name = selectedProject()?.name;
      note.textContent = name
        ? "Las nuevas conversaciones se guardarán en «" + name + "»."
        : "Las nuevas conversaciones se guardarán sin proyecto.";
    }
  }

  function setSelectedProject(projectId, options = {}) {
    const id = String(projectId || "");
    const project = id ? state.projects.find(item => item.id === id) : null;
    if (id && !project) return false;
    if (project?.is_archived && !options.allowArchived) {
      toast("Ese proyecto está archivado. Reactívalo para usarlo en nuevos chats.");
      return false;
    }
    state.selectedProjectId = id;
    if (state.user?.id) {
      try {
        const key = projectStorageKey(state.user.id);
        if (id) localStorage.setItem(key, id);
        else localStorage.removeItem(key);
      } catch {}
    }
    renderProjectPicker();
    if (!options.silent) {
      toast(project ? "Proyecto seleccionado: " + project.name : "Las nuevas conversaciones no tendrán proyecto.");
    }
    return true;
  }

  window.MINDCORE_PROJECTS = {
    getSelectedId: () => selectedProject()?.is_archived ? "" : (state.selectedProjectId || ""),
    getNameForId: (id) => state.projects.find(item => item.id === id)?.name || "",
    setSelectedId: (id, options) => setSelectedProject(id, options),
    load: loadProjects
  };

  function renderProjects() {
    const host = $("#projects-grid");
    const count = $("#projects-count");
    if (!host) return;
    const query = ($("#projects-search")?.value || "").trim().toLowerCase();
    const visible = state.projects.filter(project =>
      !query || (project.name + " " + (project.description || "")).toLowerCase().includes(query)
    );
    if (count) count.textContent = state.projects.length + (state.projects.length === 1 ? " PROYECTO" : " PROYECTOS");
    host.replaceChildren();

    if (!state.user) {
      const empty = document.createElement("div");
      empty.className = "project-empty";
      empty.textContent = "Inicia sesión para crear y organizar tus proyectos privados.";
      host.append(empty);
      return;
    }
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "project-empty";
      const title = document.createElement("strong");
      title.textContent = query ? "No hay proyectos que coincidan." : "Tu espacio de proyectos está listo.";
      const detail = document.createElement("p");
      detail.textContent = query
        ? "Prueba con otro nombre o descripción."
        : "Crea un proyecto para agrupar conversaciones por tema, juego, estudio o desarrollo.";
      empty.append(title, detail);
      host.append(empty);
      return;
    }

    visible.forEach(project => {
      const card = document.createElement("article");
      card.className = "project-card glass-card" + (project.is_archived ? " is-archived" : "");
      const header = document.createElement("div");
      header.className = "project-card-header";
      const mark = document.createElement("span");
      mark.className = "project-mark " + (project.color || "violet");
      mark.textContent = "◈";
      const status = document.createElement("span");
      status.className = "project-status" + (project.is_archived ? " archived" : "");
      status.textContent = project.is_archived ? "ARCHIVADO" : "ACTIVO";
      header.append(mark, status);

      const title = document.createElement("h3");
      title.textContent = project.name;
      const description = document.createElement("p");
      description.textContent = project.description || "Espacio privado para tus conversaciones y trabajo.";
      const date = document.createElement("small");
      date.className = "project-updated";
      const stamp = new Date(project.updated_at || project.created_at);
      date.textContent = Number.isFinite(stamp.getTime())
        ? "Actualizado " + stamp.toLocaleDateString("es-GT", {day:"2-digit",month:"short",year:"numeric"})
        : "Proyecto privado";

      const actions = document.createElement("div");
      actions.className = "project-card-actions";
      const addAction = (action, label, style) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = style;
        button.dataset.projectAction = action;
        button.dataset.projectId = project.id;
        button.textContent = label;
        actions.append(button);
      };
      if (project.is_archived) addAction("restore", "Reactivar", "secondary-button");
      else addAction("open", "Usar en Chat", "primary-button");
      addAction("rename", "Renombrar", "project-text-action");
      if (!project.is_archived) addAction("archive", "Archivar", "project-text-action");
      card.append(header, title, description, date, actions);
      host.append(card);
    });
  }

  async function loadProjects() {
    const host = $("#projects-grid");
    if (!host) return;
    if (!state.supabase || !state.user) {
      state.projects = [];
      state.selectedProjectId = "";
      renderProjects();
      renderProjectPicker();
      return;
    }
    const requestId = ++state.projectsLoadRequestId;
    const owner = state.user.id;
    state.projectsBusy = true;
    const {data, error} = await state.supabase.from("projects")
      .select("id,user_id,name,description,color,is_archived,created_at,updated_at")
      .eq("user_id", owner)
      .order("updated_at", {ascending:false})
      .limit(100);
    if (requestId !== state.projectsLoadRequestId || state.user?.id !== owner) return;
    state.projectsBusy = false;
    if (error) {
      renderProjects();
      toast("No se pudieron cargar los proyectos: " + error.message);
      return;
    }
    state.projects = Array.isArray(data) ? data : [];
    if (!state.selectedProjectId) {
      try { state.selectedProjectId = localStorage.getItem(projectStorageKey(owner)) || ""; } catch {}
    }
    if (state.selectedProjectId && !state.projects.some(project => project.id === state.selectedProjectId)) {
      state.selectedProjectId = "";
    }
    if (selectedProject()?.is_archived) state.selectedProjectId = "";
    renderProjects();
    renderProjectPicker();
  }

  $("#project-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!state.supabase || !state.user) {
      openAuth();
      toast("Inicia sesión para crear proyectos privados.");
      return;
    }
    const form = event.currentTarget;
    const submit = $("#project-create-button");
    const name = String($("#project-name")?.value || "").trim();
    const description = String($("#project-description")?.value || "").trim();
    const color = String($("#project-color")?.value || "violet");
    if (!name || name.length > 100 || description.length > 500) {
      toast("Revisa el nombre y la descripción del proyecto.");
      return;
    }
    if (submit) { submit.disabled = true; submit.textContent = "Creando…"; }
    const owner = state.user.id;
    try {
      const {data,error} = await state.supabase.from("projects").insert({
        user_id: owner,
        name,
        description,
        color,
        is_archived: false
      }).select("id,user_id,name,description,color,is_archived,created_at,updated_at").single();
      if (error) throw error;
      if (state.user?.id !== owner) return;
      state.projects = [data, ...state.projects];
      setSelectedProject(data.id, {silent:true});
      form.reset();
      renderProjects();
      toast("Proyecto creado y seleccionado.");
    } catch (error) {
      toast(error?.message || "No se pudo crear el proyecto.");
    } finally {
      if (submit) { submit.disabled = false; submit.textContent = "Crear proyecto"; }
    }
  });

  $("#projects-search")?.addEventListener("input", renderProjects);
  $("#projects-grid")?.addEventListener("click", async event => {
    const button = event.target.closest("button[data-project-action]");
    if (!button || !state.supabase || !state.user) return;
    const project = state.projects.find(item => item.id === button.dataset.projectId && item.user_id === state.user.id);
    if (!project) return;
    const owner = state.user.id;
    const action = button.dataset.projectAction;
    if (action === "open") {
      setSelectedProject(project.id, {silent:true});
      window.MindCoreChat?.newConversation?.();
      navigate("chat");
      toast("Chat nuevo dentro de «" + project.name + "».");
      return;
    }
    if (action === "rename") {
      const nextName = window.prompt("Nuevo nombre del proyecto:", project.name);
      if (nextName === null) return;
      const name = nextName.trim();
      if (!name || name.length > 100) { toast("El nombre debe tener entre 1 y 100 caracteres."); return; }
      button.disabled = true;
      const {data,error} = await state.supabase.from("projects")
        .update({name,updated_at:new Date().toISOString()})
        .eq("id",project.id).eq("user_id",owner)
        .select("id,user_id,name,description,color,is_archived,created_at,updated_at").maybeSingle();
      if (state.user?.id !== owner) return;
      if (error || !data) toast("No se pudo renombrar el proyecto: " + (error?.message || "sin cambios"));
      else { state.projects = state.projects.map(item => item.id === data.id ? data : item); renderProjects(); renderProjectPicker(); toast("Nombre del proyecto actualizado."); }
      return;
    }
    if (action === "archive" || action === "restore") {
      button.disabled = true;
      const archived = action === "archive";
      const {data,error} = await state.supabase.from("projects")
        .update({is_archived:archived,updated_at:new Date().toISOString()})
        .eq("id",project.id).eq("user_id",owner)
        .select("id,user_id,name,description,color,is_archived,created_at,updated_at").maybeSingle();
      if (state.user?.id !== owner) return;
      if (error || !data) toast("No se pudo actualizar el proyecto: " + (error?.message || "sin cambios"));
      else {
        state.projects = state.projects.map(item => item.id === data.id ? data : item);
        if (archived && state.selectedProjectId === data.id) setSelectedProject("", {silent:true});
        renderProjects(); renderProjectPicker();
        toast(archived ? "Proyecto archivado. Sus conversaciones se conservaron." : "Proyecto reactivado.");
      }
    }
  });

  $("#chat-project-select")?.addEventListener("change", event => {
    setSelectedProject(event.target.value, {silent:true});
    const name = selectedProject()?.name;
    toast(name ? "Las nuevas conversaciones se guardarán en «" + name + "»." : "Las nuevas conversaciones se guardarán sin proyecto.");
  });

  function sendPromptToMindCore(prompt) {
    const text = String(prompt || "").trim();
    const input = $("#prompt-input");
    const form = $("#composer-form");
    if (!text || !input || !form) {
      toast("No se pudo preparar la solicitud. Abre el chat e inténtalo de nuevo.");
      return;
    }
    navigate("workspace");
    input.value = text;
    input.focus();
    form.requestSubmit();
  }

  function resetMemoryForm() {
    state.editingMemoryId = null;
    const form = $("#memory-form");
    if (form) form.reset();
    const title = $("#memory-form-title");
    if (title) title.textContent = "Guardar un recuerdo";
    const submit = $("#memory-submit");
    if (submit) submit.textContent = "Guardar recuerdo";
    const cancel = $("#memory-cancel-edit");
    if (cancel) cancel.hidden = true;
  }

  function memoryDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    return date.toLocaleDateString("es-GT", {year:"numeric",month:"short",day:"numeric"});
  }

  function renderMemories() {
    const list = $("#memory-list");
    const count = $("#memory-count");
    if (!list || !count) return;
    const query = ($("#memory-search")?.value || "").trim().toLowerCase();
    const visible = state.memories.filter(item =>
      !query || (item.label + " " + item.content + " " + item.category).toLowerCase().includes(query)
    );
    count.textContent = state.memories.length + (state.memories.length === 1 ? " RECUERDO" : " RECUERDOS");
    list.replaceChildren();
    if (!state.user) {
      const empty = document.createElement("p");
      empty.className = "memory-empty";
      empty.textContent = "Inicia sesión para consultar tu memoria privada.";
      list.append(empty);
      return;
    }
    if (!visible.length) {
      const empty = document.createElement("p");
      empty.className = "memory-empty";
      empty.textContent = query ? "No hay recuerdos que coincidan con la búsqueda." : "Todavía no guardaste recuerdos. Añade uno usando el formulario.";
      list.append(empty);
      return;
    }
    visible.forEach(item => {
      const card = document.createElement("article");
      card.className = "memory-item" + (item.is_active ? "" : " memory-item-paused");
      const top = document.createElement("div");
      top.className = "memory-item-top";
      const copy = document.createElement("div");
      copy.className = "memory-item-copy";
      const label = document.createElement("strong");
      label.textContent = item.label;
      const meta = document.createElement("small");
      meta.textContent = (item.category || "general") + " · " + memoryDate(item.updated_at || item.created_at);
      copy.append(label, meta);
      const status = document.createElement("span");
      status.className = "memory-item-status" + (item.is_active ? " active" : "");
      status.textContent = item.is_active ? "ACTIVA" : "PAUSADA";
      top.append(copy, status);
      const content = document.createElement("p");
      content.className = "memory-item-content";
      content.textContent = item.content;
      const actions = document.createElement("div");
      actions.className = "memory-item-actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "text-action";
      edit.dataset.memoryAction = "edit";
      edit.dataset.memoryId = item.id;
      edit.textContent = "Editar";
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "text-action";
      toggle.dataset.memoryAction = "toggle";
      toggle.dataset.memoryId = item.id;
      toggle.textContent = item.is_active ? "Pausar" : "Activar";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "memory-delete-button";
      remove.dataset.memoryAction = "delete";
      remove.dataset.memoryId = item.id;
      remove.textContent = "Eliminar";
      actions.append(edit, toggle, remove);
      card.append(top, content, actions);
      list.append(card);
    });
  }

  let memoryLoadRequestId = 0;
  async function loadMemories() {
    const requestId = ++memoryLoadRequestId;
    const list = $("#memory-list");
    if (!list) return;
    if (!state.supabase || !state.user) {
      state.memories = [];
      renderMemories();
      return;
    }
    const owner = state.user.id;
    const loading = document.createElement("p");
    loading.className = "memory-empty";
    loading.textContent = "Cargando tus recuerdos privados…";
    list.replaceChildren(loading);
    const {data,error} = await state.supabase.from("memories")
      .select("id,label,content,category,is_active,created_at,updated_at")
      .eq("user_id", owner)
      .order("updated_at", {ascending:false})
      .limit(100);
    // A delayed response from a previous session must never overwrite the
    // memory list after the active account has changed.
    if (state.user?.id !== owner || requestId !== memoryLoadRequestId) return;
    if (error) {
      state.memories = [];
      renderMemories();
      toast("No se pudo cargar la memoria: " + error.message);
      return;
    }
    state.memories = data || [];
    renderMemories();
  }

  $("#memory-form")?.addEventListener("submit", async event => {
    event.preventDefault();
    if (!state.supabase || !state.user) {
      toast("Inicia sesión para guardar recuerdos privados.");
      openAuth();
      return;
    }
    const owner = state.user.id;
    const editingMemoryId = state.editingMemoryId;
    const wasEditing = Boolean(editingMemoryId);
    const label = $("#memory-label")?.value.trim() || "";
    const content = $("#memory-content")?.value.trim() || "";
    const category = $("#memory-category")?.value || "general";
    if (!label || !content) {
      toast("Completa el título y el contenido del recuerdo.");
      return;
    }
    if (content.length > 5000 || label.length > 100) {
      toast("El título o el contenido supera el límite permitido.");
      return;
    }
    const submit = $("#memory-submit");
    if (state.memoryBusy) return;
    state.memoryBusy = true;
    if (submit) { submit.disabled = true; submit.textContent = state.editingMemoryId ? "Actualizando…" : "Guardando…"; }
    try {
      let result;
      if (state.editingMemoryId) {
        result = await state.supabase.from("memories").update({
          label, content, category, updated_at: new Date().toISOString()
        }).eq("id", editingMemoryId).eq("user_id", owner);
      } else {
        result = await state.supabase.from("memories").insert({
          user_id: owner, label, content, category, is_active: true
        });
      }
      if (result.error) throw result.error;
      if (state.user?.id !== owner) return;
      resetMemoryForm();
      await loadMemories();
      if (state.user?.id === owner) toast(wasEditing ? "Recuerdo actualizado." : "Recuerdo guardado en tu cuenta.");
    } catch (error) {
      if (state.user?.id === owner) toast("No se pudo guardar el recuerdo: " + (error.message || "error desconocido"));
    } finally {
      state.memoryBusy = false;
      if (submit) submit.disabled = false;
      if (state.user?.id === owner && !state.editingMemoryId && submit) submit.textContent = "Guardar recuerdo";
    }
  });

  $("#memory-cancel-edit")?.addEventListener("click", resetMemoryForm);
  $("#memory-search")?.addEventListener("input", renderMemories);
  $("#memory-refresh")?.addEventListener("click", () => loadMemories());

  $("#memory-list")?.addEventListener("click", async event => {
    const button = event.target.closest("[data-memory-action]");
    if (!button || !state.supabase || !state.user) return;
    const owner = state.user.id;
    const item = state.memories.find(row => row.id === button.dataset.memoryId && row.user_id === owner);
    if (!item) return;
    const action = button.dataset.memoryAction;
    if (action === "edit") {
      state.editingMemoryId = item.id;
      $("#memory-label").value = item.label;
      $("#memory-content").value = item.content;
      $("#memory-category").value = item.category || "general";
      $("#memory-form-title").textContent = "Editar recuerdo";
      $("#memory-submit").textContent = "Guardar cambios";
      $("#memory-cancel-edit").hidden = false;
      $("#memory-label").focus();
      return;
    }
    if (action === "delete" && !window.confirm("¿Eliminar este recuerdo de forma permanente?")) return;
    button.disabled = true;
    try {
      let result;
      if (action === "toggle") {
        result = await state.supabase.from("memories").update({
          is_active: !item.is_active, updated_at: new Date().toISOString()
        }).eq("id", item.id).eq("user_id", owner);
      } else if (action === "delete") {
        result = await state.supabase.from("memories").delete()
          .eq("id", item.id).eq("user_id", owner);
      }
      if (result?.error) throw result.error;
      if (state.user?.id !== owner) return;
      if (state.editingMemoryId === item.id) resetMemoryForm();
      await loadMemories();
      if (state.user?.id === owner) toast(action === "toggle" ? (item.is_active ? "Recuerdo pausado." : "Recuerdo activado.") : "Recuerdo eliminado.");
    } catch (error) {
      if (state.user?.id === owner) toast("No se pudo actualizar el recuerdo: " + (error.message || "error desconocido"));
    } finally {
      if (button.isConnected) button.disabled = false;
    }
  });

  const studioCodeInput = $("#studio-code-input");
  const studioFrame = $("#studio-preview-frame");
  const studioDefaultCode = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Mi primer proyecto</title>
  <style>
    body{font-family:system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#0c1424;color:#eef4ff}
    main{max-width:560px;padding:36px;border:1px solid #34445e;border-radius:18px;background:#121f34}
    h1{margin-top:0;color:#7ce7f4}p{line-height:1.6;color:#bac9dd}
    button{padding:10px 15px;border:0;border-radius:9px;background:#79dff0;color:#07111b;font-weight:700}
  </style>
</head>
<body>
  <main>
    <h1>Hola, MindCore.</h1>
    <p>Este es tu espacio de vista previa. Edita el HTML y actualiza la vista para ver los cambios.</p>
    <button type="button">Botón de ejemplo</button>
  </main>
</body>
</html>`;

  function renderStudioPreview() {
    if (!studioCodeInput || !studioFrame) return;
    const code = studioCodeInput.value;
    const allowScripts = Boolean($("#studio-allow-scripts")?.checked);
    const csp = "default-src 'none'; img-src data: blob:; style-src 'unsafe-inline'; font-src data:; script-src " +
      (allowScripts ? "'unsafe-inline'" : "'none'") +
      "; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
    const meta = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">';
    let documentHtml = code;
    if (/<head(?:\s[^>]*)?>/i.test(documentHtml)) {
      documentHtml = documentHtml.replace(/<head(?:\s[^>]*)?>/i, match => match + meta);
    } else {
      documentHtml = "<!doctype html><html lang='es'><head><meta charset='utf-8'>" + meta +
        "</head><body>" + documentHtml + "</body></html>";
    }
    studioFrame.setAttribute("sandbox", allowScripts ? "allow-scripts" : "");
    studioFrame.srcdoc = documentHtml;
  }

  if (studioCodeInput) {
    studioCodeInput.value = studioDefaultCode;
    renderStudioPreview();
  }
  $("#studio-preview-button")?.addEventListener("click", renderStudioPreview);
  $("#studio-allow-scripts")?.addEventListener("change", renderStudioPreview);
  $("#studio-download-button")?.addEventListener("click", () => {
    if (!studioCodeInput) return;
    const blob = new Blob([studioCodeInput.value], {type:"text/html;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "index.html";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("#studio-send-chat")?.addEventListener("click", () => {
    sendPromptToMindCore("Revisa este código HTML de mi Code Studio. Identifica errores, problemas de accesibilidad y mejoras visuales. Propón cambios concretos y devuelve el código actualizado en un bloque completo:\n\n" + (studioCodeInput?.value || ""));
  });
  $("#agent-plan-button")?.addEventListener("click", () => {
    const goal = $("#agent-goal-input")?.value.trim() || "";
    if (!goal) { toast("Describe el objetivo antes de preparar el plan."); return; }
    sendPromptToMindCore("Actúa como planificador de MindCore. No afirmes ejecutar herramientas. Convierte este objetivo en un plan de trabajo con subtareas, dependencias, criterios de aceptación, riesgos y pruebas verificables.\n\nOBJETIVO:\n" + goal);
  });
  $("#three-d-send-chat")?.addEventListener("click", () => {
    const prompt = $("#three-d-prompt")?.value.trim() || "";
    const mode = $("#three-d-mode")?.value || "text";
    const model = $("#three-d-model")?.value || "microsoft/TRELLIS.2";
    if (!prompt) { toast("Describe el modelo 3D que quieres crear."); return; }
    sendPromptToMindCore("Ayúdame a preparar una solicitud de generación 3D. Tipo de flujo: " + mode + ". Modelo candidato: " + model + ". Describe un prompt optimizado, los parámetros que debo comprobar en la API oficial y un checklist de calidad. No afirmes que ya se creó un modelo.\n\nDESCRIPCIÓN:\n" + prompt);
  });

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
    toast(incoming.length + " archivo(s) añadido(s) al próximo mensaje. Se subirán al enviarlo.");
  }

  $("#attach-button")?.addEventListener("click", () => $("#file-picker")?.click());
  $("#file-picker")?.addEventListener("change", (event) => {
    addFiles(event.target.files);
    event.target.value = "";
  });
  const LIBRARY_MAX_FILE_BYTES=20*1024*1024;
  const LIBRARY_PAGE_SIZE=200;
  function libraryDate(value){
    if(!value)return "Fecha desconocida";
    const date=new Date(value);
    return Number.isNaN(date.getTime())?"Fecha desconocida":date.toLocaleString("es-GT",{dateStyle:"medium",timeStyle:"short"});
  }
  function libraryType(file){
    const name=String(file.original_name||"");
    const ext=name.toLowerCase().split(".").pop()||"";
    const mime=String(file.mime_type||"").toLowerCase();
    if(mime.startsWith("image/"))return "Imagen";
    if(mime.startsWith("video/"))return "Vídeo";
    if(mime.startsWith("audio/"))return "Audio";
    if(mime==="application/pdf"||ext==="pdf")return "PDF";
    if(["html","htm","css","js","mjs","ts","py","json","xml","sql","md","txt","csv"].includes(ext))return "Texto / código";
    if(["zip","rar","7z","tar","gz"].includes(ext))return "Archivo comprimido";
    return mime||"Archivo";
  }
  function libraryCanPreview(file){
    const mime=String(file.mime_type||"").toLowerCase();
    const ext=String(file.original_name||"").toLowerCase().split(".").pop()||"";
    return mime.startsWith("image/")||mime.startsWith("audio/")||mime.startsWith("video/")||
      mime==="application/pdf"||mime.startsWith("text/")||
      ["json","xml","csv","md","js","mjs","css","html","htm","ts","py","sql"].includes(ext);
  }
  function setLibraryStatus(message,kind){
    const zone=$("#upload-zone");
    if(!zone)return;
    let status=$("#library-upload-status");
    if(!status){
      status=document.createElement("p");
      status.id="library-upload-status";status.className="library-upload-status";
      status.setAttribute("role","status");zone.append(status);
    }
    status.textContent=message||"";
    status.dataset.state=kind||"idle";
  }
  function libraryEmpty(message,title){
    const empty=document.createElement("div");empty.className="empty-files";
    const symbol=document.createElement("span");symbol.textContent="▤";
    const heading=document.createElement("strong");heading.textContent=title||"Tu biblioteca está vacía";
    const description=document.createElement("p");description.textContent=message;
    empty.append(symbol,heading,description);return empty;
  }
  let libraryLoadRequestId=0;
  let libraryPreviewUrl=null;
  async function loadUserFileLibrary(){
    const requestId=++libraryLoadRequestId;
    const list=$("#file-list"),count=$("#file-count");
    if(!list||!count)return;
    const owner=state.user?.id||null;
    if(!state.supabase||!owner){
      state.libraryFiles=[];state.libraryOwnerId=null;state.libraryBusy=false;
      count.textContent="0 elementos";
      list.replaceChildren(libraryEmpty("Inicia sesión para guardar y consultar tus archivos privados.","Biblioteca privada"));
      return;
    }
    state.libraryBusy=true;state.libraryOwnerId=owner;
    list.replaceChildren(libraryEmpty("Consultando tu almacenamiento privado…","Cargando biblioteca"));
    const client=state.supabase;
    try{
      const {data,error}=await client.from("user_files")
        .select("id,user_id,bucket_id,storage_path,original_name,mime_type,size_bytes,conversation_id,message_id,created_at")
        .eq("user_id",owner).eq("bucket_id","user-files")
        .not("storage_path","like",owner+"/code-studio/%")
        .order("created_at",{ascending:false}).limit(LIBRARY_PAGE_SIZE);
      if(error)throw error;
      if(requestId!==libraryLoadRequestId||state.user?.id!==owner)return;
      state.libraryFiles=(data||[]).filter(row=>
        row.user_id===owner&&row.bucket_id==="user-files"&&
        String(row.storage_path||"").startsWith(owner+"/")&&
        !String(row.storage_path||"").startsWith(owner+"/code-studio/")
      );
      renderFileList();
      setLibraryStatus(state.libraryFiles.length+" archivo(s) privado(s) disponibles.","success");
    }catch(error){
      if(requestId!==libraryLoadRequestId||state.user?.id!==owner)return;
      state.libraryFiles=[];
      count.textContent="0 elementos";
      list.replaceChildren(libraryEmpty("No se pudo consultar Supabase: "+(error.message||"error desconocido"),"Error al cargar"));
      setLibraryStatus("No se pudo actualizar la biblioteca.","error");
    }finally{
      if(requestId===libraryLoadRequestId)state.libraryBusy=false;
    }
  }
  function renderFileList(){
    const list=$("#file-list"),count=$("#file-count");
    if(!list||!count)return;
    const rows=state.libraryFiles||[];
    count.textContent=rows.length+" "+(rows.length===1?"elemento":"elementos");
    list.replaceChildren();
    if(!state.user){
      list.append(libraryEmpty("Inicia sesión para almacenar archivos en tu espacio privado.","Biblioteca privada"));
      return;
    }
    if(!rows.length){
      list.append(libraryEmpty("Los archivos que subas aparecerán aquí y seguirán disponibles después de cerrar sesión.","Aún no hay archivos"));
      return;
    }
    for(const file of rows){
      const row=document.createElement("article");row.className="file-row library-file-row";
      const icon=document.createElement("div");icon.className="file-row-icon";
      const ext=String(file.original_name||"").split(".").pop().slice(0,4).toUpperCase();
      icon.textContent=ext||"FILE";
      const copy=document.createElement("div");copy.className="file-row-copy";
      const name=document.createElement("strong");name.textContent=file.original_name||"Archivo sin nombre";
      const detail=document.createElement("small");
      detail.textContent=libraryType(file)+" · "+formatBytes(Number(file.size_bytes||0))+" · "+libraryDate(file.created_at);
      copy.append(name,detail);
      const actions=document.createElement("div");actions.className="library-file-actions";
      const preview=document.createElement("button");preview.type="button";preview.className="library-action";
      preview.textContent=libraryCanPreview(file)?"Vista previa":"Detalles";
      preview.dataset.libraryAction="preview";preview.dataset.fileId=file.id;
      const download=document.createElement("button");download.type="button";download.className="library-action";
      download.textContent="Descargar";download.dataset.libraryAction="download";download.dataset.fileId=file.id;
      const remove=document.createElement("button");remove.type="button";remove.className="library-action danger";
      remove.textContent="Eliminar";remove.dataset.libraryAction="delete";remove.dataset.fileId=file.id;
      actions.append(preview,download,remove);row.append(icon,copy,actions);list.append(row);
    }
  }
  async function uploadLibraryFiles(fileList){
    const incoming=Array.from(fileList||[]);
    if(!incoming.length)return;
    if(!state.supabase||!state.user){
      setLibraryStatus("Inicia sesión antes de subir archivos privados.","error");
      toast("Necesitas iniciar sesión para usar tu biblioteca privada.");return;
    }
    const owner=state.user.id,client=state.supabase;
    let uploadedCount=0,failedCount=0;
    for(const file of incoming){
      if(state.user?.id!==owner)break;
      if(file.size>LIBRARY_MAX_FILE_BYTES){
        failedCount++;
        setLibraryStatus(file.name+" supera el límite de 20 MB.","error");continue;
      }
      const id=window.crypto?.randomUUID?.()||String(Date.now())+"-"+Math.random().toString(16).slice(2);
      const safeName=String(file.name||"archivo").normalize("NFKC")
        .replace(/[\\/]+/g,"_").replace(/[^a-zA-Z0-9._-]+/g,"_").replace(/^\.+/,"").slice(0,100)||"archivo";
      const path=owner+"/library/"+id+"-"+safeName;
      let objectUploaded=false;
      setLibraryStatus("Subiendo "+file.name+"…","uploading");
      try{
        const upload=await client.storage.from("user-files").upload(path,file,{
          upsert:false,contentType:file.type||"application/octet-stream",cacheControl:"3600"
        });
        if(upload.error)throw upload.error;
        objectUploaded=true;
        if(state.user?.id!==owner){
          await client.storage.from("user-files").remove([path]).catch(()=>{});
          break;
        }
        const row=await client.from("user_files").insert({
          user_id:owner,bucket_id:"user-files",storage_path:path,
          original_name:String(file.name||safeName).slice(0,255),
          mime_type:file.type||"application/octet-stream",size_bytes:file.size,
          extracted_text:null,conversation_id:null,message_id:null
        }).select("id").single();
        if(row.error||!row.data?.id){
          const cleanup=await client.storage.from("user-files").remove([path]);
          objectUploaded=false;
          if(cleanup.error)throw new Error("Falló el registro de metadata y no se pudo limpiar el objeto: "+cleanup.error.message);
          throw row.error||new Error("Supabase no devolvió el identificador del archivo.");
        }
        uploadedCount++;
      }catch(error){
        if(objectUploaded&&state.user?.id===owner){
          await client.storage.from("user-files").remove([path]).catch(()=>{});
        }
        failedCount++;
        if(state.user?.id===owner){
          setLibraryStatus("No se pudo subir "+file.name+": "+(error.message||"error desconocido"),"error");
        }else break;
      }
    }
    if(state.user?.id===owner){
      await loadUserFileLibrary();
      toast("Carga finalizada: "+uploadedCount+" correcto(s), "+failedCount+" con error.");
    }
  }
  async function libraryDownload(file){
    const owner=state.user?.id,client=state.supabase;
    if(!owner||file.user_id!==owner||!String(file.storage_path||"").startsWith(owner+"/"))throw new Error("El archivo no pertenece a tu cuenta.");
    const {data,error}=await client.storage.from("user-files")
      .createSignedUrl(file.storage_path,300,{download:file.original_name||true});
    if(state.user?.id!==owner)throw new Error("La sesión cambió durante la descarga.");
    if(error||!data?.signedUrl)throw error||new Error("No se pudo crear el enlace temporal.");
    const anchor=document.createElement("a");
    anchor.href=data.signedUrl;anchor.rel="noopener noreferrer";anchor.download=file.original_name||"archivo";
    document.body.append(anchor);anchor.click();anchor.remove();
  }

  function clearLibraryPreviewContent(){
    if(libraryPreviewUrl){URL.revokeObjectURL(libraryPreviewUrl);libraryPreviewUrl=null;}
    const host=$("#file-preview-content");if(host)host.replaceChildren();
  }
  function closeLibraryPreview(){
    clearLibraryPreviewContent();
    const dialog=$("#file-preview-dialog");
    if(dialog?.open)dialog.close();
  }
  async function previewLibraryFile(file){
    const owner=state.user?.id;
    if(!owner||file.user_id!==owner||!String(file.storage_path||"").startsWith(owner+"/"))throw new Error("El archivo no pertenece a tu cuenta.");
    const dialog=$("#file-preview-dialog"),host=$("#file-preview-content"),title=$("#file-preview-title"),meta=$("#file-preview-meta");
    if(!dialog||!host)throw new Error("No está disponible el visor de archivos.");
    clearLibraryPreviewContent();
    if(title)title.textContent=file.original_name||"Vista previa";
    if(meta)meta.textContent=libraryType(file)+" · "+formatBytes(Number(file.size_bytes||0));
    if(!libraryCanPreview(file)){
      const note=document.createElement("p");note.textContent="Este formato se conserva de forma privada y puede descargarse, pero no tiene vista previa en el navegador.";
      host.append(note);
    }else{
      const {data,error}=await state.supabase.storage.from("user-files").download(file.storage_path);
      if(error||!data)throw error||new Error("No se pudo leer el archivo privado.");
      if(state.user?.id!==owner)throw new Error("La sesión cambió durante la vista previa.");
      const mime=String(file.mime_type||"").toLowerCase();
      const ext=String(file.original_name||"").toLowerCase().split(".").pop()||"";
      libraryPreviewUrl=URL.createObjectURL(data);
      if(mime.startsWith("image/")){
        const img=document.createElement("img");img.className="library-preview-image";img.src=libraryPreviewUrl;img.alt=file.original_name||"Imagen";host.append(img);
      }else if(mime.startsWith("audio/")){
        const audio=document.createElement("audio");audio.controls=true;audio.src=libraryPreviewUrl;host.append(audio);
      }else if(mime.startsWith("video/")){
        const video=document.createElement("video");video.controls=true;video.playsInline=true;video.src=libraryPreviewUrl;host.append(video);
      }else if(mime==="application/pdf"||ext==="pdf"){
        const frame=document.createElement("iframe");frame.className="library-preview-pdf";frame.title="Vista previa PDF";
        frame.setAttribute("sandbox","");frame.src=libraryPreviewUrl;host.append(frame);
      }else{
        const pre=document.createElement("pre");pre.className="library-preview-text";
        const text=await data.text();pre.textContent=text.slice(0,300000)+(text.length>300000?"\n\n[Vista previa limitada a 300 KB.]":"");
        host.append(pre);
      }
    }
    if(state.user?.id!==owner){clearLibraryPreviewContent();throw new Error("La sesión cambió durante la vista previa.");}
    if(!dialog.open)dialog.showModal();
  }
  async function deleteLibraryFile(file){
    const owner=state.user?.id,client=state.supabase;
    if(!owner||file.user_id!==owner||!String(file.storage_path||"").startsWith(owner+"/"))throw new Error("El archivo no pertenece a tu cuenta.");
    if(!window.confirm("¿Eliminar definitivamente "+(file.original_name||"este archivo")+"?"))return;
    const {error:storageError}=await client.storage.from("user-files").remove([file.storage_path]);
    if(storageError)throw storageError;
    if(state.user?.id!==owner)throw new Error("La sesión cambió durante la eliminación; revisa el archivo al volver a entrar.");
    const {error:rowError}=await client.from("user_files").delete()
      .eq("id",file.id).eq("user_id",owner).eq("bucket_id","user-files");
    if(rowError)throw rowError;
    if(state.user?.id!==owner)return;
    state.libraryFiles=state.libraryFiles.filter(row=>row.id!==file.id);
    renderFileList();toast("Archivo eliminado de tu biblioteca.");
  }
  $("#files-add-button")?.addEventListener("click",()=>$("#files-picker")?.click());
  $("#files-browse-button")?.addEventListener("click",()=>$("#files-picker")?.click());
  $("#files-picker")?.addEventListener("change",async event=>{
    await uploadLibraryFiles(event.target.files);event.target.value="";
  });
  $("#file-list")?.addEventListener("click",async event=>{
    const owner=state.user?.id;
    const button=event.target.closest("[data-library-action]");if(!button)return;
    const file=state.libraryFiles.find(row=>row.id===button.dataset.fileId);if(!file)return;
    const action=button.dataset.libraryAction;
    button.disabled=true;
    try{
      if(action==="download")await libraryDownload(file);
      else if(action==="preview")await previewLibraryFile(file);
      else if(action==="delete")await deleteLibraryFile(file);
    }catch(error){if(state.user?.id===owner)toast("No se pudo completar la acción: "+(error.message||"error desconocido"));}
    finally{if(button.isConnected)button.disabled=false;}
  });
  $("#file-preview-close")?.addEventListener("click",closeLibraryPreview);
  $("#file-preview-dialog")?.addEventListener("cancel",event=>{
    event.preventDefault();
    closeLibraryPreview();
  });
  const uploadZone=$("#upload-zone");
  if(uploadZone){
    ["dragenter","dragover"].forEach(name=>uploadZone.addEventListener(name,event=>{
      event.preventDefault();uploadZone.classList.add("dragging");
    }));
    ["dragleave","drop"].forEach(name=>uploadZone.addEventListener(name,event=>{
      event.preventDefault();uploadZone.classList.remove("dragging");
    }));
    uploadZone.addEventListener("drop",event=>uploadLibraryFiles(event.dataTransfer?.files));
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
    return modelCatalog.find((model) => model.key === state.selectedModel && model.apiModelId && model.status === "verified") || null;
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
      option.disabled = !model.apiModelId || model.status !== "verified";
      select.append(option);
    });
    select.value = state.selectedModel;

    const brandClass = { gemini: "gemini-brand", groq: "groq-brand", openrouter: "openrouter-brand", huggingface: "hf-brand" };
    const brandLetter = { gemini: "G", groq: "ϟ", openrouter: "O", huggingface: "H" };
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
        ? "ID y proveedor verificados · conexión API pendiente"
        : model.status === "unavailable"
          ? "Sin proveedor de inferencia confirmado"
          : model.providerKey === "huggingface"
            ? "En catálogo · requiere cuota, autorización del servidor y prueba real"
            : "No habilitado · credenciales o prueba pendientes";
      status.dataset.state = model.status || "pending";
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

  const skillsGrid = $("#skills-grid");
  skillsGrid?.addEventListener("click", (event) => {
    const trigger = event.target instanceof Element
      ? event.target.closest("button.skill-open[data-skill]")
      : null;
    if (!trigger || !skillsGrid.contains(trigger)) return;

    const card = trigger.closest(".skill-card");
    if (!card) return;
    const name = String(trigger.dataset.skill || card.querySelector("h3")?.textContent || "").trim();
    if (!name) return;

    const dialog = document.createElement("dialog");
    dialog.className = "auth-dialog skill-details-dialog";
    dialog.setAttribute("aria-label", "Detalles de la Skill " + name);

    const closeRow = document.createElement("div");
    closeRow.className = "dialog-close-row";
    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "icon-button";
    closeButton.setAttribute("aria-label", "Cerrar detalles");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => dialog.close());
    closeRow.append(closeButton);

    const kicker = document.createElement("span");
    kicker.className = "section-kicker";
    kicker.textContent = "SKILL PREDEFINIDA";
    const heading = document.createElement("h2");
    heading.textContent = name;
    const description = document.createElement("p");
    description.textContent = card.querySelector("p")?.textContent?.trim() || "Skill especializada de MindCore.";
    const tags = document.createElement("div");
    tags.className = "skill-tags";
    card.querySelectorAll(".skill-tags span").forEach((sourceTag) => {
      const tag = document.createElement("span");
      tag.textContent = sourceTag.textContent || "";
      tags.append(tag);
    });
    const note = document.createElement("p");
    note.className = "auth-account-note";
    note.textContent = "Resumen informativo de esta Skill. Las instrucciones completas se consultan desde el catálogo sincronizado de tu cuenta.";

    dialog.append(closeRow, kicker, heading, description, tags, note);
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  });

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
  const noticeDialog = $("#notice-dialog");

  function setAuthFeedback(message, type) {
    const help = $("#auth-message");
    const status = $("#auth-status");
    const statusText = $("#auth-status-text");
    if (help) {
      help.textContent = message;
      help.dataset.state = type || "info";
    }
    if (status) status.dataset.state = type || "info";
    if (statusText) {
      statusText.textContent = type === "success" ? "Proceso completado"
        : type === "error" ? "Revisa los datos indicados"
        : type === "loading" ? "Procesando de forma segura…"
        : "Protección de cuenta activa";
    }
  }

  function resetTurnstile() {
    state.captchaToken = "";
    if (window.turnstile && state.turnstileWidgetId !== null) {
      try {
        window.turnstile.reset(state.turnstileWidgetId);
      } catch {
        state.turnstileWidgetId = null;
      }
    }
  }

  function clearAuthPasswords() {
    ["login-password", "signup-password", "signup-password-confirm", "reset-password", "reset-password-confirm"].forEach((id) => {
      const input = document.getElementById(id);
      if (input) {
        input.value = "";
        input.type = "password";
      }
    });
    $$(".password-toggle").forEach((button) => { button.textContent = "Mostrar"; });
    updatePasswordStrength();
  }

  function showNotice(options) {
    const item = options || {};
    $("#notice-icon").textContent = item.icon || "✦";
    $("#notice-title").textContent = item.title || "Todo listo.";
    $("#notice-description").textContent = item.message || "La operación se completó correctamente.";
    const detail = $("#notice-detail");
    detail.hidden = !item.detail;
    detail.textContent = item.detail || "";
    const copyButton = $("#notice-copy-account");
    copyButton.hidden = !item.accountNumber;
    copyButton.dataset.accountNumber = item.accountNumber || "";
    $("#notice-kicker").textContent = item.kicker || "MINDCORE IDENTITY";
    $("#notice-confirm").textContent = item.confirmText || "Continuar";
    if (noticeDialog && !noticeDialog.open) noticeDialog.showModal();
  }

  $("#notice-confirm")?.addEventListener("click", () => noticeDialog?.close());
  $("#notice-copy-account")?.addEventListener("click", async () => {
    const value = $("#notice-copy-account").dataset.accountNumber || "";
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast("Número de cuenta copiado.");
    } catch {
      toast("No se pudo copiar automáticamente. Anota el número mostrado.");
    }
  });

  function updatePasswordStrength() {
    const input = $("#signup-password");
    const meter = $("#signup-password-strength");
    if (!input || !meter) return;
    const value = input.value;
    let score = 0;
    if (value.length >= 8) score++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
    if (/\d/.test(value)) score++;
    if (/[^A-Za-z0-9]/.test(value)) score++;
    meter.dataset.level = value.length ? String(score) : "0";
    meter.querySelector("small").textContent = !value ? "Usa 8 caracteres o más."
      : score <= 1 ? "Añade variedad para reforzarla."
      : score <= 2 ? "Va tomando fuerza."
      : "Contraseña más robusta.";
  }

  function setAuthMode(mode, options) {
    const preserveEmail = options?.preserveEmail || "";
    state.authMode = mode;
    clearAuthPasswords();
    resetTurnstile();
    if (preserveEmail) {
      const target = mode === "recovery" ? $("#recovery-email") : mode === "login" ? $("#login-identifier") : null;
      if (target) target.value = preserveEmail;
    }
    updateAuthMode();
    if (authDialog?.open && mode !== "reset" && !state.user) {
      if (window.turnstile) renderTurnstile();
      else loadTurnstileScript();
    }
  }

  function updateAuthMode() {
    const mode = state.authMode || "login";
    const showAccount = Boolean(state.user) && mode !== "reset";
    $$("[data-auth-panel]").forEach((panel) => {
      panel.hidden = showAccount ? panel.dataset.authPanel !== "account" : panel.dataset.authPanel !== mode;
    });

    const copy = {
      login: ["Bienvenido de vuelta.", "Entra con tu número de cuenta MindCore o con el correo con el que te registraste."],
      signup: ["Crea tu cuenta MindCore.", "Un registro sencillo. Tu número de cuenta se asigna automáticamente."],
      recovery: ["Recupera tu acceso.", "Escribe tu correo y te enviaremos un enlace seguro si existe una cuenta asociada."],
      reset: ["Elige una contraseña nueva.", "Confirma tu nueva contraseña para recuperar el acceso a MindCore."],
      account: ["Tu cuenta está activa.", "Tu espacio personal está conectado y protegido por Supabase."]
    };
    const activeCopy = showAccount ? copy.account : copy[mode] || copy.login;
    $("#auth-title").textContent = activeCopy[0];
    $("#auth-description").textContent = activeCopy[1];

    const captcha = $("#turnstile-container");
    if (captcha) captcha.hidden = showAccount || mode === "reset";
    const signout = $("#auth-signout");
    if (signout) signout.hidden = !showAccount;

    if (showAccount) {
      const name = state.user.user_metadata?.display_name || state.user.email || "Cuenta MindCore";
      $("#auth-user-name").textContent = name;
      $("#auth-user-email").textContent = state.user.email || "";
      $("#auth-user-avatar").textContent = (name.trim().slice(0, 2) || "MC").toUpperCase();
      const number = state.accountNumber || "";
      $("#auth-account-number").textContent = number || "Aún sincronizando";
      $("#account-number-note").textContent = number
        ? "Guarda este número. Podrás usarlo junto con tu contraseña para iniciar sesión."
        : "Tu perfil se está sincronizando. Tu número aparecerá aquí en cuanto esté disponible.";
      $("#copy-account-number").disabled = !number;
      if (number) $("#copy-account-number").dataset.accountNumber = number;
    } else {
      $("#copy-account-number").disabled = true;
    }

    if (!config.turnstileSiteKey && !showAccount && mode !== "reset") {
      setAuthFeedback("Falta la Site Key de Cloudflare Turnstile. El acceso está pausado hasta terminar esa configuración.", "error");
    } else if (!showAccount && mode === "login") {
      setAuthFeedback("Puedes usar tu número de cuenta o el correo que registraste.", "info");
    } else if (!showAccount && mode === "signup") {
      setAuthFeedback("No escribas un número de cuenta: MindCore lo generará al crear tu perfil.", "info");
    } else if (!showAccount && mode === "recovery") {
      setAuthFeedback("Por seguridad, el mensaje no confirma si el correo existe. Revisa también la carpeta de spam.", "info");
    } else if (!showAccount && mode === "reset") {
      setAuthFeedback("La nueva contraseña debe tener al menos 8 caracteres.", "info");
    } else if (showAccount) {
      setAuthFeedback("Sesión iniciada correctamente. Tu perfil está sincronizado.", "success");
    }

    if (!captcha.hidden && authDialog?.open) {
      if (window.turnstile) renderTurnstile();
      else loadTurnstileScript();
    }
  }

  function openAuth() {
    if (!state.user) setAuthMode("login");
    else updateAuthMode();
    if (typeof authDialog?.showModal === "function" && !authDialog.open) authDialog.showModal();
    if (!state.user && state.authMode !== "reset") {
      if (window.turnstile) renderTurnstile();
      else loadTurnstileScript();
    }
  }

  function openSignupFromLanding() {
    setAuthMode("signup");
    if (typeof authDialog?.showModal === "function" && !authDialog.open) authDialog.showModal();
    if (!state.user) {
      if (window.turnstile) renderTurnstile();
      else loadTurnstileScript();
    }
  }

  $("#landing-signin")?.addEventListener("click", openAuth);
  $("#landing-start")?.addEventListener("click", openSignupFromLanding);
  $("#landing-start-hero")?.addEventListener("click", openSignupFromLanding);
  $("#landing-skills-link")?.addEventListener("click", openSignupFromLanding);

    $("#auth-button")?.addEventListener("click", openAuth);
  $("#top-auth-button")?.addEventListener("click", openAuth);
  $("#close-auth")?.addEventListener("click", () => authDialog.close());

  $("#open-signup")?.addEventListener("click", () => setAuthMode("signup"));
  $("#signup-to-login")?.addEventListener("click", () => setAuthMode("login", { preserveEmail: $("#signup-email").value.trim() }));
  $("#open-recovery")?.addEventListener("click", () => setAuthMode("recovery", {
    preserveEmail: /^\S+@\S+\.\S+$/.test($("#login-identifier").value.trim()) ? $("#login-identifier").value.trim() : ""
  }));
  $("#recovery-to-login")?.addEventListener("click", () => setAuthMode("login", { preserveEmail: $("#recovery-email").value.trim() }));

  $$(".password-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.passwordToggle);
      if (!input) return;
      const visible = input.type === "text";
      input.type = visible ? "password" : "text";
      button.textContent = visible ? "Mostrar" : "Ocultar";
      button.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
      input.focus();
    });
  });

  $("#signup-password")?.addEventListener("input", updatePasswordStrength);

  function renderTurnstile() {
    const container = $("#turnstile-container");
    if (!container || !config.turnstileSiteKey || !authDialog?.open || state.user || state.authMode === "reset" || container.hidden) return;
    if (!window.turnstile) {
      container.textContent = "Cargando verificación de seguridad…";
      return;
    }
    if (state.turnstileWidgetId !== null) return;
    container.replaceChildren();
    try {
      state.turnstileWidgetId = window.turnstile.render(container, {
        sitekey: config.turnstileSiteKey,
        theme: "dark",
        callback: (token) => {
          state.captchaToken = token;
          setAuthFeedback("Verificación completada. Ya puedes continuar.", "success");
        },
        "expired-callback": () => {
          state.captchaToken = "";
          setAuthFeedback("La verificación caducó. Complétala otra vez para continuar.", "error");
        },
        "error-callback": () => {
          state.captchaToken = "";
          setAuthFeedback(`No se pudo completar Turnstile. Comprueba que ${window.location.host} esté autorizado en Cloudflare.`, "error");
        }
      });
    } catch {
      state.turnstileWidgetId = null;
      setAuthFeedback("No se pudo mostrar la verificación de seguridad. Recarga la página e inténtalo de nuevo.", "error");
    }
  }

  function loadTurnstileScript() {
    if (!config.turnstileSiteKey) {
      setAuthFeedback("Falta configurar la Site Key de Cloudflare Turnstile.", "error");
      return;
    }
    if (window.turnstile) {
      renderTurnstile();
      return;
    }
    if (state.turnstileScriptLoading) return;
    state.turnstileScriptLoading = true;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      state.turnstileScriptLoading = false;
      renderTurnstile();
    };
    script.onerror = () => {
      state.turnstileScriptLoading = false;
      setAuthFeedback("No se pudo cargar Cloudflare Turnstile. Revisa tu conexión e inténtalo de nuevo.", "error");
    };
    document.head.append(script);
  }

  async function refreshUser() {
    if (!state.supabase) return null;
    const { data } = await state.supabase.auth.getUser();
    const previousUserId = state.user?.id || null;
    state.user = data?.user || null;
    if (previousUserId !== (state.user?.id || null)) {
      closeLibraryPreview();
      state.memories = [];
      state.libraryFiles = [];
      state.libraryOwnerId = state.user?.id || null;
      resetMemoryForm();
      renderMemories();
      renderFileList();
      if (state.user && state.view === "files") loadUserFileLibrary();
      window.MINDCORE_CODE_STUDIO?.reload?.();
    }
    state.accountNumber = "";
    const sideName = $(".sidebar-user-copy strong");
    const sideMeta = $(".sidebar-user-copy small");
    const topButton = $("#top-auth-button span:last-child");

    if (state.user) {
      let display = state.user.user_metadata?.display_name || state.user.email || "Cuenta MindCore";
      let number = "";
      const { data: profile, error: profileError } = await state.supabase
        .from("profiles")
        .select("user_number,display_name")
        .eq("id", state.user.id)
        .maybeSingle();

      if (!profileError && profile) {
        number = String(profile.user_number || "");
        display = profile.display_name || display;
      }
      state.accountNumber = number;
      if (sideName) sideName.textContent = display;
      if (sideMeta) sideMeta.textContent = number ? "Cuenta #" + number : "Cuenta activa";
      if (topButton) topButton.textContent = "Mi cuenta";
      updateAuthMode();
      return { user: state.user, number, display };
    }

    if (sideName) sideName.textContent = "Invitado";
    if (sideMeta) sideMeta.textContent = "Inicia sesión";
    if (topButton) topButton.textContent = "Acceder";
    updateAuthMode();
    return { user: null, number: "", display: "" };
  }

  function requireCaptcha() {
    if (!config.turnstileSiteKey) throw new Error("Falta configurar Cloudflare Turnstile en MindCore.");
    if (!state.captchaToken) throw new Error("Completa la verificación de seguridad antes de continuar.");
    return state.captchaToken;
  }

  function bindAuthForm(formId, mode, handler) {
    const form = $("#" + formId);
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!state.supabase) {
        setAuthFeedback("No pudimos conectar con Supabase. Recarga la página e inténtalo de nuevo.", "error");
        return;
      }
      const submit = form.querySelector('button[type="submit"]');
      const label = submit.textContent;
      submit.disabled = true;
      submit.textContent = mode === "login" ? "Validando acceso…"
        : mode === "signup" ? "Creando tu cuenta…"
        : mode === "recovery" ? "Enviando enlace…"
        : "Actualizando contraseña…";
      setAuthFeedback("Estamos procesando tu solicitud de forma segura.", "loading");
      try {
        await handler();
      } catch (error) {
        const message = error?.message || "No se pudo completar la operación.";
        setAuthFeedback(message, "error");
        toast(message);
      } finally {
        resetTurnstile();
        submit.disabled = false;
        submit.textContent = label;
      }
    });
  }

  bindAuthForm("login-form", "login", async () => {
    const identifier = $("#login-identifier").value.trim();
    const password = $("#login-password").value;
    if (!/^\d{8,18}$/.test(identifier) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier)) {
      throw new Error("Escribe tu número de cuenta o un correo válido.");
    }
    if (password.length < 8) throw new Error("Escribe tu contraseña de al menos 8 caracteres.");
    const captchaToken = requireCaptcha();
    const { data, error } = await state.supabase.functions.invoke("login-by-number", {
      body: { userNumber: identifier, password, captchaToken }
    });
    if (error) throw new Error("No se pudo validar el acceso. Comprueba tus datos y vuelve a verificar el CAPTCHA.");
    if (!data?.access_token || !data?.refresh_token) throw new Error(data?.message || "Número de cuenta o contraseña no válidos.");
    const { error: sessionError } = await state.supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });
    if (sessionError) throw sessionError;
    const account = await refreshUser();
    authDialog.close();
    showNotice({
      icon: "✓",
      title: "Sesión iniciada.",
      message: "Bienvenido de vuelta a MindCore, " + (account?.display || "creador") + ".",
      detail: account?.number ? "Tu número de cuenta es " + account.number + ". Tu espacio personal está listo." : "Tu espacio personal está conectado. El perfil terminará de sincronizarse.",
      accountNumber: account?.number || "",
      confirmText: "Entrar al espacio"
    });
  });

  bindAuthForm("signup-form", "signup", async () => {
    const emailInput = $("#signup-email");
    const email = emailInput.value.trim().toLowerCase();
    const password = $("#signup-password").value;
    const confirm = $("#signup-password-confirm").value;
    if (!emailInput.checkValidity()) throw new Error("Escribe un correo electrónico válido.");
    if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) throw new Error("Las contraseñas no coinciden. Comprueba ambos campos.");
    const captchaToken = requireCaptcha();
    const displayName = $("#signup-name").value.trim();
    const { data, error } = await state.supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        captchaToken,
        emailRedirectTo: window.location.origin + "/"
      }
    });
    if (error) {
      if (/already registered|already exists/i.test(error.message || "")) {
        throw new Error("Ese correo ya está registrado. Inicia sesión o recupera tu contraseña.");
      }
      if (/captcha/i.test(error.message || "")) {
        throw new Error("Supabase rechazó la verificación. Comprueba la Secret Key de Turnstile.");
      }
      throw error;
    }
    clearAuthPasswords();
    if (data.session) {
      const account = await refreshUser();
      authDialog.close();
      showNotice({
        icon: "✦",
        title: "¡Tu cuenta está creada!",
        message: "Bienvenido a MindCore" + (account?.display ? ", " + account.display : "") + ".",
        detail: account?.number ? "Tu número de cuenta es " + account.number + ". Guárdalo para iniciar sesión más rápido." : "Tu número de cuenta se está generando y aparecerá en tu perfil.",
        accountNumber: account?.number || "",
        confirmText: "Comenzar"
      });
    } else {
      authDialog.close();
      showNotice({
        icon: "✉",
        title: "Revisa tu correo.",
        message: "Recibimos tu registro y enviamos un enlace de confirmación a " + email + ".",
        detail: "Abre ese correo y confirma tu dirección. MindCore genera tu número de cuenta automáticamente; no tienes que inventar ni escribir uno. Cuando confirmes, inicia sesión con tu correo para ver tu número.",
        confirmText: "Entendido"
      });
    }
  });

  bindAuthForm("recovery-form", "recovery", async () => {
    const emailInput = $("#recovery-email");
    const email = emailInput.value.trim().toLowerCase();
    if (!emailInput.checkValidity()) throw new Error("Escribe el correo electrónico con el que creaste tu cuenta.");
    const captchaToken = requireCaptcha();
    const { error } = await state.supabase.auth.resetPasswordForEmail(email, {
      captchaToken,
      redirectTo: window.location.origin + "/"
    });
    if (error) {
      if (/captcha/i.test(error.message || "")) throw new Error("Supabase rechazó la verificación. Comprueba la configuración de Turnstile.");
      throw error;
    }
    authDialog.close();
    showNotice({
      icon: "✉",
      title: "Solicitud enviada.",
      message: "Si el correo corresponde a una cuenta, recibirás un enlace para recuperar el acceso.",
      detail: "Revisa la bandeja de entrada y la carpeta de spam. El enlace abrirá una pantalla separada para crear tu nueva contraseña.",
      confirmText: "Entendido"
    });
  });

  bindAuthForm("reset-form", "reset", async () => {
    const password = $("#reset-password").value;
    const confirm = $("#reset-password-confirm").value;
    if (password.length < 8) throw new Error("La nueva contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) throw new Error("Las contraseñas no coinciden.");
    const { error } = await state.supabase.auth.updateUser({ password });
    if (error) throw error;
    clearAuthPasswords();
    await refreshUser();
    state.authMode = "login";
    authDialog.close();
    showNotice({
      icon: "✓",
      title: "Contraseña actualizada.",
      message: "Tu nueva contraseña quedó guardada correctamente.",
      detail: "Ya puedes usarla para entrar a MindCore. Tu sesión actual permanece protegida.",
      confirmText: "Continuar"
    });
  });

  $("#auth-signout")?.addEventListener("click", async () => {
    if (!state.supabase) return;
    const { error } = await state.supabase.auth.signOut();
    if (error) {
      toast(error.message || "No se pudo cerrar la sesión.");
      return;
    }
    state.user = null;
    state.accountNumber = "";
    state.authMode = "login";
    await refreshUser();
    authDialog.close();
    toast("Sesión cerrada correctamente.");
  });

  $("#copy-account-number")?.addEventListener("click", async () => {
    const number = state.accountNumber || "";
    if (!number) return;
    try {
      await navigator.clipboard.writeText(number);
      toast("Número de cuenta copiado.");
    } catch {
      toast("No se pudo copiar el número automáticamente.");
    }
  });

  authDialog?.addEventListener("close", resetTurnstile);

  function initSupabase() {
    const sdk = window.supabase;
    if (!sdk || typeof sdk.createClient !== "function" || !config.supabaseUrl || !config.supabasePublishableKey) {
      $("#connection-label").textContent = "Supabase sin inicializar";
      showLanding(true);
      return;
    }
    state.supabase = sdk.createClient(config.supabaseUrl, config.supabasePublishableKey);
    window.MINDCORE_SUPABASE = state.supabase;
    $("#connection-label").textContent = "Supabase configurado";

    state.supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) throw error;
      if (data?.session) {
        await refreshUser();
        await loadProjects();
        showLanding(false);
        if (state.view === "memory") await loadMemories();
        if (state.view === "files") await loadUserFileLibrary();
        window.MINDCORE_CODE_STUDIO?.reload?.();
      } else {
        showLanding(true);
      }
    }).catch(() => {
      $("#connection-label").textContent = "Supabase configurado";
      showLanding(true);
    });

    state.supabase.auth.onAuthStateChange((event, session) => {
      const previousUserId = state.user?.id || null;
      const nextUser = session?.user || null;
      state.user = nextUser;
      showLanding(!nextUser);
      if (previousUserId !== (nextUser?.id || null)) {
        memoryLoadRequestId += 1;
        libraryLoadRequestId += 1;
        state.libraryBusy = false;
        closeLibraryPreview();
        state.memories = [];
        state.libraryFiles = [];
        state.projects = [];
        state.selectedProjectId = "";
        state.projectsLoadRequestId += 1;
        renderProjects();
        renderProjectPicker();
        resetMemoryForm();
        renderMemories();
        renderFileList();
      }
      window.setTimeout(async () => {
        await refreshUser().catch(() => {});
        if (state.user) await loadProjects().catch(() => {});
        if (state.view === "memory") await loadMemories().catch(() => {});
        if (state.view === "files" && state.user) await loadUserFileLibrary().catch(() => {});
        window.MINDCORE_CODE_STUDIO?.reload?.();
        if (event === "PASSWORD_RECOVERY") {
          state.authMode = "reset";
          updateAuthMode();
          if (!authDialog.open) authDialog.showModal();
        } else if (event === "SIGNED_OUT") {
          state.authMode = "login";
          updateAuthMode();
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
  initSupabase();
})();
