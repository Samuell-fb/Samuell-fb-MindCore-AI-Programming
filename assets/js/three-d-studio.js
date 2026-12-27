(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const modelSelect = $("#three-d-model");
  const modeSelect = $("#three-d-mode");
  const inspectButton = $("#three-d-inspect-button");
  const generateButton = $("#three-d-generate-button");
  const endpointSelect = $("#three-d-endpoint");
  const schemaStatus = $("#three-d-schema-status");
  const generationStatus = $("#three-d-generation-status");
  const schemaResults = $("#three-d-schema-results");
  const taskHistory = $("#three-d-task-history");
  const refreshTasksButton = $("#three-d-refresh-tasks");
  const resultPanel = $("#three-d-result");
  const resultViewer = $("#three-d-result-viewer");
  const resultActions = $("#three-d-result-actions");
  const resultState = $("#three-d-result-state");
  let client = null;
  let user = null;
  let lastInspection = null;
  let pollTimer = null;
  let activePollId = 0;
  let historyRequestId = 0;
  let currentTaskId = "";
  let currentModel = "";

  function text(node, value) {
    if (node) node.textContent = String(value ?? "");
  }
  function setSchemaStatus(message, state) {
    text(schemaStatus, message);
    if (schemaStatus) schemaStatus.dataset.state = state || "idle";
  }
  function setGenerationStatus(message, state) {
    text(generationStatus, message);
    if (generationStatus) generationStatus.dataset.state = state || "idle";
  }
  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = String(content);
    return element;
  }
  function notify(message) {
    const toast = document.querySelector("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    clearTimeout(toast._mindcore3dTimer);
    toast._mindcore3dTimer = setTimeout(() => toast.classList.remove("visible"), 3600);
  }
  function selectedProjectId() {
    return window.MINDCORE_PROJECTS?.getSelectedId?.() || null;
  }
  function safeError(data, fallback) {
    return data?.message || data?.error || fallback;
  }
  function resetEndpointPicker(message) {
    if (!endpointSelect) return;
    endpointSelect.replaceChildren();
    const option = node("option", "", message);
    option.value = "";
    endpointSelect.append(option);
    endpointSelect.disabled = true;
    if (generateButton) generateButton.disabled = true;
  }
  function endpointSupportsText(endpoint) {
    const params = Array.isArray(endpoint.parameters) ? endpoint.parameters : [];
    const fileInput = params.some(param => /image|file|gallery|uploadbutton/i.test(String(param.componentType || "") + " " + String(param.type || "")));
    const textInput = params.some(param => /textbox|text|str|string/i.test(String(param.componentType || "") + " " + String(param.type || "")) || /prompt|description|caption/i.test(String(param.parameterName || "") + " " + String(param.label || "")));
    return textInput && !fileInput;
  }
  function renderEndpointPicker(space) {
    resetEndpointPicker("Solo inspección en esta fase");
    const endpoints = Array.isArray(space.endpoints) ? space.endpoints : [];
    for (const endpoint of endpoints) {
      const option = node("option", "", endpoint.apiName || "Endpoint");
      option.value = endpoint.apiName || "";
      endpointSelect.append(option);
    }
    endpointSelect.disabled = true;
    if (generateButton) {
      generateButton.disabled = true;
      generateButton.textContent = "Generación no habilitada";
    }
  }
  function renderInspection(space) {
    if (!schemaResults) return;
    schemaResults.replaceChildren();
    const header = node("div", "three-d-schema-header");
    header.append(
      node("strong", "", space.title || space.id),
      node("span", "three-d-schema-verified", "ESQUEMA CONSULTADO")
    );
    schemaResults.append(header);
    const facts = node("div", "three-d-schema-facts");
    facts.append(
      node("p", "", "Space: " + space.host),
      node("p", "", "Modos declarados: " + (space.modes || []).join(", ")),
      node("p", "", "Autenticación: " + (space.authHint || "Token configurado únicamente en el servidor.")),
      node("p", "", "Cuota: " + (space.quotaHint || "Se aplican límites del servicio compartido."))
    );
    schemaResults.append(facts);
    const title = node("h3", "three-d-schema-endpoints-title", "Endpoints detectados");
    schemaResults.append(title);
    const endpoints = Array.isArray(space.endpoints) ? space.endpoints : [];
    if (!endpoints.length) schemaResults.append(node("p", "three-d-schema-empty", "El Space respondió, pero no publicó endpoints nombrados."));
    for (const endpoint of endpoints) {
      const card = node("article", "three-d-schema-endpoint");
      card.append(
        node("strong", "", endpoint.apiName || "Endpoint"),
        node("small", "", "fn_index: " + (endpoint.fnIndex ?? "no localizado"))
      );
      const params = Array.isArray(endpoint.parameters) ? endpoint.parameters : [];
      const list = node("ul", "three-d-schema-param-list");
      for (const param of params) {
        const label = param.label || param.parameterName || "Entrada";
        const detail = [param.componentType, param.type].filter(Boolean).join(" · ");
        list.append(node("li", "", label + (detail ? " · " + detail : "")));
      }
      if (params.length) card.append(list);
      else card.append(node("p", "three-d-schema-empty", "Sin parámetros publicados."));
      schemaResults.append(card);
    }
    schemaResults.append(node("p", "three-d-schema-note", space.generationBlockReason
      || (space.id === "tencent/Hunyuan3D-2.1"
        ? "El Space responde, pero la generación de texto permanece deshabilitada hasta que su código oficial inicialice el componente de texto a imagen."
        : "TRELLIS.2 requiere una imagen; en esta fase solo se consulta el esquema y no se envían entradas visuales.")));
    renderEndpointPicker(space);
  }
  async function invoke(body) {
    if (!client || !user) throw new Error("Inicia sesión para usar 3D Studio.");
    const {data,error} = await client.functions.invoke("three-d-gateway", {body});
    if (error) {
      let message = error.message || "No se pudo conectar con el gateway 3D.";
      try {
        if (typeof error.context?.json === "function") {
          const detail = await error.context.json();
          message = safeError(detail,message);
        }
      } catch {}
      throw new Error(message);
    }
    if (data?.error) throw new Error(safeError(data,"La solicitud 3D no pudo completarse."));
    return data;
  }
  async function inspectSelectedSpace() {
    if (!client || !user) {
      setSchemaStatus("Inicia sesión para consultar el esquema del Space.", "error");
      return;
    }
    const model = modelSelect?.value || "";
    if (inspectButton) {
      inspectButton.disabled = true;
      inspectButton.textContent = "Consultando esquema…";
    }
    resetEndpointPicker("Consultando endpoint…");
    setSchemaStatus("Leyendo agents.md, gradio_api/info y config…", "loading");
    if (schemaResults) schemaResults.replaceChildren();
    try {
      const data = await invoke({action:"inspect",model});
      if (!data?.ok || !data?.space) throw new Error("El Space no devolvió un esquema válido.");
      lastInspection = data.space;
      currentModel = model;
      renderInspection(data.space);
      const generationReady = data.space.generationAvailable === true;
      setSchemaStatus(generationReady
        ? "El proveedor confirma una ruta de generación habilitada. La tarea sigue sujeta a cuota."
        : (data.space.generationBlockReason || "Esquema consultado; el proveedor aún no habilita generación en MindCore."), generationReady ? "success" : "warning");
      setGenerationStatus(generationReady
        ? "El proveedor habilitó una ruta de generación; revisa el cupo antes de enviar."
        : "Generación bloqueada de forma segura: no se consumirá cuota mientras el Space no habilite esta función.", "warning");
    } catch (error) {
      lastInspection = null;
      resetEndpointPicker("Endpoint no disponible");
      setSchemaStatus(error?.message || "No se pudo verificar el Space.", "error");
      schemaResults?.replaceChildren(node("p","three-d-schema-error",error?.message || "Error desconocido."));
    } finally {
      if (inspectButton) {
        inspectButton.disabled = false;
        inspectButton.textContent = "Verificar API del modelo";
      }
    }
  }
  function clearResult() {
    if (resultPanel) resultPanel.hidden = true;
    resultViewer?.replaceChildren();
    resultActions?.replaceChildren();
  }
  function showResult(result, taskId) {
    if (!resultPanel || !resultViewer || !resultActions) return;
    clearResult();
    resultPanel.hidden = false;
    text(resultState, "GUARDADO EN MIS ARCHIVOS");
    const extension = String(result.name || "").split(".").pop()?.toLowerCase() || "";
    if (result.downloadUrl && ["glb","gltf"].includes(extension)) {
      const viewer = document.createElement("model-viewer");
      viewer.setAttribute("src", result.downloadUrl);
      viewer.setAttribute("camera-controls", "");
      viewer.setAttribute("auto-rotate", "");
      viewer.setAttribute("shadow-intensity", "1");
      viewer.setAttribute("environment-image", "neutral");
      viewer.setAttribute("ar", "");
      viewer.setAttribute("alt", "Modelo 3D generado en MindCore");
      resultViewer.append(viewer);
    } else {
      resultViewer.append(node("p","three-d-schema-note","Este formato se guardó en Mis archivos. La vista previa directa está disponible para GLB y GLTF."));
    }
    if (result.downloadUrl) {
      const link = document.createElement("a");
      link.className = "primary-button";
      link.href = result.downloadUrl;
      link.download = result.name || "mindcore-model.glb";
      link.rel = "noopener";
      link.textContent = "Descargar " + (result.name || "modelo 3D");
      resultActions.append(link);
    }
    const files = document.createElement("button");
    files.type = "button";
    files.className = "secondary-button";
    files.textContent = "Abrir Mis archivos";
    files.addEventListener("click", () => document.querySelector('[data-view="files"]')?.click());
    resultActions.append(files);
    resultActions.append(node("small","three-d-result-meta",(result.size ? (result.size/1024/1024).toFixed(2)+" MB · " : "")+"Tarea "+taskId.slice(0,8)));
  }
  function renderTasks(rows) {
    if (!taskHistory) return;
    taskHistory.replaceChildren();
    if (!rows.length) {
      taskHistory.append(node("p","","Todavía no hay generaciones guardadas. El primer modelo aparecerá aquí."));
      return;
    }
    for (const row of rows) {
      const card = node("article","three-d-task-row");
      const info = node("div","three-d-task-copy");
      info.append(
        node("strong","",row.prompt || row.model_id || "Generación 3D"),
        node("small","",new Date(row.created_at).toLocaleString("es-GT",{dateStyle:"medium",timeStyle:"short"}))
      );
      const status = node("span","three-d-task-status "+String(row.status || "unknown"),String(row.status || "desconocido").toUpperCase());
      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary-button";
      button.dataset.threeDTaskId = row.id;
      button.textContent = row.status === "succeeded" ? "Ver resultado" : ["queued","running","submitting"].includes(row.status) ? "Actualizar" : "Ver estado";
      card.append(info,status,button);
      if (row.error_message) card.append(node("p","three-d-task-error",row.error_message));
      taskHistory.append(card);
    }
  }
  async function loadTaskHistory() {
    if (!taskHistory) return;
    if (!client || !user) {
      taskHistory.replaceChildren(node("p","","Inicia sesión para consultar tus tareas privadas."));
      return;
    }
    const requestId = ++historyRequestId;
    const owner = user.id;
    const {data,error} = await client.from("three_d_tasks")
      .select("id,user_id,project_id,model_id,prompt,status,progress,error_message,result_file_id,created_at,updated_at")
      .eq("user_id",owner).order("created_at",{ascending:false}).limit(10);
    if (requestId !== historyRequestId || user?.id !== owner) return;
    if (error) {
      taskHistory.replaceChildren(node("p","three-d-task-error","No se pudo cargar el historial: "+error.message));
      return;
    }
    renderTasks(data || []);
  }
  async function pollTask(taskId, model, pollId = ++activePollId, attempts = 0) {
    if (pollTimer) clearTimeout(pollTimer);
    if (pollId !== activePollId || !user) return;
    setGenerationStatus("Consultando el estado de la tarea…","loading");
    try {
      const data = await invoke({action:"status",model,taskId});
      if (pollId !== activePollId) return;
      if (data.status === "succeeded") {
        setGenerationStatus(data.progress || "Modelo guardado en Mis archivos.","success");
        if (data.result) showResult(data.result,taskId);
        await loadTaskHistory();
        return;
      }
      if (data.status === "failed" || data.status === "cancelled") {
        setGenerationStatus(data.error || data.progress || "La generación no se completó.","error");
        await loadTaskHistory();
        return;
      }
      setGenerationStatus(data.progress || "La generación continúa en la cola de Hugging Face.","loading");
      await loadTaskHistory();
      if (attempts >= 90) {
        setGenerationStatus("La tarea sigue guardada. Pulsa Actualizar en el historial para continuar consultando.","warning");
        return;
      }
      pollTimer = setTimeout(() => pollTask(taskId,model,pollId,attempts+1),9000);
    } catch (error) {
      if (pollId !== activePollId) return;
      setGenerationStatus(error?.message || "No se pudo consultar el estado.","error");
      pollTimer = setTimeout(() => pollTask(taskId,model,pollId,attempts+1),15000);
    }
  }
  async function startGeneration() {
    if (!client || !user) {
      document.querySelector("#top-auth-button")?.click();
      setGenerationStatus("Inicia sesión para generar un modelo.","error");
      return;
    }
    const model = modelSelect?.value || "";
    const prompt = String($("#three-d-prompt")?.value || "").trim();
    const apiName = String(endpointSelect?.value || "");
    if (!lastInspection || lastInspection.id !== model || lastInspection.generationAvailable !== true) {
      setGenerationStatus(lastInspection?.generationBlockReason || "El Space no declara una ruta de generación operativa. La inspección está disponible, pero no se iniciará un trabajo GPU.", "warning");
      return;
    }
    if (!lastInspection || lastInspection.id !== model || !apiName) {
      setGenerationStatus("Verifica primero el esquema y selecciona un endpoint.","error");
      return;
    }
    if (!prompt) {
      setGenerationStatus("Describe el objeto o personaje antes de generar.","error");
      return;
    }
    if (prompt.length > 3000) {
      setGenerationStatus("La descripción supera el límite de 3.000 caracteres.","error");
      return;
    }
    if (generateButton) {
      generateButton.disabled = true;
      generateButton.textContent = "Enviando tarea…";
    }
    clearResult();
    setGenerationStatus("Validando esquema y cuota compartida…","loading");
    try {
      const data = await invoke({
        action:"generate",
        model,
        apiName,
        prompt,
        projectId:selectedProjectId(),
      });
      if (!data?.taskId) throw new Error("El gateway no devolvió el identificador de la tarea.");
      currentTaskId = data.taskId;
      setGenerationStatus(data.message || "Tarea enviada a Hugging Face.","success");
      await loadTaskHistory();
      const pollId = ++activePollId;
      pollTask(data.taskId,model,pollId);
    } catch (error) {
      setGenerationStatus(error?.message || "No se pudo iniciar la generación.","error");
      notify(error?.message || "Error al iniciar la generación 3D.");
    } finally {
      if (generateButton) {
        generateButton.disabled = !(lastInspection?.generationAvailable === true && endpointSelect?.value && user);
        generateButton.textContent = lastInspection?.generationAvailable === true ? "Generar modelo 3D" : "Generación no habilitada";
      }
    }
  }
  async function refreshTask(taskId) {
    const {data,error} = await client.from("three_d_tasks")
      .select("id,model_id,status").eq("id",taskId).eq("user_id",user.id).maybeSingle();
    if (error || !data) {
      notify("No se encontró esa tarea de tu cuenta.");
      return;
    }
    const pollId = ++activePollId;
    pollTask(taskId,data.model_id,pollId);
  }
  function bindAuth() {
    client = window.MINDCORE_SUPABASE || null;
    if (!client) {
      setSchemaStatus("Supabase todavía no está conectado.","error");
      return;
    }
    client.auth.getUser().then(({data}) => {
      user = data?.user || null;
      loadTaskHistory();
    }).catch(() => { user = null; });
    client.auth.onAuthStateChange((_event,session) => {
      const next = session?.user || null;
      if ((user?.id || null) !== (next?.id || null)) {
        activePollId += 1;
        if (pollTimer) clearTimeout(pollTimer);
        clearResult();
        currentTaskId = "";
      }
      user = next;
      loadTaskHistory();
      if (generateButton) generateButton.disabled = !(lastInspection && endpointSelect?.value && user);
    });
  }
  inspectButton?.addEventListener("click",inspectSelectedSpace);
  generateButton?.addEventListener("click",startGeneration);
  refreshTasksButton?.addEventListener("click",loadTaskHistory);
  taskHistory?.addEventListener("click",event => {
    const button = event.target.closest("button[data-three-d-task-id]");
    if (button && user) refreshTask(button.dataset.threeDTaskId);
  });
  endpointSelect?.addEventListener("change",() => {
    if (generateButton) generateButton.disabled = !(lastInspection && endpointSelect.value && user);
  });
  modelSelect?.addEventListener("change",() => {
    lastInspection = null;
    resetEndpointPicker("Verifica el esquema del modelo seleccionado");
    schemaResults?.replaceChildren();
    clearResult();
    setSchemaStatus("Selecciona «Verificar API del modelo» para consultar su esquema real.","idle");
    setGenerationStatus("La generación está bloqueada hasta que el Space oficial habilite una ruta compatible.","warning");
  });
  modeSelect?.addEventListener("change",() => {
    if (modeSelect.value !== "text") {
      setGenerationStatus("El modo de imagen está deshabilitado hasta añadir revisión segura de entradas visuales.","warning");
    }
  });
  resetEndpointPicker("Verifica el Space para cargar endpoints");
  bindAuth();
  setSchemaStatus("Verificación dinámica disponible. El token HF nunca sale de Supabase.","idle");
  setGenerationStatus("La generación GPU está bloqueada: el Space oficial no ha inicializado texto a 3D. No se consumirá cuota.","warning");
})();