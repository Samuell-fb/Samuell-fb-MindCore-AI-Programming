(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const STUDIO_MAX_FILE_BYTES = 512 * 1024;
  const STUDIO_MAX_PROJECT_BYTES = 2 * 1024 * 1024;
  const ALLOWED = new Set(["html","htm","css","js","mjs","ts","json","md","txt","py","xml","sql","csv"]);
  const DEFAULTS = {
    "index.html": [
      "<!doctype html>","<html lang=\"es\">","<head>","  <meta charset=\"utf-8\">",
      "  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
      "  <title>Mi proyecto MindCore</title>","</head>","<body>","  <main class=\"page\">",
      "    <span class=\"eyebrow\">MINDCORE / CODE STUDIO</span>","    <h1>Hola, creador.</h1>",
      "    <p>Edita HTML, CSS y JavaScript por separado.</p>","    <button id=\"demo-button\" type=\"button\">Probar interacción</button>",
      "    <p id=\"demo-output\" aria-live=\"polite\"></p>","  </main>","</body>","</html>"
    ].join("\n"),
    "styles.css": [
      "*{box-sizing:border-box}",
      "body{margin:0;min-height:100vh;display:grid;place-items:center;padding:28px;font-family:system-ui,sans-serif;color:#eef5ff;background:radial-gradient(circle at 20% 0%,#263b72,#090f1e 62%)}",
      ".page{width:min(100%,640px);padding:clamp(24px,5vw,44px);border:1px solid #415985;border-radius:22px;background:#101c32;box-shadow:0 24px 80px #0007}",
      ".eyebrow{color:#7ee9f5;font-size:11px;letter-spacing:2px}","h1{margin:14px 0;color:#fff;font-size:clamp(32px,6vw,50px)}",
      "p{color:#b7c7df;line-height:1.7}","button{margin-top:8px;padding:11px 16px;border:0;border-radius:10px;color:#061323;background:linear-gradient(110deg,#a48aff,#5ee6ef);font-weight:750;cursor:pointer}"
    ].join("\n"),
    "app.js": [
      "document.querySelector('#demo-button')?.addEventListener('click',()=>{",
      "  const output=document.querySelector('#demo-output');",
      "  if(output)output.textContent='¡Tu JavaScript funciona en la vista previa aislada!';",
      "});"
    ].join("\n")
  };

  let client = null;
  let user = null;
  let ownerKey = "guest";
  let files = {};
  let active = "index.html";
  let dirty = false;
  let saving = false;
  let loading = false;
  let loadRequestId = 0;
  let previewScripts = false;
  let authSubscription = null;

  function toast(message) {
    const node = $("#toast");
    if (!node) return;
    node.textContent = message;
    node.classList.add("visible");
    window.clearTimeout(window.__mindcoreStudioToast);
    window.__mindcoreStudioToast = window.setTimeout(() => node.classList.remove("visible"), 3500);
  }
  function ext(name) { return String(name || "").toLowerCase().split(".").pop() || ""; }
  function safeName(value) {
    const raw = String(value || "").normalize("NFKC").split(/[\\/]/).pop() || "";
    const name = raw.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 80);
    return name && ALLOWED.has(ext(name)) ? name : "";
  }
  function mime(name) {
    return ({
      html:"text/html;charset=utf-8",htm:"text/html;charset=utf-8",css:"text/css;charset=utf-8",
      js:"text/javascript;charset=utf-8",mjs:"text/javascript;charset=utf-8",ts:"text/plain;charset=utf-8",
      json:"application/json;charset=utf-8",md:"text/markdown;charset=utf-8",txt:"text/plain;charset=utf-8",
      py:"text/x-python;charset=utf-8",xml:"application/xml;charset=utf-8",sql:"application/sql;charset=utf-8",
      csv:"text/csv;charset=utf-8"
    })[ext(name)] || "text/plain;charset=utf-8";
  }
  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "Tamaño desconocido";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  }
  function storageKey() { return "mindcore-code-studio-v2:" + ownerKey; }
  function status(message, kind) {
    const node = $("#studio-save-status");
    if (node) { node.textContent = message; node.dataset.state = kind || "idle"; }
    const label = $("#studio-storage-label");
    if (label) label.textContent = user ? "Supabase privado · " + user.id.slice(0, 8) : "Borrador local · Sin sesión";
  }
  function persistLocal() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify({files,active,updatedAt:new Date().toISOString()}));
    } catch {
      toast("No se pudo guardar el borrador local. Reduce el tamaño del proyecto.");
    }
  }
  function readLocal(owner) {
    const key = "mindcore-code-studio-v2:" + (owner || "guest");
    const result = {...DEFAULTS};
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      if (!parsed || !parsed.files || typeof parsed.files !== "object") return result;
      for (const [rawName, content] of Object.entries(parsed.files)) {
        const name = safeName(rawName);
        if (!name || typeof content !== "string") continue;
        if (new TextEncoder().encode(content).byteLength <= STUDIO_MAX_FILE_BYTES) result[name] = content;
      }
    } catch {}
    return result;
  }
  function totalBytes() {
    return Object.values(files).reduce((sum, content) => sum + new TextEncoder().encode(content).byteLength, 0);
  }
  function renderEditor() {
    const textarea = $("#studio-code-input");
    if (!textarea) return;
    textarea.value = files[active] || "";
    const heading = $("#studio-current-file"); if (heading) heading.textContent = active;
    const info = $("#studio-current-info");
    if (info) info.textContent = ext(active).toUpperCase() + " · " + formatBytes(new TextEncoder().encode(textarea.value).byteLength);
    const count = $("#studio-char-count");
    if (count) count.textContent = textarea.value.length.toLocaleString("es-GT") + " caracteres";
    renderActiveTabs();
  }
  function renderActiveTabs() {
    document.querySelectorAll("#studio-file-tree [data-studio-file],#studio-file-tabs [data-studio-file]").forEach(button => {
      const selected = button.dataset.studioFile === active;
      button.classList.toggle("active", selected);
      if (button.getAttribute("role") === "tab") button.setAttribute("aria-selected", String(selected));
      const dot = button.querySelector(".studio-tab-status");
      if (dot) dot.textContent = selected && dirty ? "●" : "";
    });
  }
  function selectFile(name) {
    if (!Object.prototype.hasOwnProperty.call(files, name)) return;
    active = name;
    persistLocal();
    renderFileList();
  }
  function renderFileList() {
    const tree = $("#studio-file-tree"), tabs = $("#studio-file-tabs");
    if (!tree || !tabs) return;
    tree.replaceChildren(); tabs.replaceChildren();
    const pinned = ["index.html","styles.css","app.js"];
    const names = Object.keys(files).sort((a,b) => {
      const ai = pinned.indexOf(a), bi = pinned.indexOf(b);
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
      return a.localeCompare(b);
    });
    for (const name of names) {
      const kind = ext(name);
      const entry = document.createElement("div"); entry.className = "studio-tree-entry";
      const pick = document.createElement("button"); pick.type = "button"; pick.className = "studio-tree-file";
      pick.dataset.studioFile = name; pick.setAttribute("role","treeitem");
      const glyph = document.createElement("span"); glyph.className = "studio-file-type studio-file-type-" + kind;
      glyph.textContent = kind === "html" || kind === "htm" ? "5" : kind === "css" ? "#" : kind === "js" || kind === "mjs" ? "JS" : kind.toUpperCase().slice(0,2);
      const label = document.createElement("span"); label.textContent = name;
      pick.append(glyph,label); pick.addEventListener("click",() => selectFile(name));
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "studio-tree-remove";
      remove.textContent = "×"; remove.title = "Eliminar " + name; remove.setAttribute("aria-label","Eliminar " + name);
      remove.addEventListener("click",() => deleteFile(name));
      entry.append(pick,remove); tree.append(entry);

      const tab = document.createElement("button"); tab.type = "button"; tab.className = "studio-tab";
      tab.dataset.studioFile = name; tab.setAttribute("role","tab");
      const tabLabel = document.createElement("span"); tabLabel.textContent = name;
      const dot = document.createElement("span"); dot.className = "studio-tab-status";
      tab.append(tabLabel,dot); tab.addEventListener("click",() => selectFile(name)); tabs.append(tab);
    }
    renderEditor();
  }
  function markDirty() {
    const textarea = $("#studio-code-input"); if (!textarea) return;
    files[active] = textarea.value;
    dirty = true; persistLocal(); status("Cambios sin guardar","dirty");
    const count = $("#studio-char-count");
    if (count) count.textContent = textarea.value.length.toLocaleString("es-GT") + " caracteres";
    renderActiveTabs();
  }
  function buildPreview() {
    let html = files["index.html"] || DEFAULTS["index.html"];
    html = html.replace(/<link\b[^>]*href=["'](?:\.\/)?styles\.css(?:\?[^"']*)?["'][^>]*>/gi,"");
    html = html.replace(/<script\b[^>]*src=["'](?:\.\/)?app\.js(?:\?[^"']*)?["'][^>]*>\s*<\/script>/gi,"");
    const css = String(files["styles.css"] || "").replace(/<\/style/gi,"<\\/style");
    const js = previewScripts ? String(files["app.js"] || "").replace(/<\/script/gi,"<\\/script") : "";
    const csp = "default-src 'none'; img-src data: blob:; media-src data: blob:; style-src 'unsafe-inline'; font-src data:; script-src " +
      (js ? "'unsafe-inline'" : "'none'") +
      "; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'";
    const securityMeta = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">';
    const styleTag = css ? "<style>" + css + "</style>" : "";
    const scriptTag = js ? "<script>" + js + "<" + "/script>" : "";
    if (/<head(?:\s[^>]*)?>/i.test(html)) {
      html = html.replace(/<head(?:\s[^>]*)?>/i, match => match + securityMeta + styleTag);
    } else {
      html = "<!doctype html><html lang='es'><head><meta charset='utf-8'>" + securityMeta + styleTag + "</head><body>" + html + "</body></html>";
    }
    if (scriptTag) {
      if (/<\/body>/i.test(html)) html = html.replace(/<\/body>/i,scriptTag + "</body>");
      else html += scriptTag;
    }
    return html;
  }
  function updatePreview() {
    const frame = $("#studio-preview-frame"); if (!frame) return;
    frame.setAttribute("sandbox",previewScripts ? "allow-scripts" : "");
    frame.srcdoc = buildPreview();
    status("Vista previa actualizada",dirty ? "dirty" : "idle");
  }
  async function saveCloudFile(name, content, owner) {
    if (!client || !owner || user?.id !== owner) throw new Error("La sesión cambió. Inicia sesión de nuevo.");
    const data = new Blob([content],{type:mime(name)});
    const path = owner + "/code-studio/" + name;
    const uploaded = await client.storage.from("user-files").upload(path,data,{
      upsert:true,contentType:mime(name),cacheControl:"3600"
    });
    if (uploaded.error) throw uploaded.error;
    const query = await client.from("user_files").select("id")
      .eq("user_id",owner).eq("bucket_id","user-files").eq("storage_path",path).maybeSingle();
    if (query.error) throw query.error;
    const meta = {
      user_id:owner,bucket_id:"user-files",storage_path:path,original_name:name,
      mime_type:mime(name),size_bytes:data.size,extracted_text:content.slice(0,28000),
      conversation_id:null,message_id:null
    };
    const saved = query.data?.id
      ? await client.from("user_files").update(meta).eq("id",query.data.id).eq("user_id",owner)
      : await client.from("user_files").insert(meta);
    if (saved.error) throw saved.error;
  }
  async function saveProject() {
    if (saving) return;
    const owner = user?.id || null;
    if (totalBytes() > STUDIO_MAX_PROJECT_BYTES) { toast("El proyecto supera el límite total de 2 MB."); return; }
    for (const [name,content] of Object.entries(files)) {
      if (new TextEncoder().encode(content).byteLength > STUDIO_MAX_FILE_BYTES) {
        toast(name + " supera el límite de 512 KB."); return;
      }
    }
    saving = true;
    const button = $("#studio-save-button"); if (button) { button.disabled = true; button.textContent = "Guardando…"; }
    status("Guardando proyecto…","saving");
    try {
      persistLocal();
      if (owner) {
        for (const [name,content] of Object.entries(files)) {
          await saveCloudFile(name,content,owner);
          if (user?.id !== owner) throw new Error("La cuenta cambió durante el guardado.");
        }
        status("Proyecto sincronizado en Supabase","saved");
      } else {
        status("Guardado local · Inicia sesión para sincronizar","local");
        toast("Se guardó en este navegador. Inicia sesión para sincronizar tu proyecto.");
      }
      dirty = false; renderActiveTabs();
    } catch (error) {
      status("Error al guardar","error");
      toast("No se pudo guardar el proyecto: " + (error.message || "error desconocido"));
    } finally {
      saving = false; if (button) { button.disabled = false; button.textContent = "Guardar proyecto"; }
    }
  }
  async function loadProject() {
    const requestId=++loadRequestId;
    const owner=user?.id||null;
    const activeClient=client;
    const isCurrent=()=>requestId===loadRequestId&&(user?.id||null)===owner;
    ownerKey=owner||"guest";
    files=readLocal(ownerKey);
    const localState=(()=>{
      try{return JSON.parse(localStorage.getItem(storageKey())||"null");}catch{return null;}
    })();
    active=localState?.active&&Object.prototype.hasOwnProperty.call(files,localState.active)?localState.active:"index.html";
    dirty=false;
    if(owner&&activeClient){
      loading=true;status("Sincronizando desde Supabase…","loading");
      try{
        const prefix=owner+"/code-studio/";
        const result=await activeClient.from("user_files").select("storage_path,original_name,size_bytes")
          .eq("user_id",owner).eq("bucket_id","user-files").like("storage_path",prefix+"%")
          .order("created_at",{ascending:false}).limit(50);
        if(!isCurrent())return;
        if(result.error)throw result.error;
        const cloudFiles={},unavailable=[];
        for(const row of result.data||[]){
          if(!isCurrent())return;
          if(!String(row.storage_path||"").startsWith(prefix))continue;
          const name=safeName(row.original_name);
          if(!name||Number(row.size_bytes||0)>STUDIO_MAX_FILE_BYTES)continue;
          const downloaded=await activeClient.storage.from("user-files").download(row.storage_path);
          if(!isCurrent())return;
          if(downloaded.error||!downloaded.data){unavailable.push(name);continue;}
          cloudFiles[name]=await downloaded.data.text();
          if(!isCurrent())return;
        }
        // A successful remote listing is authoritative, including an empty
        // listing. This prevents deleted cloud files from reappearing from localStorage.
        files=Object.keys(cloudFiles).length?cloudFiles:{...DEFAULTS};
        status(unavailable.length?"Proyecto parcialmente sincronizado · "+unavailable.length+" archivo(s) no disponible(s)":"Proyecto sincronizado","saved");
        persistLocal();
        if(unavailable.length)toast("Algunos archivos remotos no se pudieron descargar. No se restauraron copias locales antiguas.");
      }catch(error){
        if(!isCurrent())return;
        status("Borrador local · Falló la sincronización","error");
        toast("No se pudo recuperar Code Studio: "+(error.message||"error desconocido"));
      }finally{
        if(requestId===loadRequestId)loading=false;
      }
    }else{
      loading=false;
      status("Borrador local · Sin sesión","local");
    }
    if(!isCurrent())return;
    if(!Object.prototype.hasOwnProperty.call(files,active))active=Object.keys(files)[0]||"index.html";
    renderFileList();updatePreview();
  }
  async function deleteFile(name) {
    if (!Object.prototype.hasOwnProperty.call(files,name)) return;
    if (!window.confirm("¿Eliminar " + name + " del proyecto?")) return;
    const owner = user?.id || null;
    if (owner && client) {
      const path = owner + "/code-studio/" + name;
      const removed = await client.storage.from("user-files").remove([path]);
      if (removed.error) { toast("No se pudo eliminar el archivo remoto: " + removed.error.message); return; }
      const meta = await client.from("user_files").delete()
        .eq("user_id",owner).eq("bucket_id","user-files").eq("storage_path",path);
      if (meta.error) { toast("El objeto se quitó, pero falló la limpieza de metadata: " + meta.error.message); return; }
    }
    delete files[name];
    if (!Object.keys(files).length) files = {...DEFAULTS};
    if (!Object.prototype.hasOwnProperty.call(files,active)) active = Object.keys(files)[0];
    dirty = true; persistLocal(); renderFileList(); updatePreview();
  }
  function downloadActiveFile() {
    const content = files[active] || "";
    const url = URL.createObjectURL(new Blob([content],{type:mime(active)}));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = active;
    document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),1500);
  }
  async function downloadProjectZip() {
    if (!window.JSZip) { toast("No se cargó JSZip. Descarga los archivos individualmente."); return; }
    const zip = new window.JSZip();
    Object.entries(files).forEach(([name,content]) => zip.file(name,content));
    try {
      const blob = await zip.generateAsync({type:"blob"});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a"); anchor.href = url; anchor.download = "mindcore-project.zip";
      document.body.append(anchor); anchor.click(); anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url),1500);
    } catch (error) { toast("No se pudo preparar el ZIP: " + (error.message || "error desconocido")); }
  }
  function sendProjectToChat() {
    const instruction = $("#studio-agent-input")?.value.trim() ||
      "Revisa este proyecto de Code Studio. Identifica errores, seguridad, accesibilidad y mejoras concretas. No afirmes ejecutar el proyecto ni modificar mis archivos automáticamente.";
    const prompt = instruction + "\n\n" +
      Object.entries(files).map(([name,content]) => "ARCHIVO: " + name + "\n" + content.slice(0,10000)).join("\n\n");
    const input = $("#prompt-input"), form = $("#composer-form");
    if (!input || !form) { toast("No se encontró el chat principal."); return; }
    document.querySelector('[data-view="chat"]')?.click();
    input.value = prompt; input.focus();
    form.requestSubmit();
  }

  document.querySelectorAll("[data-studio-prompt]").forEach(button => {
    button.addEventListener("click", () => {
      const field = $("#studio-agent-input");
      if (!field) return;
      field.value = button.dataset.studioPrompt || "";
      field.focus();
    });
  });
  function addNewFile() {
    const raw = window.prompt("Nombre del archivo nuevo (ej. helpers.js):","helpers.js");
    if (!raw) return;
    const name = safeName(raw);
    if (!name) { toast("Extensión no admitida. Usa HTML, CSS, JS, TS, JSON, MD, TXT o PY."); return; }
    if (Object.prototype.hasOwnProperty.call(files,name)) { toast("Ese archivo ya existe."); return; }
    files[name] = ""; active = name; dirty = true; persistLocal(); renderFileList();
    $("#studio-code-input")?.focus();
  }
  async function importFiles(list) {
    let imported = 0;
    for (const file of Array.from(list || [])) {
      const name = safeName(file.name);
      if (!name) { toast("No se importó " + file.name + ": extensión no admitida."); continue; }
      if (file.size > STUDIO_MAX_FILE_BYTES) { toast("No se importó " + file.name + ": supera 512 KB."); continue; }
      try { files[name] = await file.text(); active = name; dirty = true; imported++; }
      catch { toast("No se pudo leer " + file.name + "."); }
    }
    if (totalBytes() > STUDIO_MAX_PROJECT_BYTES) { toast("El proyecto superó 2 MB; reduce su tamaño antes de guardar."); }
    persistLocal(); renderFileList(); toast(imported + " archivo(s) importado(s). Guarda para sincronizar.");
  }
  function intercept(selector, handler, eventName) {
    document.addEventListener(eventName || "click", event => {
      const target = event.target.closest(selector);
      if (!target) return;
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      handler(event,target);
    },true);
  }

  $("#studio-code-input")?.addEventListener("input",() => {
    const textarea = $("#studio-code-input"); if (!textarea) return;
    files[active] = textarea.value; dirty = true; persistLocal(); status("Cambios sin guardar","dirty");
    const count = $("#studio-char-count"); if (count) count.textContent = textarea.value.length.toLocaleString("es-GT") + " caracteres";
    renderActiveTabs();
  });
  $("#studio-code-input")?.addEventListener("keydown",event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); saveProject(); }
    if (event.key === "Tab") {
      event.preventDefault(); const field = event.currentTarget;
      field.setRangeText("  ",field.selectionStart,field.selectionEnd,"end");
      field.dispatchEvent(new Event("input",{bubbles:true}));
    }
  });
  intercept("#studio-preview-button",updatePreview);
  intercept("#studio-allow-scripts",() => { previewScripts = Boolean($("#studio-allow-scripts")?.checked); updatePreview(); },"change");
  intercept("#studio-download-button",downloadActiveFile);
  intercept("#studio-save-button",saveProject);
  intercept("#studio-send-chat",sendProjectToChat);
  intercept("#studio-new-file-button",addNewFile);
  intercept("#studio-import-button",() => $("#studio-import-picker")?.click());
  $("#studio-import-picker")?.addEventListener("change",event => { importFiles(event.target.files); event.target.value = ""; });
  intercept("#studio-download-project-button",downloadProjectZip);

  const editor = $("#studio-code-input");
  if (editor) {
    files = {...DEFAULTS}; active = "index.html"; renderFileList(); updatePreview();
  }

  async function init() {
    client = window.MINDCORE_SUPABASE || null;
    if (!client && window.supabase?.createClient && window.MINDCORE_CONFIG?.supabaseUrl && window.MINDCORE_CONFIG?.supabasePublishableKey) {
      client = window.supabase.createClient(window.MINDCORE_CONFIG.supabaseUrl,window.MINDCORE_CONFIG.supabasePublishableKey);
      window.MINDCORE_SUPABASE = client;
    }
    if (client) {
      const {data} = await client.auth.getUser();
      user = data?.user || null;
      ownerKey = user?.id || "guest";
      await loadProject();
      const subscription = client.auth.onAuthStateChange((event,session) => {
        const next = session?.user || null;
        if ((user?.id || null) !== (next?.id || null)) {
          user = next; ownerKey = user?.id || "guest"; files = readLocal(ownerKey);
          active = "index.html"; dirty = false;
          setTimeout(() => loadProject().catch(error => toast(error.message || "No se pudo cambiar el proyecto.")),0);
        }
      });
      authSubscription = subscription.data?.subscription || null;
    } else {
      user = null; ownerKey = "guest"; await loadProject();
    }
  }
  window.MINDCORE_CODE_STUDIO = {
    reload:loadProject,
    save:saveProject,
    getFiles:() => ({...files}),
    destroy:() => authSubscription?.unsubscribe?.()
  };
  init().catch(error => { status("No se pudo iniciar Code Studio","error"); toast(error.message || "Error al inicializar Code Studio."); });
})();