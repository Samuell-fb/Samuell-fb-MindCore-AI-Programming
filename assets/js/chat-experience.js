(() => {
  "use strict";
  const config = window.MINDCORE_CONFIG || {};
  const models = Array.isArray(window.MINDCORE_MODELS) ? window.MINDCORE_MODELS : [];
  const logos = window.MINDCORE_BRAND_LOGOS || {};
  const $ = (selector, root = document) => root.querySelector(selector);
  const state = { supabase:null, user:null, ready:Promise.resolve(), files:[], sentAttachments:[], contextAttachments:[], messages:[], conversationId:"", conversationTitle:"", conversationSaved:false, expanded:false, titleTimer:null, selectedModel:"auto", lastModel:null, reasoningLevel:"medium" };
  let conversationListRequestId=0;
  let openConversationRequestId=0;
  const MAX_FILE = 20 * 1024 * 1024;
  const MAX_TOTAL = 24 * 1024 * 1024;
  const MAX_ATTACHMENTS = 8;
  const TEXT_LIMIT = 28000;
  const textExt = new Set(["txt","md","markdown","csv","tsv","json","jsonc","yaml","yml","toml","ini","cfg","log","html","htm","css","scss","js","mjs","cjs","jsx","ts","tsx","vue","svelte","py","java","kt","c","h","cpp","hpp","cs","go","rs","rb","php","swift","dart","sql","xml","sh","bash","ps1","bat","r","ipynb","gradle","properties","rtf"]);
  const mimeExt = {pdf:"application/pdf",zip:"application/zip",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",odt:"application/vnd.oasis.opendocument.text",ods:"application/vnd.oasis.opendocument.spreadsheet",odp:"application/vnd.oasis.opendocument.presentation",aac:"audio/aac",flac:"audio/flac",aiff:"audio/aiff",mpeg:"video/mpeg",mpg:"video/mpeg",m4v:"video/mp4",avi:"video/x-msvideo",wmv:"video/x-ms-wmv",flv:"video/x-flv",html:"text/html",htm:"text/html",css:"text/css",js:"text/javascript",ts:"text/typescript",py:"text/x-python",md:"text/markdown",txt:"text/plain",json:"application/json",csv:"text/csv",mp3:"audio/mpeg",wav:"audio/wav",m4a:"audio/mp4",ogg:"audio/ogg",mp4:"video/mp4",webm:"video/webm",mov:"video/quicktime",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",svg:"image/svg+xml"};
  const sensitive = /(^|\/)(\.env(?:\..*)?|id_rsa|id_ed25519|[^/]*\.(?:pem|key|p12|pfx|keystore))$/i;

  function toast(message) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("visible");
    clearTimeout(el._mindcoreTimer);
    el._mindcoreTimer = setTimeout(() => el.classList.remove("visible"), 3600);
  }
  function id() {
    if(crypto.randomUUID)return crypto.randomUUID();
    const bytes=new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6]=(bytes[6]&0x0f)|0x40;
    bytes[8]=(bytes[8]&0x3f)|0x80;
    const hex=Array.from(bytes,value=>value.toString(16).padStart(2,"0")).join("");
    return hex.slice(0,8)+"-"+hex.slice(8,12)+"-"+hex.slice(12,16)+"-"+hex.slice(16,20)+"-"+hex.slice(20);
  }
  function formatSize(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n/1024).toFixed(1) + " KB";
    return (n/1048576).toFixed(2) + " MB";
  }
  function extOf(name) {
    const m = String(name || "").toLowerCase().match(/\.([a-z0-9]{1,12})$/);
    return m ? m[1] : "";
  }
  function mimeOf(file) {
    return file.type || mimeExt[extOf(file.name)] || "application/octet-stream";
  }
  function kindOf(file) {
    const mime = mimeOf(file).toLowerCase(), ext = extOf(file.name);
    if (ext === "svg") return "code";
    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("audio/")) return "audio";
    if (mime.startsWith("video/")) return "video";
    if (mime === "application/pdf" || ext === "pdf") return "pdf";
    if (["docx","pptx","xlsx","odt","ods","odp"].includes(ext)) return "document";
    if (ext === "zip" || mime.includes("zip") || mime.includes("compressed")) return "archive";
    if (ext === "html" || ext === "htm") return "html";
    if (textExt.has(ext) || mime.startsWith("text/") || mime.includes("json") || mime.includes("xml")) return "code";
    return "file";
  }
  function loadBrowserLibrary(globalName, sourceUrl) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (libraryPromises[globalName]) return libraryPromises[globalName];
    libraryPromises[globalName] = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = sourceUrl;
      script.async = true;
      script.onload = () => window[globalName] ? resolve(window[globalName]) : reject(new Error("No se pudo iniciar " + globalName));
      script.onerror = () => reject(new Error("No se pudo cargar el lector " + globalName));
      document.head.append(script);
    });
    return libraryPromises[globalName];
  }
  async function readZip(file) {
    try { await loadBrowserLibrary("JSZip", "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"); }
    catch { return "[ZIP] No se pudo cargar el lector ZIP. El archivo original está adjunto y descargable, pero no se extrajo el contenido."; }
    const zip = await window.JSZip.loadAsync(await file.arrayBuffer(), {checkCRC32:false});
    const entries = Object.values(zip.files).filter(x => !x.dir);
    const names = entries.slice(0,70).map(x => x.name).join("\n");
    const snippets = [];
    let size = 0;
    let unpacked=0;
    for (const entry of entries) {
      if (snippets.length >= 25 || size >= TEXT_LIMIT || unpacked >= 16 * 1024 * 1024) break;
      if (!textExt.has(extOf(entry.name))) continue;
      const declared=Number(entry._data?.uncompressedSize || 0);
      if (declared > 4 * 1024 * 1024 || (declared && unpacked + declared > 16 * 1024 * 1024)) continue;
      const text = await entry.async("string");
      unpacked += declared || text.length;
      const part = text.slice(0, Math.min(6500, TEXT_LIMIT-size));
      snippets.push("FILE: " + entry.name + "\n" + part);
      size += part.length;
    }
    return "[ZIP CONTENTS]\n" + names + "\n\n" + (snippets.length ? snippets.join("\n\n---\n\n") : "No text files found inside this archive.");
  }
  async function readOffice(file) {
    if (!window.JSZip) return "[DOCUMENTO] Archivo de Office adjunto. No se pudo cargar el extractor de documentos.";
    try {
      const zip=await window.JSZip.loadAsync(await file.arrayBuffer(),{checkCRC32:false});
      const names=Object.keys(zip.files);
      const candidates=names.filter(name=>name==="word/document.xml"||name==="content.xml"||/^ppt\/slides\/slide\d+\.xml$/.test(name)||/^xl\/(sharedStrings|worksheets\/sheet\d+)\.xml$/.test(name)).sort();
      const output=[];
      let total=0;
      let unpacked=0;
      for(const name of candidates){
        if(total>=TEXT_LIMIT || unpacked>=16*1024*1024)break;
        const fileEntry=zip.file(name);if(!fileEntry)continue;
        const declared=Number(fileEntry._data?.uncompressedSize || 0);
        if(declared>6*1024*1024 || (declared && unpacked+declared>16*1024*1024))continue;
        const xml=await fileEntry.async("string");
        unpacked+=declared || xml.length;
        const doc=new DOMParser().parseFromString(xml,"text/xml");
        const text=(doc.documentElement?.textContent||"").replace(/\s+/g," ").trim();
        const excerpt=text.slice(0,TEXT_LIMIT-total);
        if(excerpt){output.push(name+"\n"+excerpt);total+=excerpt.length;}
      }
      return "[TEXTO EXTRAÍDO DE OFFICE: "+file.name+"]\n"+(output.join("\n\n")||"No se encontró texto extraíble.");
    } catch {
      return "[DOCUMENTO] No se pudo extraer el texto de este documento. El archivo original permanece disponible para descargar.";
    }
  }
  async function readPdf(file) {
    try {
      await loadBrowserLibrary("pdfjsLib", "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      const pdf = await window.pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
      const pages = [];
      let count = 0;
      for (let n=1; n<=Math.min(8,pdf.numPages) && count<TEXT_LIMIT; n++) {
        const page = await pdf.getPage(n);
        const content = await page.getTextContent();
        const text = content.items.map(x => typeof x.str === "string" ? x.str : "").join(" ").slice(0,TEXT_LIMIT-count);
        pages.push("PAGE " + n + "\n" + text);
        count += text.length;
      }
      return "[PDF TEXT · " + pdf.numPages + " pages · read up to 8]\n" + pages.join("\n\n");
    } catch (error) {
      return "[PDF] No se pudo extraer texto de este PDF desde el navegador. El archivo original se enviará a un modelo compatible.";
    }
  }
  async function prepare(file) {
    if (file.size > MAX_FILE) throw new Error(file.name + " supera el máximo de 20 MB por archivo.");
    if (sensitive.test(file.name)) throw new Error("No se enviarán archivos de claves o secretos: " + file.name);
    const kind = kindOf(file);
    const item = {id:id(),file,name:file.name,size:file.size,mimeType:mimeOf(file),kind,url:URL.createObjectURL(file),text:"",path:"",uploaded:false};
    if (kind === "archive") item.text = await readZip(file);
    if (kind === "pdf") item.text = await readPdf(file);
    if (kind === "document") item.text = await readOffice(file);
    if ((kind === "code" || kind === "html") && file.size <= 400000) item.text = (await file.text()).slice(0,TEXT_LIMIT);
    return item;
  }
  function logo(key, fallback, className) {
    const wrap = document.createElement("span");
    wrap.className = className || "provider-logo";
    if (logos[key]) {
      const img = document.createElement("img");
      img.src = logos[key]; img.alt = ""; img.loading = "lazy"; img.className = "brand-logo-image";
      wrap.append(img);
    } else {
      wrap.textContent = fallback || (key === "groq" ? "ϟ" : "✦");
    }
    return wrap;
  }
  function cardFor(item, compact) {
    const card = document.createElement("article");
    card.className = "attachment-card attachment-" + item.kind + (compact ? " attachment-compact" : "");
    const preview = document.createElement("div"); preview.className = "attachment-preview";
    if (item.kind === "image") {
      const img = document.createElement("img"); img.src=item.previewUrl||item.url; img.alt="Vista previa de "+item.name; img.loading="lazy"; preview.append(img);
    } else if (item.kind === "audio") {
      const audio=document.createElement("audio");audio.src=item.previewUrl||item.url;audio.controls=true;audio.preload="metadata";preview.append(audio);
    } else if (item.kind === "video") {
      const video=document.createElement("video");video.src=item.previewUrl||item.url;video.controls=true;video.preload="metadata";video.playsInline=true;preview.append(video);
    } else {
      const symbol=document.createElement("span");symbol.className="attachment-file-symbol";
      symbol.textContent=item.kind==="pdf"?"PDF":item.kind==="archive"?"ZIP":item.kind==="html"?"</>":item.kind==="code"?"{ }":item.kind==="document"?extOf(item.name).toUpperCase().slice(0,4):(extOf(item.name).toUpperCase().slice(0,5)||"FILE");
      preview.append(symbol);
    }
    const copy=document.createElement("div");copy.className="attachment-copy";
    const name=document.createElement("strong");name.textContent=item.name;
    const meta=document.createElement("small");
    const readReady=["image","audio","video","pdf","document","archive","html","code"].includes(item.kind);
    meta.textContent=item.mimeType+" · "+formatSize(item.size)+(item.uploaded?" · Guardado privado":" · Pendiente de envío")+(readReady?" · Lectura preparada":" · Solo almacenamiento/descarga");
    copy.append(name,meta);
    const actions=document.createElement("div");actions.className="attachment-actions";
    const download=document.createElement("a");download.href=item.downloadUrl||item.url;download.download=item.name;download.className="attachment-download";download.textContent="Descargar";
    actions.append(download);card.append(preview,copy,actions);
    if (item.text && ["code","html","archive","pdf","document"].includes(item.kind)) {
      const details=document.createElement("details");details.className="attachment-details";
      const summary=document.createElement("summary");summary.textContent=item.kind==="archive"?"Ver archivos y texto extraído":item.kind==="pdf"?"Ver texto extraído":item.kind==="document"?"Ver texto del documento":"Ver contenido del archivo";
      const pre=document.createElement("pre");const code=document.createElement("code");code.textContent=item.text;pre.append(code);details.append(summary,pre);card.append(details);
    }
    if (item.kind==="html") {
      const details=document.createElement("details");details.className="attachment-html-preview";
      const summary=document.createElement("summary");summary.textContent="Vista previa aislada (scripts desactivados)";
      const frame=document.createElement("iframe");frame.src=item.previewUrl||item.url;frame.title="Vista previa de "+item.name;frame.setAttribute("sandbox","");frame.loading="lazy";
      details.append(summary,frame);card.append(details);
    }
    return card;
  }
  function renderTray() {
    const tray=$("#file-tray");if(!tray)return;
    tray.replaceChildren();tray.hidden=!state.files.length;
    state.files.forEach(item=>{
      const card=cardFor(item,true);
      const remove=document.createElement("button");remove.type="button";remove.className="attachment-remove";remove.textContent="×";remove.setAttribute("aria-label","Quitar "+item.name);
      remove.addEventListener("click",()=>{URL.revokeObjectURL(item.url);state.files=state.files.filter(x=>x.id!==item.id);renderTray();});
      card.append(remove);tray.append(card);
    });
  }
  async function addFiles(fileList) {
    let total=state.files.reduce((n,x)=>n+x.size,0);
    for(const file of Array.from(fileList||[])){
      if(state.files.length>=MAX_ATTACHMENTS){toast("Puedes adjuntar hasta 8 archivos por mensaje.");break;}
      if(total+file.size>MAX_TOTAL){toast("Los adjuntos de un mensaje no pueden superar 24 MB en conjunto.");break;}
      try{const item=await prepare(file);state.files.push(item);total+=item.size;}
      catch(error){toast(error.message||"No se pudo preparar "+file.name);}
    }
    renderTray();
    if(state.files.length)toast("Vista previa de adjuntos lista.");
  }
  function renderText(container, text) {
    const fence=String.fromCharCode(96).repeat(3);
    const chunks=String(text||"").split(new RegExp(fence+"([a-zA-Z0-9_+#.-]*)\\s*\\n([\\s\\S]*?)"+fence,"g"));
    for(let i=0;i<chunks.length;i++){
      if(i%3===1){
        const pre=document.createElement("pre");pre.className="message-code-block";
        const label=document.createElement("span");label.className="code-language";label.textContent=chunks[i]||"code";
        const code=document.createElement("code");code.textContent=chunks[i+1]||"";pre.append(label,code);container.append(pre);i++;
      } else if(chunks[i]) {
        const p=document.createElement("p");p.textContent=chunks[i];container.append(p);
      }
    }
  }
  function appendMessage(role,text,attachments,meta) {
    const wrap=document.createElement("article");
    wrap.className="chat-message "+role;
    if(role==="assistant"&&/preparando|analizando|seleccionando modelo/i.test(String(text||"")))wrap.classList.add("message-pending");
    const avatar=document.createElement("div");
    avatar.className="message-avatar "+(role==="assistant"?"message-avatar-ai":"message-avatar-user");
    avatar.setAttribute("aria-hidden","true");
    const profileName=state.user?.user_metadata?.display_name||state.user?.email||"Usuario";
    avatar.textContent=role==="assistant"?"✦":String(profileName).trim().charAt(0).toUpperCase()||"U";
    const column=document.createElement("div");
    column.className="message-column";
    const bubble=document.createElement("div");
    bubble.className="message-bubble";
    const rich=document.createElement("div");
    rich.className="message-rich-content";
    renderText(rich,text);
    bubble.append(rich);
    if(wrap.classList.contains("message-pending")){
      const dots=document.createElement("span");dots.className="typing-dots";dots.setAttribute("aria-label","MindCore está trabajando");
      dots.innerHTML="<i></i><i></i><i></i>";bubble.append(dots);
    }
    column.append(bubble);
    if(attachments&&attachments.length){
      const grid=document.createElement("div");
      grid.className="message-attachments";
      attachments.forEach(item=>grid.append(cardFor(item,true)));
      column.append(grid);
    }
    const footer=document.createElement("div");
    footer.className="message-footer";
    const time=document.createElement("time");
    const now=new Date();
    time.dateTime=now.toISOString();
    time.textContent=now.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    footer.append(time);
    if(role==="user"){
      const ticks=document.createElement("span");
      ticks.className="message-ticks";
      ticks.setAttribute("aria-label","Mensaje enviado");
      ticks.textContent="✓✓";
      footer.append(ticks);
    }
    bubble.append(footer);
    if(role==="assistant"&&meta){
      const bar=document.createElement("div");
      bar.className="message-model-meta";
      bar.append(logo(meta.logoKey,"AI","message-model-logo"));
      const label=document.createElement("span");
      label.textContent=(meta.provider||"IA")+" · "+(meta.modelName||"Modelo");
      bar.append(label);
      if(meta.fallback){
        const note=document.createElement("small");
        note.className="fallback-notice";
        note.textContent="Cambio automático por límite · contexto conservado";
        bar.append(note);
      }
      column.append(bar);
    }
    wrap.append(avatar,column);
    $("#chat-log")?.append(wrap);
    wrap.scrollIntoView({behavior:"smooth",block:"nearest"});
    return wrap;
  }

  function makeTitle(prompt) {
    const text=String(prompt||"Analizar archivos adjuntos").replace(/\s+/g," ").trim();
    const first=text.split(/[.!?\n]/)[0]||"Nueva conversación";
    return first.length>52?first.slice(0,49)+"…":first;
  }
  function expandChat(prompt) {
    state.expanded=true;
    $(".app-shell")?.classList.add("chat-mode");
    $("#chat-panel")?.classList.add("chat-expanded");
    const bar=$("#chat-session-bar"),title=$("#chat-session-title-text"),cursor=$("#chat-title-cursor");
    if(bar)bar.hidden=false;
    if(title&&!state.conversationTitle){
      state.conversationTitle=makeTitle(prompt);
      title.textContent="";
      const final=state.conversationTitle;
      let i=0;
      cursor?.classList.add("typing");
      clearTimeout(state.titleTimer);
      const type=()=>{
        title.textContent=final.slice(0,i++);
        if(i<=final.length)state.titleTimer=setTimeout(type,28);
        else cursor?.classList.remove("typing");
      };
      type();
    } else if(title && state.conversationTitle) {
      title.textContent=state.conversationTitle;
    }
    const subtitle=$("#chat-session-subtitle");
    if(subtitle)subtitle.textContent="Asistente multi-IA · archivos privados y contexto activo";
    const badge=$("#chat-state-badge");
    if(badge)badge.textContent="CONVERSACIÓN ACTIVA";
  }
  function collapseChat() {
    state.expanded=false;$(".app-shell")?.classList.remove("chat-mode");$("#chat-panel")?.classList.remove("chat-expanded");
  }
  $("#chat-back-button")?.addEventListener("click",collapseChat);
  $("#chat-new-button")?.addEventListener("click",startNewChat);
  function startNewChat() {
    openConversationRequestId+=1;
    if(state.titleTimer)clearTimeout(state.titleTimer);
    state.titleTimer=null;
    $("#chat-title-cursor")?.classList.remove("typing");
    state.messages=[];state.conversationId=id();state.conversationTitle="";state.conversationSaved=false;state.contextAttachments=[];
    state.files.forEach(item=>URL.revokeObjectURL(item.url));state.files=[];state.sentAttachments.forEach(item=>URL.revokeObjectURL(item.url));state.sentAttachments=[];renderTray();
    const log=$("#chat-log");if(log)log.replaceChildren();
    const welcome=document.createElement("div");welcome.className="assistant-welcome";
    const avatar=document.createElement("div");avatar.className="assistant-avatar";avatar.textContent="✦";
    const copy=document.createElement("div");const title=document.createElement("strong");title.textContent="Hola, creador.";
    const p=document.createElement("p");p.textContent="Adjunta imágenes, documentos, audios, vídeos, código o ZIP. MindCore mostrará los archivos y conservará el contexto durante la conversación.";
    copy.append(title,p);welcome.append(avatar,copy);log?.append(welcome);
    const prompts=document.createElement("div");prompts.className="prompt-grid";
    [["Crear una web","Crea una web moderna y responsive con HTML, CSS y JavaScript."],["Depurar código","Ayúdame a analizar los archivos y corregir errores."],["Revisar proyecto","Revisa los adjuntos y propón mejoras."],["Diseñar arquitectura","Ayúdame a planificar la arquitectura de una aplicación."]].forEach(entry=>{
      const button=document.createElement("button");button.type="button";button.className="prompt-card";
      const strong=document.createElement("strong");strong.textContent=entry[0];const small=document.createElement("small");small.textContent="Preparar solicitud";
      button.append(strong,small);button.addEventListener("click",()=>{$("#prompt-input").value=entry[1];$("#prompt-input").focus();});prompts.append(button);
    });
    log?.append(prompts);$("#chat-session-bar").hidden=true;$("#chat-panel-title").textContent="Nuevo chat";$("#chat-state-badge").textContent="LISTO";const titleText=$("#chat-session-title-text");if(titleText)titleText.textContent="Nueva conversación";collapseChat();toast("Conversación nueva.");
  }
  $("#clear-chat")?.addEventListener("click",event=>{event.preventDefault();event.stopImmediatePropagation();startNewChat();},true);

  function modelForId(id) {
    return models.find(model=>model.apiModelId===id||model.key===id)||null;
  }
  function currentModel() {
    return state.selectedModel==="auto"?null:models.find(model=>model.key===state.selectedModel)||null;
  }
  function updateModelBadge(model,automatic) {
    const logoHost=$("#active-model-logo"),provider=$("#active-model-provider"),name=$("#active-model-name");
    if(logoHost){logoHost.replaceChildren();if(automatic&&!model)logoHost.textContent="✦";else logoHost.append(logo(model?.logoKey,"AI","model-chip-logo-image"));}
    if(provider)provider.textContent=automatic?"AUTO · ROUTING":String(model?.provider||"IA").toUpperCase();
    if(name)name.textContent=automatic?(model?"Auto · "+model.name:"Selección inteligente"):(model?.name||"Modelo");
    const summary=$("#active-model-summary");
    if(summary){
      const mark=summary.querySelector(".model-chip-logo");if(mark){mark.replaceChildren();mark.append(automatic&&!model?document.createTextNode("✦"):logo(model?.logoKey,"AI","model-chip-logo-image"));}
      const small=summary.querySelector("small"),strong=summary.querySelector("strong"),note=summary.querySelector("span:last-child");
      if(small)small.textContent=automatic?"AUTO · ROUTING":String(model?.provider||"IA").toUpperCase();
      if(strong)strong.textContent=automatic?(model?"Auto · "+model.name:"Auto · selección inteligente"):(model?.name||"Modelo");
      if(note)note.textContent=automatic?"Prueba proveedores alternativos y continúa si uno falla.":"Modelo fijado; no cambiará de proveedor automáticamente.";
    }
  }
  function setModel(key) {
    state.selectedModel=key;const select=$("#model-select");if(select)select.value=key;
    const model=currentModel();updateModelBadge(model,key==="auto");
    const menu=$("#model-picker-menu");if(menu)menu.hidden=true;
    $("#model-picker-trigger")?.setAttribute("aria-expanded","false");
    updateReasoningHint();
    toast(key==="auto"?"MindCore probará proveedores disponibles según tu tarea.":(model?.name||"Modelo")+" seleccionado en modo manual.");
  }
  function renderPicker() {
    const menu=$("#model-picker-menu"),select=$("#model-select");if(!menu||!select)return;
    menu.replaceChildren();
    const addOption=(key,title,description,logoKey,disabled=false)=>{
      const button=document.createElement("button");button.type="button";button.className="model-option";button.setAttribute("role","option");
      button.disabled=Boolean(disabled);
      if(disabled)button.setAttribute("aria-disabled","true");
      const mark=document.createElement("span");mark.className="model-option-icon";if(logoKey)mark.append(logo(logoKey,"AI","model-option-logo"));else mark.textContent="✦";
      const copy=document.createElement("span");copy.className="model-option-copy";const strong=document.createElement("strong");strong.textContent=title;
      const small=document.createElement("small");small.textContent=description;copy.append(strong,small);button.append(mark,copy);
      if(!disabled)button.addEventListener("click",()=>setModel(key));
      menu.append(button);
    };
    addOption("auto","Auto · selección inteligente","Elige modelo, compatibilidad y límites","");
    models.filter(model=>model.apiModelId).forEach(model=>{
      const available=model.status==="verified";
      const detail=available
        ?model.provider+(model.providerKey==="huggingface"
          ?" · ruta publicada; requiere saldo y permiso de inferencia del servidor"
          :" · "+(model.modalities||["text"]).join(", "))
        :model.provider+" · "+(model.providerKey==="huggingface"?"pendiente de verificar proveedor":"no habilitado");
      addOption(model.key,model.name,detail,model.logoKey,!available);
    });
    select.value=state.selectedModel;updateModelBadge(currentModel(),state.selectedModel==="auto");
  }
  $("#reasoning-level")?.addEventListener("change",event=>{
    state.reasoningLevel=event.target.value||"medium";
    const labels={low:"Rápido",medium:"Equilibrado",high:"Profundo",max:"Máximo"};
    updateReasoningHint();
    toast("Nivel de razonamiento: "+(labels[state.reasoningLevel]||"Equilibrado")+". Se aplicará el nivel compatible con el proveedor.");
  });
  $("#model-picker-trigger")?.addEventListener("click",()=>{
    const menu=$("#model-picker-menu");if(!menu)return;menu.hidden=!menu.hidden;
    $("#model-picker-trigger").setAttribute("aria-expanded",String(!menu.hidden));
  });
  document.addEventListener("click",event=>{
    const wrap=$(".model-picker-wrap");if(wrap&&!wrap.contains(event.target)){const menu=$("#model-picker-menu");if(menu)menu.hidden=true;$("#model-picker-trigger")?.setAttribute("aria-expanded","false");}
  });

  async function uploadAttachments(items,ownerId,conversationId) {
    if(!items.length)return [];
    const owner=ownerId||state.user?.id;
    const activeConversation=conversationId||state.conversationId;
    const client=state.supabase;
    const isCurrent=()=>state.user?.id===owner&&state.conversationId===activeConversation;
    if(!client||!owner||!isCurrent())throw new Error("La sesión cambió. Inicia sesión de nuevo.");
    if(!activeConversation)throw new Error("No se pudo identificar la conversación.");
    const result=[];
    for(const item of items){
      if(!isCurrent())throw new Error("La cuenta o conversación cambió durante la carga.");
      if(item.uploaded&&item.path){
        if(!String(item.path).startsWith(owner+"/"))throw new Error("El adjunto no pertenece a la cuenta activa.");
        result.push({path:item.path,name:item.name,mimeType:item.mimeType,size:item.size,kind:item.kind,extractedText:item.text||""});
        continue;
      }
      const safeName=item.name.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g,"_").slice(0,100)||"adjunto";
      const path=owner+"/chats/"+activeConversation+"/"+item.id+"-"+safeName;
      const upload=await client.storage.from("user-files").upload(path,item.file,{upsert:false,contentType:item.mimeType,cacheControl:"3600"});
      if(upload.error)throw new Error("Error subiendo "+item.name+": "+upload.error.message);
      if(!isCurrent()){
        await client.storage.from("user-files").remove([path]).catch(()=>{});
        throw new Error("La cuenta cambió durante la carga del adjunto.");
      }
      const row=await client.from("user_files").insert({
        user_id:owner,bucket_id:"user-files",storage_path:path,
        original_name:item.name.slice(0,255),mime_type:item.mimeType,size_bytes:item.size,
        conversation_id:activeConversation,extracted_text:String(item.text||"").slice(0,TEXT_LIMIT)
      }).select("id").single();
      if(row.error||!row.data?.id){
        await client.storage.from("user-files").remove([path]).catch(()=>{});
        throw new Error("No se pudo registrar "+item.name+": "+(row.error?.message||"metadata no creada"));
      }
      if(!isCurrent())throw new Error("La cuenta cambió después de guardar el adjunto. El archivo permanece privado en la cuenta original.");
      item.path=path;item.uploaded=true;item.recordId=row.data.id;
      result.push({path,name:item.name,mimeType:item.mimeType,size:item.size,kind:item.kind,extractedText:item.text||""});
    }
    return result;
  }

  async function ensureConversation(prompt,owner,conversationId,projectId) {
    const client=state.supabase;
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió antes de guardar la conversación.");
    if(state.conversationSaved)return;
    const title=state.conversationTitle||makeTitle(prompt);
    const row={id:conversationId,user_id:owner,title,project_id:projectId||null};
    const {error}=await client.from("conversations").insert(row);
    if(error)throw new Error("No se pudo guardar la conversación: "+error.message);
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió durante el guardado de la conversación.");
    state.conversationSaved=true;
  }

  async function persistUserMessage(content,owner,conversationId) {
    const client=state.supabase;
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió antes de guardar el mensaje.");
    const title=state.conversationTitle||makeTitle(content);
    const {data,error}=await client.from("messages").insert({
      conversation_id:conversationId,user_id:owner,role:"user",content
    }).select("id").single();
    if(error)throw new Error("No se pudo guardar el mensaje: "+error.message);
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió después de guardar el mensaje.");
    const update=await client.from("conversations").update({
      title,updated_at:new Date().toISOString()
    }).eq("id",conversationId).eq("user_id",owner);
    if(update.error)throw new Error("El mensaje se guardó, pero no se pudo actualizar el chat: "+update.error.message);
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió después de guardar el historial.");
    return data.id;
  }

  async function linkMessageAttachments(items,messageId,owner,conversationId) {
    const ids=items.map(item=>item.recordId).filter(Boolean);
    if(!ids.length)return;
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió antes de vincular los adjuntos.");
    const {error}=await state.supabase.from("user_files").update({message_id:messageId})
      .in("id",ids).eq("user_id",owner);
    if(error)throw new Error("Los archivos se guardaron, pero no se pudieron vincular al mensaje: "+error.message);
    if(state.user?.id!==owner||state.conversationId!==conversationId)throw new Error("La sesión cambió al vincular los adjuntos.");
  }

  function renderConversationList(rows,activeId) {
    const host=$("#conversation-list");if(!host)return;
    host.replaceChildren();
    if(!rows.length){
      const empty=document.createElement("p");empty.className="conversation-list-empty";
      empty.textContent=state.user?"Todavía no tienes conversaciones guardadas.":"Inicia sesión para ver tus chats guardados.";
      host.append(empty);return;
    }
    rows.forEach(row=>{
      const button=document.createElement("button");button.type="button";
      button.className="conversation-item"+(row.id===activeId?" active":"");
      button.setAttribute("aria-label","Abrir conversación "+(row.title||"sin título"));
      const icon=document.createElement("span");icon.className="conversation-item-icon";icon.textContent="▤";
      const copy=document.createElement("span");copy.className="conversation-item-copy";
      const title=document.createElement("strong");title.textContent=row.title||"Nueva conversación";
      const date=document.createElement("small");
      const dateLabel=new Date(row.updated_at||row.created_at).toLocaleDateString([], {day:"2-digit",month:"short"});
      const projectName=window.MINDCORE_PROJECTS?.getNameForId?.(row.project_id)||"";
      date.textContent=projectName?projectName+" · "+dateLabel:dateLabel;
      copy.append(title,date);button.append(icon,copy);
      button.addEventListener("click",()=>openConversation(row.id));
      host.append(button);
    });
  }

  async function refreshConversationList(activeId) {
    const requestId=++conversationListRequestId;
    const host=$("#conversation-list");if(!host)return;
    if(!state.supabase||!state.user){renderConversationList([],"");return;}
    const owner=state.user.id,client=state.supabase;
    const {data,error}=await client.from("conversations")
      .select("id,title,project_id,created_at,updated_at").eq("user_id",owner)
      .order("updated_at",{ascending:false}).limit(40);
    if(requestId!==conversationListRequestId||state.user?.id!==owner)return;
    if(error){renderConversationList([],"");toast("No se pudo cargar el historial: "+error.message);return;}
    renderConversationList(data||[],activeId||state.conversationId);
  }

  async function openConversation(conversationId) {
    if(!state.supabase||!state.user)return;
    const requestId=++openConversationRequestId;
    const owner=state.user.id,client=state.supabase;
    const isCurrent=()=>requestId===openConversationRequestId&&state.user?.id===owner;
    const {data:conversation,error:conversationError}=await client.from("conversations")
      .select("id,title,project_id,created_at,updated_at").eq("id",conversationId).eq("user_id",owner).maybeSingle();
    if(!isCurrent())return;
    if(conversationError||!conversation){toast("No se pudo abrir esa conversación.");return;}
    await window.MINDCORE_PROJECTS?.load?.().catch(()=>{});
    window.MINDCORE_PROJECTS?.setSelectedId?.(conversation.project_id||"",{silent:true,allowArchived:true});
    const [messageResult,fileResult]=await Promise.all([
      client.from("messages").select("id,role,content,provider,model,created_at")
        .eq("conversation_id",conversationId).eq("user_id",owner).order("created_at",{ascending:true}),
      client.from("user_files").select("id,message_id,storage_path,original_name,mime_type,size_bytes,extracted_text,created_at")
        .eq("conversation_id",conversationId).eq("user_id",owner).order("created_at",{ascending:true})
    ]);
    if(!isCurrent())return;
    if(messageResult.error){toast("No se pudo restaurar el chat: "+messageResult.error.message);return;}
    if(fileResult.error){toast("No se pudieron restaurar los adjuntos: "+fileResult.error.message);return;}
    const attachmentsByMessage=new Map(),allAttachments=[];
    for(const row of fileResult.data||[]){
      const [preview,download]=await Promise.all([
        client.storage.from("user-files").createSignedUrl(row.storage_path,3600),
        client.storage.from("user-files").createSignedUrl(row.storage_path,3600,{download:row.original_name})
      ]);
      if(!isCurrent())return;
      if(preview.error||!preview.data?.signedUrl||download.error||!download.data?.signedUrl)continue;
      const item={
        id:row.id,recordId:row.id,name:row.original_name,size:Number(row.size_bytes||0),
        mimeType:row.mime_type||"application/octet-stream",kind:kindOf({name:row.original_name,type:row.mime_type||""}),
        url:preview.data.signedUrl,previewUrl:preview.data.signedUrl,downloadUrl:download.data.signedUrl,
        path:row.storage_path,uploaded:true,text:row.extracted_text||""
      };
      allAttachments.push(item);
      const key=row.message_id||"";
      if(key){if(!attachmentsByMessage.has(key))attachmentsByMessage.set(key,[]);attachmentsByMessage.get(key).push(item);}
    }
    if(state.titleTimer)clearTimeout(state.titleTimer);
    state.titleTimer=null;
    state.files.forEach(item=>URL.revokeObjectURL(item.url));
    state.sentAttachments.forEach(item=>{if(String(item.url||"").startsWith("blob:"))URL.revokeObjectURL(item.url);});
    state.files=[];state.sentAttachments=[];state.contextAttachments=[];renderTray();
    state.conversationId=conversation.id;state.conversationSaved=true;
    state.conversationTitle=conversation.title||"Nueva conversación";
    state.messages=(messageResult.data||[]).filter(row=>row.role==="user"||row.role==="assistant")
      .map(row=>({role:row.role,content:row.content}));
    state.sentAttachments=allAttachments;state.contextAttachments=allAttachments;
    const input=$("#prompt-input");if(input)input.value="";
    const log=$("#chat-log");if(log)log.replaceChildren();
    expandChat("");
    for(const row of messageResult.data||[]){
      if(row.role!=="user"&&row.role!=="assistant")continue;
      const model=modelForId(row.model);
      const meta=row.role==="assistant"?{
        provider:row.provider||model?.provider||"IA",modelName:model?.name||row.model||"Modelo",
        logoKey:model?.logoKey||"",fallback:false
      }:null;
      appendMessage(row.role,row.content,attachmentsByMessage.get(row.id)||[],meta);
    }
    const title=$("#chat-session-title-text");if(title)title.textContent=state.conversationTitle;
    $("#chat-panel-title")&&($("#chat-panel-title").textContent=state.conversationTitle);
    $("#chat-state-badge")&&($("#chat-state-badge").textContent="CONVERSACIÓN GUARDADA");
    refreshConversationList(conversationId);
  }

  function selectContextAttachments(currentItems) {
    const selected=currentItems.slice();
    const selectedIds=new Set(selected.map(item=>item.id));
    let total=selected.reduce((sum,item)=>sum+item.size,0);
    const previous=state.contextAttachments.slice().reverse();
    for(const item of previous){
      if(selected.length>=MAX_ATTACHMENTS)break;
      if(selectedIds.has(item.id))continue;
      if(total+item.size>MAX_TOTAL)continue;
      selected.push(item);
      selectedIds.add(item.id);
      total+=item.size;
    }
    return selected.reverse();
  }

  function prepareGatewayMessages(source) {
    const input=Array.isArray(source)?source.slice(-80):[];
    const newest=[...input].reverse().map(row=>{
      if(!row||typeof row!=="object")return null;
      const role=row.role;
      const content=typeof row.content==="string"?row.content.trim():"";
      return (role==="user"||role==="assistant")&&content?{role,content}:null;
    }).find(Boolean);
    if(!newest||newest.role!=="user")throw new Error("No se encontró un mensaje nuevo válido. Escribe tu mensaje e inténtalo otra vez.");
    if(newest.content.length>12000)throw new Error("El mensaje nuevo supera el límite de 12,000 caracteres. Divídelo en mensajes más pequeños.");
    const selected=[];
    let total=0;
    for(let index=input.length-1;index>=0;index-=1){
      const row=input[index];
      if(!row||typeof row!=="object"||(row.role!=="user"&&row.role!=="assistant")||typeof row.content!=="string")continue;
      const content=row.content.trim();
      if(!content||content.length>12000)continue;
      const previous=selected[selected.length-1];
      if(previous&&previous.role===row.role){
        const merged=content+"\n\n"+previous.content;
        if(merged.length<=12000&&total+content.length<=40000){previous.content=merged;total+=content.length;}
        continue;
      }
      if(selected.length>=20)break;
      if(total+content.length>40000)continue;
      selected.push({role:row.role,content});
      total+=content.length;
    }
    const messages=selected.reverse();
    if(!messages.length||messages[messages.length-1].role!=="user")throw new Error("No se pudo preparar el contexto del chat. Vuelve a enviar tu mensaje.");
    return messages;
  }

  function reasoningLevelName(level) {
    return ({low:"Rápido",medium:"Equilibrado",high:"Profundo",max:"Máximo"})[level]||"Equilibrado";
  }

  function updateReasoningHint(applied) {
    const hint=$("#reasoning-hint");
    if(!hint)return;
    const requested=state.reasoningLevel||$("#reasoning-level")?.value||"medium";
    const mode=state.selectedModel==="auto"
      ?"Auto probará proveedores alternativos y usará el nivel compatible."
      :"El modelo seleccionado se mantiene fijo; no se cambiará automáticamente.";
    if(applied){
      const appliedLabel=applied==="default"?"predeterminado (no compatible)":({low:"bajo",medium:"medio",high:"alto",minimal:"mínimo"})[applied]||applied;
      hint.textContent="Solicitado: "+reasoningLevelName(requested)+" · Aplicado: "+appliedLabel+". "+mode;
    }else{
      hint.textContent="Razonamiento solicitado: "+reasoningLevelName(requested)+". "+mode;
    }
  }

  async function callGateway(messages,attachments,conversationId,reasoningLevel,accessToken) {
    const requested=state.selectedModel==="auto"?"auto":(currentModel()?.apiModelId||"");
    if(!requested)throw new Error("No se encontró el identificador API del modelo seleccionado.");
    if(!accessToken)throw new Error("No se pudo fijar la sesión para esta solicitud.");
    const response=await state.supabase.functions.invoke("ai-gateway",{
      headers:{Authorization:"Bearer "+accessToken},
      body:{model:requested,messages:prepareGatewayMessages(messages),attachments:attachments,conversationId:conversationId,reasoningLevel:reasoningLevel||"medium"}
    });
    if(response.error){
      let message="";
      try{if(response.error.context&&typeof response.error.context.json==="function"){const data=await response.error.context.json();message=data.message||data.error||"";}}catch{}
      throw new Error(message||response.error.message||"El gateway no pudo responder.");
    }
    if(!response.data||typeof response.data.text!=="string")throw new Error(response.data?.message||"Respuesta no válida del gateway.");
    return response.data;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const input=$("#prompt-input"),prompt=input.value.trim();
    if(!prompt&&!state.files.length){toast("Escribe un mensaje o adjunta archivos.");input.focus();return;}
    if(!state.supabase){$("#top-auth-button")?.click();toast("No se pudo conectar con Supabase.");return;}
    if(!state.user){const session=await state.supabase.auth.getUser().catch(()=>null);state.user=session?.data?.user||null;}
    if(!state.user){$("#top-auth-button")?.click();toast("Inicia sesión para usar el chat y guardar adjuntos.");return;}
    const owner=state.user.id;
    const {data:sessionData,error:sessionError}=await state.supabase.auth.getSession();
    const accessToken=sessionData?.session?.access_token||"";
    if(sessionError||!accessToken||sessionData?.session?.user?.id!==owner||state.user?.id!==owner){
      toast("La sesión cambió. Vuelve a iniciar sesión para enviar el mensaje.");return;
    }
    if(!state.conversationId)state.conversationId=id();
    const conversationId=state.conversationId;
    const projectId=window.MINDCORE_PROJECTS?.getSelectedId?.()||null;
    const isCurrent=()=>state.user?.id===owner&&state.conversationId===conversationId;
    const send=$("#composer-form button[type='submit']");if(send)send.disabled=true;
    const waiting=appendMessage("assistant","Preparando adjuntos y contexto…");
    try{
      expandChat(prompt||"Analizar archivos adjuntos");
      const userText=prompt||"Analiza los archivos adjuntos. Describe el contenido que puedas leer y cualquier límite de formato.";
      await ensureConversation(userText,owner,conversationId,projectId);
      if(!isCurrent())throw new Error("La sesión cambió al preparar la conversación.");
      const items=state.files.slice();
      const contextItems=selectContextAttachments(items);
      const uploaded=await uploadAttachments(contextItems,owner,conversationId);
      // Keep every attachment as a real private file, even when only a subset fits the model context.
      await uploadAttachments(items,owner,conversationId);
      if(!isCurrent())throw new Error("La sesión cambió antes de guardar el mensaje.");
      const messageId=await persistUserMessage(userText,owner,conversationId);
      await linkMessageAttachments(items,messageId,owner,conversationId);
      if(!isCurrent())throw new Error("La sesión cambió antes de mostrar el mensaje.");
      state.messages.push({role:"user",content:userText});
      appendMessage("user",userText,items);
      state.sentAttachments.push(...items);
      state.contextAttachments=contextItems;
      waiting.remove();input.value="";state.files=[];renderTray();
      const pending=appendMessage("assistant","Analizando archivos y eligiendo modelo compatible…");
      state.reasoningLevel=$("#reasoning-level")?.value||state.reasoningLevel||"medium";
      const result=await callGateway(state.messages,uploaded,conversationId,state.reasoningLevel,accessToken);
      if(!isCurrent())return;
      pending.remove();
      state.messages.push({role:"assistant",content:result.text});
      const used=modelForId(result.model)||currentModel()||{name:result.model||"Modelo",logoKey:result.provider==="Google AI Studio"?"gemini":""};
      const reasoningLabel={low:"Rápido",medium:"Equilibrado",high:"Profundo",max:"Máximo"};
      const appliedLabel={low:"Bajo",medium:"Medio",high:"Alto",minimal:"Mínimo"};
      updateReasoningHint(result.reasoningApplied||"default");
      const reasoningMeta=result.reasoningApplied==="default"
        ?"Razonamiento predeterminado (no compatible)"
        :(reasoningLabel[result.reasoningRequested]||"Razonamiento")+" · aplicado "+(appliedLabel[result.reasoningApplied]||result.reasoningApplied||"según proveedor");
      const generatedFiles=(Array.isArray(result.artifacts)?result.artifacts:[]).map(file=>({
        id:file.id,recordId:file.id,name:file.name,size:Number(file.size||0),
        mimeType:file.mimeType||"application/octet-stream",kind:file.kind||"code",
        url:file.previewUrl||file.downloadUrl,previewUrl:file.previewUrl||file.downloadUrl,
        downloadUrl:file.downloadUrl||file.previewUrl,path:file.path||"",uploaded:true,text:""
      }));
      appendMessage("assistant",result.text,generatedFiles,{provider:result.provider||used.provider||"IA",modelName:used.name+" · "+reasoningMeta,logoKey:used.logoKey,fallback:Boolean(result.fallback)});
      if(generatedFiles.length){
        state.sentAttachments.push(...generatedFiles);
        state.contextAttachments=[...state.contextAttachments,...generatedFiles];
      }
      if(result.artifactError)toast("No todos los archivos pudieron guardarse: "+result.artifactError);
      if(result.fallback && used.key){state.selectedModel=used.key;const select=$("#model-select");if(select)select.value=used.key;}
      updateModelBadge(used,state.selectedModel==="auto");
      if(result.persisted===false)toast("La respuesta llegó, pero no se pudo guardar el mensaje del asistente. "+(result.persistError||"Revisa la configuración de Supabase."));
      await refreshConversationList(state.conversationId);
      if(result.fallback)toast("MindCore cambió a "+used.name+" y continuará desde el contexto actual.");
    }catch(error){
      waiting.remove();
      if(!isCurrent())return;
      if(state.conversationSaved)await refreshConversationList(conversationId).catch(()=>{});
      if(!isCurrent())return;
      appendMessage("assistant","No se pudo completar la solicitud: "+(error.message||"error desconocido")+"\n\nEl mensaje enviado queda guardado en tu historial si alcanzó a registrarse. Los archivos ya subidos permanecen en tu almacenamiento privado.");
      toast(error.message||"No se pudo enviar la solicitud.");
    }finally{
      if(send)send.disabled=false;input.focus();
    }
  }

  const picker=$("#file-picker");
  picker?.addEventListener("change",async event=>{
    event.preventDefault();event.stopImmediatePropagation();await addFiles(event.target.files);event.target.value="";
  },true);
  $("#composer-form")?.addEventListener("submit",handleSubmit,true);
  if(window.supabase&&typeof window.supabase.createClient==="function"&&config.supabaseUrl&&config.supabasePublishableKey){
    state.supabase=window.MINDCORE_SUPABASE||window.supabase.createClient(config.supabaseUrl,config.supabasePublishableKey);
    state.ready=state.supabase.auth.getUser().then(async({data})=>{
      state.user=data?.user||null;
      await refreshConversationList();
    }).catch(()=>{state.user=null;renderConversationList([],"");});
    state.supabase.auth.onAuthStateChange((_event,session)=>{
      conversationListRequestId+=1;
      openConversationRequestId+=1;
      const nextUser=session?.user||null;
      const previousId=state.user?.id||null;
      if(previousId&&previousId!==nextUser?.id)startNewChat();
      state.user=nextUser;
      if(!state.user){state.conversationSaved=false;renderConversationList([],"");}
      else refreshConversationList().catch(()=>{});
    });
  }
  state.conversationId=id();
  renderPicker();
  updateReasoningHint();
  window.MindCoreChat={newConversation:startNewChat,isSaved:()=>state.conversationSaved,getConversationId:()=>state.conversationId};
})();