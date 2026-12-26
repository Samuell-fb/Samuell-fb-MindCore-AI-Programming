(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const modelSelect = $("#three-d-model");
  const inspectButton = $("#three-d-inspect-button");
  const statusNode = $("#three-d-schema-status");
  const resultsNode = $("#three-d-schema-results");
  const modeSelect = $("#three-d-mode");
  let lastInspection = null;

  function setStatus(message, state) {
    if (!statusNode) return;
    statusNode.textContent = message;
    statusNode.dataset.state = state || "idle";
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }
  function renderInspection(space) {
    if (!resultsNode) return;
    resultsNode.replaceChildren();
    const header = element("div","three-d-schema-header");
    header.append(
      element("strong","",space.title || space.id),
      element("span","three-d-schema-verified","ESQUEMA CONSULTADO")
    );
    resultsNode.append(header);
    const facts = element("div","three-d-schema-facts");
    facts.append(
      element("p","","Space: " + space.host),
      element("p","","Modos declarados: " + (space.modes || []).join(", ")),
      element("p","","Autenticación: " + (space.authHint || "Consulta agents.md del Space.")),
      element("p","","Cuota: " + (space.quotaHint || "Depende de la cuota vigente de Hugging Face."))
    );
    resultsNode.append(facts);
    const endpointsTitle = element("h3","three-d-schema-endpoints-title","Endpoints detectados");
    resultsNode.append(endpointsTitle);
    const endpoints = Array.isArray(space.endpoints) ? space.endpoints : [];
    if (!endpoints.length) {
      resultsNode.append(element("p","three-d-schema-empty","El Space respondió, pero no publicó endpoints nombrados en el esquema."));
    }
    for (const endpoint of endpoints) {
      const card = element("article","three-d-schema-endpoint");
      const title = element("strong","",endpoint.apiName || "Endpoint");
      const fn = element("small","","fn_index: " + (endpoint.fnIndex ?? "no localizado"));
      card.append(title,fn);
      const params = Array.isArray(endpoint.parameters) ? endpoint.parameters : [];
      if (params.length) {
        const list = element("ul","three-d-schema-param-list");
        for (const param of params) {
          const name = param.parameter_name || param.label || "parámetro";
          const type = param.type || param.python_type || param.component || "tipo no declarado";
          list.append(element("li","",String(name) + " · " + String(type)));
        }
        card.append(list);
      } else {
        card.append(element("p","three-d-schema-empty","No se detectaron parámetros en la respuesta del esquema."));
      }
      resultsNode.append(card);
    }
    const footer = element("p","three-d-schema-note",
      "La inspección confirma que el Space responde y permite leer su esquema. Todavía no se inició una generación ni se reservó GPU."
    );
    resultsNode.append(footer);
  }
  async function inspectSelectedSpace() {
    const client = window.MINDCORE_SUPABASE || null;
    const model = modelSelect?.value || "";
    if (!client) {
      setStatus("No se encontró la conexión de Supabase. Recarga la página e inicia sesión.","error");
      return;
    }
    const {data:sessionData} = await client.auth.getSession();
    if (!sessionData?.session?.user) {
      setStatus("Inicia sesión para verificar el Space desde tu cuenta.","error");
      return;
    }
    if (inspectButton) {
      inspectButton.disabled = true;
      inspectButton.textContent = "Consultando esquema…";
    }
    setStatus("Consultando agents.md, gradio_api/info y config…","loading");
    if (resultsNode) resultsNode.replaceChildren();
    try {
      const {data,error} = await client.functions.invoke("three-d-gateway",{
        body:{action:"inspect",model}
      });
      if (error) {
        let message = data?.message || error.message || "No se pudo consultar el Space.";
        try {
          const context = error.context;
          if (context && typeof context.json === "function") {
            const detail = await context.json();
            message = detail?.message || detail?.error || message;
          }
        } catch {}
        throw new Error(message);
      }
      if (!data?.ok || !data?.space) throw new Error(data?.message || data?.error || "El Space no devolvió un esquema válido.");
      lastInspection = data.space;
      renderInspection(data.space);
      setStatus("Esquema verificado. La generación 3D todavía no se ha iniciado.","success");
    } catch (error) {
      lastInspection = null;
      setStatus(error?.message || "No se pudo verificar el Space.","error");
      if (resultsNode) {
        resultsNode.replaceChildren(element("p","three-d-schema-error",error?.message || "Error desconocido."));
      }
    } finally {
      if (inspectButton) {
        inspectButton.disabled = false;
        inspectButton.textContent = "Verificar API del modelo";
      }
    }
  }
  inspectButton?.addEventListener("click",inspectSelectedSpace);
  modelSelect?.addEventListener("change",() => {
    lastInspection = null;
    if (resultsNode) resultsNode.replaceChildren();
    setStatus("Selecciona «Verificar API del modelo» para consultar su esquema real.","idle");
  });
  modeSelect?.addEventListener("change",() => {
    if (!lastInspection) return;
    const mode = modeSelect.value;
    if (!(lastInspection.modes || []).includes(mode)) {
      setStatus("Este Space no declara compatibilidad con el modo «"+mode+"». Elige otro modo o verifica otro modelo.","warning");
    } else {
      setStatus("El Space declara compatibilidad con «"+mode+"». La generación aún no se ha iniciado.","success");
    }
  });
  if (inspectButton) inspectButton.disabled = false;
  setStatus("Verificación de API disponible. Requiere iniciar sesión y tener HF_TOKEN configurado en Supabase.","idle");
})();