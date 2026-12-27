import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SPACES = {
  "microsoft/TRELLIS.2": {
    title: "Microsoft TRELLIS.2",
    host: "microsoft-trellis-2.hf.space",
    page: "https://huggingface.co/spaces/microsoft/TRELLIS.2",
    modes: ["image"],
  },
  "tencent/Hunyuan3D-2.1": {
    title: "Tencent Hunyuan3D 2.1",
    host: "tencent-hunyuan3d-2-1.hf.space",
    page: "https://huggingface.co/spaces/tencent/Hunyuan3D-2.1",
    modes: ["text", "image"],
  },
} as const;

type SpaceId = keyof typeof SPACES;
type JsonObject = Record<string, unknown>;

const BASE_HEADERS: Record<string,string> = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const ALLOWED_ORIGINS = new Set([
  "https://mincoreaistudio.samugithub.workers.dev",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
function cors(request: Request): Record<string,string> {
  const headers: Record<string,string> = {...BASE_HEADERS, "Vary":"Origin"};
  const origin = request.headers.get("Origin") || "";
  const preview = /^https:\/\/[a-f0-9]{8}-mincoreaistudio\.samugithub\.workers\.dev$/i.test(origin);
  if (origin && (ALLOWED_ORIGINS.has(origin) || preview)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}
function reply(request: Request, body: JsonObject, status = 200): Response {
  return new Response(JSON.stringify(body), {status, headers: cors(request)});
}
function publishableKey(): string | null {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed.default === "string" && parsed.default ? parsed.default : null;
  } catch { return null; }
}
function adminSecretKey(): string | null {
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed.default === "string" && parsed.default) return parsed.default;
      const first = Object.values(parsed).find(value => typeof value === "string" && value);
      if (typeof first === "string") return first;
    } catch {}
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() || null;
}
function createAdminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = adminSecretKey();
  if (!url || !key) return null;
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
async function authenticate(request: Request) {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const url = Deno.env.get("SUPABASE_URL");
  const key = publishableKey();
  if (!token || !url || !key) return null;
  const client = createClient(url, key, {
    global: {headers: {Authorization:"Bearer " + token}},
    auth: {persistSession:false, autoRefreshToken:false},
  });
  const {data, error} = await client.auth.getUser(token);
  if (error || !data.user) return null;
  return {userId:data.user.id, client, token};
}

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : {};
}
function primitive(value: unknown): string | number | boolean | null {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? value : null;
}
function safeParam(parameter: unknown, component?: unknown): JsonObject {
  const param = asObject(parameter);
  const comp = asObject(component);
  const props = asObject(comp.props);
  const choices = Array.isArray(props.choices) ? props.choices.slice(0,80).map(x => primitive(x)).filter(x => x !== null) : [];
  return {
    parameterName: String(param.parameter_name || param.label || "").slice(0,120),
    label: String(props.label || props.name || param.label || param.parameter_name || "Entrada").slice(0,120),
    type: String(param.type || param.python_type || comp.type || "unknown").slice(0,120),
    componentType: String(comp.type || "").slice(0,80),
    optional: Boolean(param.optional),
    defaultValue: primitive(param.default ?? props.value),
    choices,
    minimum: typeof props.minimum === "number" ? props.minimum : (typeof props.min === "number" ? props.min : null),
    maximum: typeof props.maximum === "number" ? props.maximum : (typeof props.max === "number" ? props.max : null),
    step: typeof props.step === "number" ? props.step : null,
  };
}
async function readSpace(spaceId: SpaceId, token: string) {
  const space = SPACES[spaceId];
  const headers = {"X-HF-Authorization":"Bearer " + token, "Accept":"application/json"};
  const [guideResponse, infoResponse, configResponse] = await Promise.all([
    fetch(space.page + "/agents.md", {headers:{"Accept":"text/plain"}}),
    fetch("https://" + space.host + "/gradio_api/info", {headers}),
    fetch("https://" + space.host + "/config", {headers}),
  ]);
  if (!infoResponse.ok) throw new Error("Space API info devolvió HTTP " + infoResponse.status + ".");
  if (!configResponse.ok) throw new Error("Space config devolvió HTTP " + configResponse.status + ".");
  const [guide, info, config] = await Promise.all([
    guideResponse.ok ? guideResponse.text() : Promise.resolve(""),
    infoResponse.json(),
    configResponse.json(),
  ]);
  const named = asObject(asObject(info).named_endpoints);
  const dependencies = Array.isArray(asObject(config).dependencies) ? asObject(config).dependencies as JsonObject[] : [];
  const components = Array.isArray(asObject(config).components) ? asObject(config).components as JsonObject[] : [];
  const endpoints = Object.entries(named).map(([apiName, raw]) => {
    const endpoint = asObject(raw);
    const dependency = dependencies.find(item => item.api_name === apiName);
    const parameterList = Array.isArray(endpoint.parameters) ? endpoint.parameters : [];
    const returns = Array.isArray(endpoint.returns) ? endpoint.returns : [];
    const inputIds = Array.isArray(dependency?.inputs) ? dependency.inputs : [];
    const inputs = inputIds.map((id: unknown) => components.find(component => component.id === id) || null);
    const parameters = parameterList.map((parameter, index) => safeParam(parameter, inputs[index]));
    return {
      apiName,
      fnIndex: typeof dependency?.id === "number" ? dependency.id : null,
      parameters,
      returns: returns.slice(0,20).map((item: unknown) => safeParam(item)),
    };
  });
  const authHint = guide.match(/Auth:\s*(.+)/i)?.[1]?.trim().slice(0,300) || "Hugging Face token is sent only from the server.";
  const quotaHint = guide.match(/ZeroGPU:\s*(.+)/i)?.[1]?.trim().slice(0,400) || "The configured HF_TOKEN account quota is used.";
  return {
    id:spaceId, title:space.title, page:space.page, host:space.host, modes:space.modes,
    reachable:true, guideAvailable:guideResponse.ok, authHint, quotaHint, endpoints,
  };
}

function isUnsafePrompt(prompt: string): boolean {
  const patterns = [
    /\b(weapon|firearm|gun|rifle|pistol|handgun|shotgun|knife|dagger|sword|spear|grenade|explosive|ammunition|ammo|silencer|suppressor|taser|crossbow)\b/i,
    /\b(arma|armas|pistola|pistolas|rifle|escopeta|cuchillo|daga|espada|lanza|granada|explosivo|munici[oó]n|silenciador|ballesta)\b/i,
  ];
  return patterns.some(pattern => pattern.test(prompt));
}
function safeFilename(value: string): string {
  const clean = value.normalize("NFKC").replace(/[^a-zA-Z0-9._-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,120);
  return clean || "mindcore-3d-asset.glb";
}
function extensionOf(value: string): string {
  const match = value.toLowerCase().match(/\.([a-z0-9]{1,8})(?:\?.*)?$/);
  return match?.[1] || "";
}
function findFileData(value: unknown): JsonObject | null {
  if (Array.isArray(value)) {
    for (const item of value) { const found = findFileData(item); if (found) return found; }
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const row = value as JsonObject;
  const path = typeof row.path === "string" ? row.path : "";
  const name = typeof row.orig_name === "string" ? row.orig_name : (typeof row.filename === "string" ? row.filename : "");
  if (path && (name || /\.(glb|gltf|obj|stl|ply|fbx|zip)$/i.test(path))) return row;
  for (const child of Object.values(row)) { const found = findFileData(child); if (found) return found; }
  return null;
}
function readSseBlock(block: string): JsonObject | null {
  const data = block.split(/\r?\n/).filter(line => line.startsWith("data:")).map(line => line.slice(5).trim()).join("\n");
  if (!data || data === "[DONE]") return null;
  try { return asObject(JSON.parse(data)); } catch { return null; }
}
async function readQueueEvent(host: string, token: string, sessionHash: string, maxWaitMs = 18000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), maxWaitMs);
  try {
    const response = await fetch("https://" + host + "/gradio_api/queue/data?session_hash=" + encodeURIComponent(sessionHash), {
      headers: {"X-HF-Authorization":"Bearer " + token, "Accept":"text/event-stream"},
      signal: controller.signal,
    });
    if (!response.ok || !response.body) return {terminal:true, failed:true, message:"El Space devolvió HTTP " + response.status + " al consultar la cola."};
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, {stream:true});
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";
      for (const block of blocks) {
        const event = readSseBlock(block);
        if (!event) continue;
        const kind = String(event.msg || event.type || "");
        if (kind === "process_completed" || kind === "complete") {
          await reader.cancel().catch(()=>{});
          return {terminal:true, failed:false, output:asObject(event.output), message:"Generación completada."};
        }
        if (kind === "process_failed" || kind === "error") {
          await reader.cancel().catch(()=>{});
          return {terminal:true, failed:true, message:String(event.message || event.error || "El Space no pudo completar la generación.").slice(0,700)};
        }
        if (kind === "process_starts" || kind === "estimation") {
          await reader.cancel().catch(()=>{});
          return {terminal:false, failed:false, message:"El Space está procesando el modelo."};
        }
        if (kind === "progress") {
          await reader.cancel().catch(()=>{});
          return {terminal:false, failed:false, message:"Generación en curso."};
        }
      }
    }
    return {terminal:false, failed:false, message:"El Space sigue trabajando. Consulta el estado nuevamente."};
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return {terminal:false, failed:false, message:"La generación continúa; se consultará de nuevo."};
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
async function uploadSourceToSpace(client: ReturnType<typeof createClient>, userId: string, fileId: string, token: string, host: string) {
  const {data:file,error} = await client.from("user_files")
    .select("id,user_id,bucket_id,storage_path,original_name,mime_type,size_bytes")
    .eq("id",fileId).eq("user_id",userId).eq("bucket_id","user-files").maybeSingle();
  if (error || !file) throw new Error("No se encontró la imagen en tu biblioteca privada.");
  if (!String(file.storage_path).startsWith(userId + "/")) throw new Error("La ruta de imagen no pertenece a tu cuenta.");
  if (!String(file.mime_type || "").startsWith("image/")) throw new Error("La entrada debe ser una imagen.");
  if (Number(file.size_bytes || 0) > 12 * 1024 * 1024) throw new Error("La imagen supera el máximo de 12 MiB para el flujo 3D.");
  const {data:blob,error:downloadError} = await client.storage.from("user-files").download(file.storage_path);
  if (downloadError || !blob) throw new Error("No se pudo leer la imagen desde tu biblioteca privada.");
  const form = new FormData();
  form.append("files", blob, safeFilename(file.original_name));
  const upload = await fetch("https://" + host + "/gradio_api/upload", {
    method:"POST", headers:{"X-HF-Authorization":"Bearer " + token}, body:form,
  });
  if (!upload.ok) throw new Error("La carga temporal al Space devolvió HTTP " + upload.status + ".");
  const response = await upload.json();
  const returned = Array.isArray(response) ? response[0] : response;
  const uploadedPath = typeof returned === "string" ? returned : String(asObject(returned).path || "");
  if (!uploadedPath || uploadedPath.startsWith("/") || uploadedPath.includes("..")) {
    throw new Error("Hugging Face devolvió una ruta de imagen no válida.");
  }
  return {
    path:uploadedPath,
    url:null,
    orig_name:safeFilename(file.original_name),
    size:Number(file.size_bytes || 0),
    mime_type:file.mime_type || "image/png",
    meta:{_type:"gradio.FileData"},
  };
}
function buildInputData(endpoint: JsonObject, prompt: string, imageFile: JsonObject | null, supplied: JsonObject) {
  const parameters = Array.isArray(endpoint.parameters) ? endpoint.parameters as JsonObject[] : [];
  const data: unknown[] = [];
  let usedPrompt = false;
  let usedImage = false;
  for (const parameter of parameters) {
    const name = String(parameter.parameterName || "");
    const label = String(parameter.label || name);
    const component = String(parameter.componentType || "");
    const type = (component + " " + String(parameter.type || "")).toLowerCase();
    const optional = Boolean(parameter.optional);
    const defaultValue = parameter.defaultValue ?? null;
    if (/image|file|gallery|uploadbutton/.test(type)) {
      if (imageFile) {
        data.push(/gallery/.test(type) ? [imageFile] : imageFile);
        usedImage = true;
      } else if (optional) data.push(defaultValue);
      else throw new Error("Este endpoint necesita una imagen. Elige un modelo de texto a 3D.");
      continue;
    }
    if (/textbox|text|str|string/.test(type) || /prompt|description|text|caption/.test((name + " " + label).toLowerCase())) {
      const value = String(supplied[name] ?? (usedPrompt ? defaultValue ?? "" : prompt));
      if (!value.trim() && !optional) throw new Error("Completa la entrada «" + label + "».");
      data.push(value.slice(0,3000));
      usedPrompt = usedPrompt || Boolean(value.trim());
      continue;
    }
    if (/checkbox|bool|boolean/.test(type)) {
      data.push(typeof supplied[name] === "boolean" ? supplied[name] : (typeof defaultValue === "boolean" ? defaultValue : false));
      continue;
    }
    if (/slider|number|float|int/.test(type)) {
      const numeric = Number(supplied[name] ?? defaultValue ?? parameter.minimum ?? 0);
      if (!Number.isFinite(numeric)) throw new Error("El valor de «" + label + "» no es válido.");
      const min = typeof parameter.minimum === "number" ? parameter.minimum : -1e9;
      const max = typeof parameter.maximum === "number" ? parameter.maximum : 1e9;
      data.push(Math.max(min, Math.min(max, numeric)));
      continue;
    }
    const choices = Array.isArray(parameter.choices) ? parameter.choices : [];
    if (choices.length) {
      const value = supplied[name] ?? defaultValue ?? choices[0];
      if (!choices.some(choice => choice === value)) throw new Error("La opción de «" + label + "» no está permitida.");
      data.push(value);
      continue;
    }
    if (defaultValue !== null) { data.push(defaultValue); continue; }
    if (optional) { data.push(null); continue; }
    throw new Error("El endpoint requiere una entrada no compatible («" + label + "").");
  }
  if (!parameters.length) throw new Error("El endpoint seleccionado no publica entradas utilizables.");
  return data;
}
async function markTask(client: ReturnType<typeof createClient>, taskId: string, userId: string, update: JsonObject) {
  const {error} = await client.from("three_d_tasks").update({...update,updated_at:new Date().toISOString()})
    .eq("id",taskId).eq("user_id",userId);
  if (error) throw new Error("No se pudo actualizar el estado de la tarea: " + error.message);
}
async function persistGeneratedAsset(client: ReturnType<typeof createClient>, userId: string, taskId: string, host: string, token: string, output: JsonObject) {
  const file = findFileData(output);
  if (!file) throw new Error("El Space terminó, pero no devolvió un archivo de modelo 3D.");
  const filePath = String(file.path || "");
  const fileName = safeFilename(String(file.orig_name || file.filename || filePath.split("/").pop() || "mindcore-model.glb"));
  const extension = extensionOf(fileName) || extensionOf(filePath);
  const allowed = new Set(["glb","gltf","obj","stl","ply","fbx","zip"]);
  if (!allowed.has(extension)) throw new Error("El Space devolvió un formato que no se permite guardar como modelo 3D.");
  if (!filePath || filePath.startsWith("/") || filePath.includes("..")) throw new Error("El archivo de salida tiene una ruta no válida.");
  const url = "https://" + host + "/gradio_api/file=" + filePath.split("/").map(part=>encodeURIComponent(part)).join("/");
  const response = await fetch(url,{headers:{"X-HF-Authorization":"Bearer " + token}});
  if (!response.ok) throw new Error("No se pudo descargar el resultado 3D (HTTP " + response.status + ").");
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength < 32 || bytes.byteLength > 50 * 1024 * 1024) throw new Error("El resultado 3D está vacío o supera el límite de 50 MiB.");
  const mime = extension==="glb" ? "model/gltf-binary" : extension==="gltf" ? "model/gltf+json" : extension==="obj" ? "text/plain" : "application/octet-stream";
  const storagePath = userId + "/three-d/" + taskId + "-" + fileName;
  const {error:uploadError} = await client.storage.from("user-files").upload(storagePath,new Blob([bytes],{type:mime}),{
    contentType:mime,upsert:false,cacheControl:"3600",
  });
  if (uploadError) throw new Error("No se pudo guardar el resultado en Mis archivos: " + uploadError.message);
  const {data:row,error:rowError} = await client.from("user_files").insert({
    user_id:userId,bucket_id:"user-files",storage_path:storagePath,original_name:fileName,mime_type:mime,size_bytes:bytes.byteLength,
  }).select("id").single();
  if (rowError || !row?.id) {
    await client.storage.from("user-files").remove([storagePath]).catch(()=>{});
    throw new Error("No se pudo registrar el archivo 3D: " + (rowError?.message || "metadata no creada"));
  }
  return {fileId:row.id,fileName,size:bytes.byteLength};
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get("Origin") || "";
  const allowed = ALLOWED_ORIGINS.has(origin) || /^https:\/\/[a-f0-9]{8}-mincoreaistudio\.samugithub\.workers\.dev$/i.test(origin);
  if (origin && !allowed) return new Response(JSON.stringify({error:"origin_not_allowed"}),{status:403,headers:BASE_HEADERS});
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers:cors(request)});
  if (request.method !== "POST") return reply(request,{error:"method_not_allowed"},405);
  const auth = await authenticate(request);
  if (!auth) return reply(request,{error:"unauthorized",message:"Inicia sesión para usar 3D Studio."},401);
  const token = Deno.env.get("HF_TOKEN")?.trim();
  if (!token) return reply(request,{error:"missing_hf_token",message:"No está configurado HF_TOKEN en Supabase Edge Function Secrets."},503);

  let body: JsonObject;
  try { body = await request.json(); } catch { return reply(request,{error:"invalid_json"},400); }
  const action = String(body.action || "");
  const model = String(body.model || "") as SpaceId;
  if (!(model in SPACES)) return reply(request,{error:"space_not_verified",message:"Selecciona un Space verificado."},422);
  const space = SPACES[model];

  if (action === "inspect") {
    try {
      const result = await readSpace(model,token);
      return reply(request,{ok:true,inspectedAt:new Date().toISOString(),space:result});
    } catch (error) {
      return reply(request,{error:"space_inspection_failed",message:error instanceof Error?error.message:"No se pudo consultar el Space."},502);
    }
  }

  if (action === "generate") {
    const prompt = typeof body.prompt === "string" ? body.prompt.trim().slice(0,3000) : "";
    if (!prompt) return reply(request,{error:"prompt_required",message:"Escribe una descripción del modelo 3D."},422);
    if (isUnsafePrompt(prompt)) return reply(request,{error:"prompt_not_supported",message:"3D Studio solo admite modelos decorativos, educativos y creativos no destinados a objetos peligrosos."},422);
    const apiName = typeof body.apiName === "string" ? body.apiName.slice(0,120) : "";
    const projectId = typeof body.projectId === "string" ? body.projectId : null;
    const sourceFileId = typeof body.sourceFileId === "string" ? body.sourceFileId : null;
    if (sourceFileId) return reply(request,{error:"image_generation_not_enabled",message:"El flujo de imagen a 3D aún no se habilitó en esta fase. Usa el flujo de texto a 3D."},422);
    if (model !== "tencent/Hunyuan3D-2.1") return reply(request,{error:"text_model_not_available",message:"El flujo de texto a 3D está habilitado en Hunyuan3D 2.1. TRELLIS.2 permanece disponible para inspección del esquema."},422);
    const {data:activeTasks,error:activeError} = await auth.client.from("three_d_tasks")
      .select("id,status").eq("user_id",auth.userId).in("status",["submitting","queued","running"]);
    if (activeError) return reply(request,{error:"task_limit_check_failed",message:activeError.message},500);
    if ((activeTasks || []).length >= 1) return reply(request,{error:"task_already_running",message:"Ya tienes una tarea 3D en curso. Espera a que termine antes de iniciar otra."},429);
    const since = new Date(Date.now()-24*60*60*1000).toISOString();
    const {count:dailyCount,error:dailyError} = await auth.client.from("three_d_tasks")
      .select("id",{count:"exact",head:true}).eq("user_id",auth.userId).gte("created_at",since);
    if (dailyError) return reply(request,{error:"daily_limit_check_failed",message:dailyError.message},500);
    if ((dailyCount || 0) >= 3) return reply(request,{error:"daily_limit_reached",message:"Has alcanzado el máximo de 3 generaciones 3D en 24 horas para esta cuenta."},429);
    if (projectId) {
      const {data:project,error:projectError} = await auth.client.from("projects").select("id").eq("id",projectId).eq("user_id",auth.userId).maybeSingle();
      if (projectError || !project) return reply(request,{error:"project_not_found",message:"El proyecto elegido no pertenece a tu cuenta."},403);
    }
    let pendingTaskId = "";
    let quotaClaimed = false;
    let admin = createAdminClient();
    try {
      if (!admin) return reply(request,{error:"quota_guard_unavailable",message:"El control global de cuota del token HF no está disponible; no se iniciará una generación."},503);
      const schema = await readSpace(model,token);
      const endpoint = schema.endpoints.find((entry: JsonObject) => entry.apiName === apiName);
      if (!endpoint || typeof endpoint.fnIndex !== "number") return reply(request,{error:"endpoint_not_verified",message:"Selecciona un endpoint que aparezca en el esquema actual de Hunyuan3D."},422);
      const inputs = buildInputData(endpoint,prompt,null,asObject(body.inputValues));
      const {data:task,error:taskError} = await auth.client.from("three_d_tasks").insert({
        user_id:auth.userId,project_id:projectId,model_id:model,api_name:apiName,prompt,status:"submitting",
        progress:"Enviando tarea al Space de Hugging Face.",input_summary:{mode:"text",apiName},
      }).select("id").single();
      if (taskError || !task?.id) throw new Error("No se pudo crear el registro de tarea: " + (taskError?.message || "sin ID"));
      pendingTaskId = task.id;
      const quota = await admin.rpc("claim_three_d_quota",{p_task_id:task.id});
      if (quota.error) throw new Error("No se pudo reservar la cuota compartida de Hugging Face: " + quota.error.message);
      if (quota.data !== "claimed") {
        await markTask(auth.client,task.id,auth.userId,{status:"cancelled",progress:"No se inició porque la cuota compartida está ocupada o alcanzó su límite diario."});
        return reply(request,{
          error:quota.data === "daily_limit" ? "shared_daily_limit" : "shared_token_busy",
          message:quota.data === "daily_limit"
            ? "El token compartido ya alcanzó el máximo global de 3 generaciones en 24 horas."
            : "Ya hay una generación usando el token compartido. Inténtalo cuando termine.",
        },429);
      }
      quotaClaimed = true;
      const sessionHash = crypto.randomUUID();
      const join = await fetch("https://" + space.host + "/gradio_api/queue/join",{
        method:"POST",
        headers:{"X-HF-Authorization":"Bearer " + token,"Content-Type":"application/json","Accept":"application/json"},
        body:JSON.stringify({data:inputs,fn_index:endpoint.fnIndex,session_hash:sessionHash}),
      });
      if (!join.ok) throw new Error("Hugging Face rechazó la tarea (HTTP " + join.status + "). Comprueba la disponibilidad y cuota de ZeroGPU.");
      const joined = asObject(await join.json());
      await markTask(auth.client,task.id,auth.userId,{
        session_hash:sessionHash,status:"queued",progress:"Tarea aceptada; esperando disponibilidad de GPU.",
      });
      return reply(request,{ok:true,taskId:task.id,status:"queued",message:"La tarea 3D fue enviada. Consulta el estado para recuperar el archivo cuando termine."});
    } catch (error) {
      if (pendingTaskId) {
        await markTask(auth.client,pendingTaskId,auth.userId,{
          status:"failed",progress:"No se pudo enviar la tarea al Space.",
          error_message:(error instanceof Error?error.message:"No se pudo enviar la tarea 3D.").slice(0,1000),
          completed_at:new Date().toISOString(),
        }).catch(()=>{});
      }
      if (quotaClaimed && admin && pendingTaskId) {
        await admin.rpc("release_three_d_quota",{p_task_id:pendingTaskId}).catch(()=>{});
      }
      return reply(request,{error:"generation_submit_failed",message:error instanceof Error?error.message:"No se pudo enviar la tarea 3D."},502);
    }
  }

  if (action === "status") {
    const taskId = typeof body.taskId === "string" ? body.taskId : "";
    if (!taskId) return reply(request,{error:"task_id_required"},422);
    const {data:task,error} = await auth.client.from("three_d_tasks")
      .select("id,user_id,project_id,model_id,api_name,session_hash,prompt,status,progress,error_message,result_file_id,created_at,updated_at,completed_at")
      .eq("id",taskId).eq("user_id",auth.userId).maybeSingle();
    if (error || !task) return reply(request,{error:"task_not_found",message:"No se encontró una tarea 3D de tu cuenta."},404);
    if (task.status === "succeeded" && task.result_file_id) {
      const {data:file} = await auth.client.from("user_files").select("id,original_name,mime_type,size_bytes,storage_path")
        .eq("id",task.result_file_id).eq("user_id",auth.userId).maybeSingle();
      if (file) {
        const {data:signed} = await auth.client.storage.from("user-files").createSignedUrl(file.storage_path,300,{download:file.original_name});
        return reply(request,{ok:true,taskId,status:task.status,progress:task.progress,result:file?{id:file.id,name:file.original_name,mimeType:file.mime_type,size:file.size_bytes,downloadUrl:signed?.signedUrl||null}:null});
      }
    }
    if (["failed","cancelled"].includes(task.status)) return reply(request,{ok:true,taskId,status:task.status,progress:task.progress,error:task.error_message});
    if (!task.session_hash) return reply(request,{ok:true,taskId,status:task.status,progress:task.progress});
    const adminForStatus = createAdminClient();
    if (adminForStatus) await adminForStatus.rpc("touch_three_d_quota",{p_task_id:task.id}).catch(()=>{});
    try {
      const update = await readQueueEvent(space.host,token,task.session_hash);
      if (!update.terminal) {
        if (task.status !== "running") await markTask(auth.client,task.id,auth.userId,{status:"running",progress:update.message});
        return reply(request,{ok:true,taskId,status:"running",progress:update.message});
      }
      if (update.failed) {
        await markTask(auth.client,task.id,auth.userId,{status:"failed",progress:"La generación no se completó.",error_message:update.message,completed_at:new Date().toISOString()});
        if (adminForStatus) await adminForStatus.rpc("release_three_d_quota",{p_task_id:task.id}).catch(()=>{});
        return reply(request,{ok:true,taskId,status:"failed",error:update.message});
      }
      const asset = await persistGeneratedAsset(auth.client,auth.userId,task.id,space.host,token,update.output);
      await markTask(auth.client,task.id,auth.userId,{
        status:"succeeded",progress:"Modelo guardado en Mis archivos.",result_file_id:asset.fileId,completed_at:new Date().toISOString(),error_message:null,
      });
      if (adminForStatus) await adminForStatus.rpc("release_three_d_quota",{p_task_id:task.id}).catch(()=>{});
      const {data:signed} = await auth.client.storage.from("user-files").createSignedUrl(auth.userId + "/three-d/" + task.id + "-" + asset.fileName,300,{download:asset.fileName});
      return reply(request,{ok:true,taskId,status:"succeeded",progress:"Modelo guardado en Mis archivos.",result:{id:asset.fileId,name:asset.fileName,size:asset.size,downloadUrl:signed?.signedUrl||null}});
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo procesar el resultado del Space.";
      await markTask(auth.client,task.id,auth.userId,{status:"failed",progress:"La tarea falló al recuperar el resultado.",error_message:message.slice(0,1000),completed_at:new Date().toISOString()}).catch(()=>{});
      if (adminForStatus) await adminForStatus.rpc("release_three_d_quota",{p_task_id:task.id}).catch(()=>{});
      return reply(request,{error:"task_status_failed",message},502);
    }
  }

  return reply(request,{error:"action_not_supported",message:"Acciones disponibles: inspect, generate y status."},422);
});
