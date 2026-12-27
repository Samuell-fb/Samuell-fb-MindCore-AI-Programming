import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("../assets/js/app.js", import.meta.url), "utf8");
const studio = await readFile(new URL("../assets/js/code-studio.js", import.meta.url), "utf8");
const chat = await readFile(new URL("../assets/js/chat-experience.js", import.meta.url), "utf8");
const login = await readFile(new URL("../supabase/functions/login-by-number/index.ts", import.meta.url), "utf8");
const models = await readFile(new URL("../assets/js/models.js", import.meta.url), "utf8");
const gateway = await readFile(new URL("../supabase/functions/ai-gateway/index.ts", import.meta.url), "utf8");
const providerUtils = await readFile(new URL("../supabase/functions/ai-gateway/provider-utils.ts", import.meta.url), "utf8");
const htmlDocument = await readFile(new URL("../index.html", import.meta.url), "utf8");
const stylesheet = await readFile(new URL("../assets/css/styles.css", import.meta.url), "utf8");
const messageUtils = await readFile(new URL("../supabase/functions/ai-gateway/message-utils.ts", import.meta.url), "utf8");
const projectsMigration = await readFile(new URL("../supabase/migrations/20261227012000_projects_workspace.sql", import.meta.url), "utf8");
const threeDStudio = await readFile(new URL("../assets/js/three-d-studio.js", import.meta.url), "utf8");
const threeDGateway = await readFile(new URL("../supabase/functions/three-d-gateway/index.ts", import.meta.url), "utf8");
const threeDTasksMigration = await readFile(new URL("../supabase/migrations/20261227013000_three_d_tasks.sql", import.meta.url), "utf8");
const threeDQuotaMigration = await readFile(new URL("../supabase/migrations/20261227014000_three_d_shared_quota.sql", import.meta.url), "utf8");
const threeDTaskPermissionsMigration = await readFile(new URL("../supabase/migrations/20261227015000_three_d_tasks_server_only_writes.sql", import.meta.url), "utf8");


test("Mis archivos excludes internal Code Studio objects at query and render time", () => {
  assert.ok(app.includes('.not("storage_path","like",owner+"/code-studio/%")'));
  assert.ok(app.includes('!String(row.storage_path||"").startsWith(owner+"/code-studio/")'));
});

test("Code Studio restores the remote project as the canonical copy", () => {
  assert.match(studio, /const cloudFiles=\{\},unavailable=\[\];/);
  assert.match(studio, /files=Object\.keys\(cloudFiles\)\.length\?cloudFiles:\{\.\.\.DEFAULTS\};/);
  assert.match(studio, /listing is authoritative, including an empty/i);
  assert.match(studio, /\.eq\("user_id",owner\)/);
});

test("Code Studio preview remains sandboxed and blocks network access", () => {
  assert.match(studio, /frame\.setAttribute\("sandbox",previewScripts \? "allow-scripts" : ""\)/);
  assert.match(studio, /connect-src 'none'/);
  assert.doesNotMatch(studio, /allow-same-origin/);
});

test("Manual memory reads discard stale responses after an account switch", () => {
  const start = app.indexOf("async function loadMemories()");
  const end = app.indexOf('$("#memory-form")', start);
  assert.ok(start >= 0 && end > start, "memory loader must exist");
  const loader = app.slice(start, end);
  assert.ok(loader.includes("const owner = state.user.id;"));
  assert.ok(loader.includes('.eq("user_id", owner)'));
  assert.match(loader, /if \(state\.user\?\.id !== owner \|\| requestId !== memoryLoadRequestId\) return;/);
});

test("Memory writes and status messages stay scoped to the initiating account", () => {
  const start = app.indexOf('$("#memory-form")?.addEventListener("submit"');
  const end = app.indexOf('$("#memory-cancel-edit")?.addEventListener', start);
  assert.ok(start >= 0 && end > start, "memory form handler must exist");
  const handler = app.slice(start, end);
  assert.ok(handler.includes("const owner = state.user.id;"));
  assert.ok(handler.includes("user_id: owner"));
  assert.match(handler, /if \(state\.user\?\.id === owner\) toast/);
});

test("Chat persistence attaches messages and files to the authenticated account", () => {
  assert.match(chat, /user_id:owner/);
  assert.match(chat, /\.eq\("user_id",owner\)/);
  assert.match(chat, /\.from\("user_files"\)\.update\(\{message_id:messageId\}\)/);
});


test("Mis archivos rolls back a Storage object when metadata creation fails", () => {
  const start = app.indexOf("async function uploadLibraryFiles");
  const end = app.indexOf("async function libraryDownload", start);
  assert.ok(start >= 0 && end > start, "library upload handler must exist");
  const upload = app.slice(start, end);
  assert.match(upload, /if\(row\.error\|\|!row\.data\?\.id\)/);
  assert.match(upload, /storage\.from\("user-files"\)\.remove\(\[path\]\)/);
});

test("Mis archivos and memory ignore responses from superseded account sessions", () => {
  assert.match(app, /let libraryLoadRequestId=0/);
  assert.match(app, /requestId!==libraryLoadRequestId\|\|state\.user\?\.id!==owner/);
  assert.match(app, /let memoryLoadRequestId = 0/);
  assert.match(app, /requestId !== memoryLoadRequestId/);
});

test("Chat history reads and opens are guarded against account-switch races", () => {
  assert.match(chat, /let conversationListRequestId=0/);
  assert.match(chat, /let openConversationRequestId=0/);
  assert.match(chat, /if\(requestId!==conversationListRequestId\|\|state\.user\?\.id!==owner\)return;/);
  assert.match(chat, /const isCurrent=\(\)=>requestId===openConversationRequestId&&state\.user\?\.id===owner/);
  assert.match(chat, /function startNewChat\(\) \{\s*openConversationRequestId\+=1;/);
});

test("Chat attachment writes use the captured owner and conversation", () => {
  const start = chat.indexOf("async function uploadAttachments(items,ownerId,conversationId)");
  const end = chat.indexOf("async function ensureConversation",start);
  assert.ok(start >= 0 && end > start);
  const upload=chat.slice(start,end);
  assert.match(upload,/user_id:owner/);
  assert.match(upload,/conversation_id:activeConversation/);
  assert.match(upload,/if\(!isCurrent\(\)\)/);
});

test("Login function does not grant wildcard browser CORS", () => {
  assert.doesNotMatch(login,/Access-Control-Allow-Origin"\s*:\s*"\*"/);
  assert.match(login,/ALLOWED_ORIGINS/);
  assert.match(login,/mincoreaistudio\.samugithub\.workers\.dev/);
});


test("Chat history normalization prevents old rows from blocking a new prompt", () => {
  assert.match(gateway, /normalizeChatMessages\(body\.messages\)/);
  assert.match(messageUtils, /MAX_CHAT_MESSAGES = 20/);
  assert.match(messageUtils, /MAX_CHAT_MESSAGE_CHARS = 12000/);
  assert.match(messageUtils, /MAX_CHAT_TOTAL_CHARS = 40000/);
  assert.match(messageUtils, /selectedNewestFirst\.reverse\(\)/);
  assert.match(chat, /prepareGatewayMessages\(messages\)/);
  assert.match(chat, /const merged=content\+"\\n\\n"\+previous\.content/);
});

test("Auto mode retries provider alternatives while manual model mode stays fixed", () => {
  assert.match(providerUtils, /400,401,403,404,408,409,413,415,422,429,500,502,503,504/);
  assert.match(gateway, /shouldFallbackForProviderError\(status,message\)/);
  assert.match(gateway, /requested!=="auto"\|\|!shouldFallback\(error\)/);
  assert.match(chat, /Prueba proveedores alternativos y continúa si uno falla\./);
  assert.match(chat, /Modelo fijado; no cambiará de proveedor automáticamente\./);
});

test("Reasoning level is transmitted and reports requested versus applied state", () => {
  assert.match(chat, /reasoningLevel:reasoningLevel\|\|"medium"/);
  assert.match(chat, /updateReasoningHint\(result\.reasoningApplied\|\|"default"\)/);
  assert.match(htmlDocument, /id="reasoning-hint"/);
  assert.match(stylesheet, /\.reasoning-inline-hint/);
});

test("OpenRouter Free Router is listed and routed through the existing gateway", () => {
  assert.match(models, /apiModelId:\s*"openrouter\/free"/);
  assert.match(models, /key:\s*"openrouter-free-router"/);
  assert.match(gateway, /"openrouter\/free":\s*\{provider:"openrouter",model:"openrouter\/free"/);
  assert.match(gateway, /"openrouter\/free"/);
});

test("Hugging Face model routes from the Master Prompt are catalog-verified", () => {
  const ids = [
    "deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra",
    "deepseek-ai/DeepSeek-V4-Pro-0813:deepinfra",
    "moonshotai/Kimi-K3.1-Pro:fireworks-ai",
    "moonshotai/Kimi-K3:fireworks-ai",
    "moonshotai/Kimi-K2.6:digitalocean",
    "zai-org/GLM-5.3-Flash:fireworks-ai"
  ];
  for (const id of ids) {
    assert.ok(models.includes('apiModelId: "' + id + '"'), "catalog must include " + id);
    assert.ok(gateway.includes('"' + id + '": {provider:"huggingface"'), "gateway must register " + id);
  }
  for (const id of ["kimi-k3-1-pro-hf","kimi-k3-hf","kimi-k2-6-hf","deepseek-v4-pro-0813-hf","deepseek-v4.1-flash-hf","glm-5-3-flash-hf"]) {
    const start = models.indexOf('key: "' + id + '"');
    const objectStart = models.lastIndexOf("  {", start);
    const end = models.indexOf("\n  }", start);
    assert.ok(start >= 0 && objectStart >= 0 && end > start);
    const spec = models.slice(objectStart, end);
    assert.ok(spec.includes('status: "verified"'));
    assert.ok(spec.includes('modalities: ["text"]'));
  }
  const glm5Start = models.indexOf('key: "glm-5-hf"');
  const glm5End = models.indexOf("\n  }", glm5Start);
  const glm5 = models.slice(models.lastIndexOf("  {", glm5Start), glm5End);
  assert.ok(glm5.includes('status: "unavailable"'));
  assert.ok(glm5.includes('apiModelId: ""'));
  assert.ok(gateway.includes('requestedSpec?.provider==="huggingface"&&!hfPaidEnabled'));
  assert.ok(gateway.includes("HF_INFERENCE_ALLOW_PAID"));
});

test("Automatic routing includes all six Hugging Face text model candidates", () => {
  const start = gateway.indexOf("function candidateOrder");
  const end = gateway.indexOf("function isCompatible", start);
  assert.ok(start >= 0 && end > start);
  const routing = gateway.slice(start, end);
  for (const id of [
    "deepseek-ai/DeepSeek-V4.1-Flash-1214:deepinfra",
    "deepseek-ai/DeepSeek-V4-Pro-0813:deepinfra",
    "moonshotai/Kimi-K3.1-Pro:fireworks-ai",
    "moonshotai/Kimi-K3:fireworks-ai",
    "moonshotai/Kimi-K2.6:digitalocean",
    "zai-org/GLM-5.3-Flash:fireworks-ai"
  ]) assert.ok(routing.includes(id), "auto-routing must include " + id);
});

test("One server-side HF_TOKEN is shared by the chat gateway and 3D Spaces gateway", () => {
  assert.ok(gateway.includes('if(provider==="huggingface")return "HF_TOKEN";'));
  assert.ok(threeDGateway.includes('Deno.env.get("HF_TOKEN")'));
  assert.doesNotMatch(threeDStudio, /HF_TOKEN|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS/);
});

test("Hugging Face routes appear in Chat picker with the paid-inference requirement", () => {
  assert.ok(chat.includes("models.filter(model=>model.apiModelId)"));
  assert.ok(chat.includes('model.providerKey==="huggingface"'));
  assert.ok(chat.includes("requiere saldo y permiso de inferencia del servidor"));
  assert.ok(chat.includes("button.disabled=Boolean(disabled)"));
});



test("Hugging Face models are excluded from automatic routing unless paid inference is explicitly allowed", () => {
  const guardStart = gateway.indexOf("const hfPaidEnabled=");
  const candidateStart = gateway.indexOf("const candidates=order.filter", guardStart);
  const candidateEnd = gateway.indexOf("if(!candidates.length)", candidateStart);
  assert.ok(guardStart >= 0 && candidateStart > guardStart && candidateEnd > candidateStart);
  const routingGuard = gateway.slice(guardStart, candidateEnd);
  assert.match(routingGuard, /requestedSpec\?\.provider==="huggingface"&&!hfPaidEnabled/);
  assert.match(routingGuard, /MODELS\[id\]\.provider!=="huggingface"\s*\|\|\s*hfPaidEnabled/);
});


const index = await readFile(new URL("../index.html", import.meta.url), "utf8");
const styles = await readFile(new URL("../assets/css/styles.css", import.meta.url), "utf8");
const codeStudio = await readFile(new URL("../assets/js/code-studio.js", import.meta.url), "utf8");

test("Reference-inspired public landing, dashboard and dedicated chat view exist", () => {
  assert.match(index, /id="public-landing"/);
  assert.match(index, /id="landing-title"/);
  assert.match(index, /data-view-panel="workspace"/);
  assert.match(index, /data-view-panel="chat"/);
  assert.match(index, /data-view="code-studio"/);
  assert.match(index, /data-view="ai-agents"/);
  assert.match(index, /data-view="3d-studio"/);
  assert.match(app, /chat:\s*"Chat"/);
  assert.match(app, /function showLanding\(show\)/);
  assert.match(app, /showLanding\(!nextUser\)/);
});

test("Primary dashboard contains no invented project, uptime or user metrics", () => {
  const start = index.indexOf('data-view-panel="workspace"');
  const end = index.indexOf('data-view-panel="chat"', start);
  assert.ok(start >= 0 && end > start);
  const dashboard = index.slice(start, end);
  assert.match(dashboard, /Fragmento ilustrativo/);
  assert.match(dashboard, /Orquestación en desarrollo/);
  assert.doesNotMatch(dashboard, /99\.9%|50,000|1,284|Active Projects|Code Deploys/);
});

test("Code Studio's contextual assistant sends project content to the Chat view", () => {
  assert.match(index, /id="studio-agent-input"/);
  assert.match(index, /id="studio-send-chat"/);
  assert.match(codeStudio, /\$\("#studio-agent-input"\)\?\.value\.trim\(\)/);
  assert.match(codeStudio, /\[data-view="chat"\]/);
  assert.match(index, /id="studio-preview-frame"/);
  assert.match(index, /sandbox=""/);
});

test("The refreshed interface includes responsive and reduced-motion styles", () => {
  assert.match(styles, /\.landing-hero/);
  assert.match(styles, /\.dashboard-main-grid/);
  assert.match(styles, /\.studio-agent-card/);
  assert.match(styles, /@media\(max-width:760px\)/);
  assert.match(styles, /prefers-reduced-motion:reduce/);
});

test("The HTML document does not contain duplicate element IDs", () => {
  const ids = [...index.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const seen = new Set();
  const duplicates = [];
  for (const id of ids) {
    if (seen.has(id)) duplicates.push(id);
    seen.add(id);
  }
  assert.deepEqual(duplicates, []);
});

test("The application binds navigation buttons with the plural selector helper", () => {
  const binding = app.split("\n").find((line) => line.includes('[data-view]') && line.includes(".forEach"));
  assert.ok(binding, "navigation binding must exist");
  assert.ok(binding.trimStart().startsWith('$$("[data-view]")'));
  assert.ok(!binding.trimStart().startsWith('$("[data-view]")'));
});
test("Static built-in Skill details buttons open a working details dialog", () => {
  assert.match(app, /const skillsGrid = \$\("#skills-grid"\)/);
  assert.match(app, /skillsGrid\?\.addEventListener\("click"/);
  assert.match(app, /button\.skill-open\[data-skill\]/);
  assert.match(app, /dialog\.showModal\(\)/);
  assert.match(app, /closeButton\.addEventListener\("click", \(\) => dialog\.close\(\)\)/);
});


test("Projects are owner-scoped and existing conversations can be assigned safely", () => {
  assert.match(index, /data-view="projects"/);
  assert.match(index, /data-view-panel="projects"/);
  assert.match(index, /id="project-form"/);
  assert.match(index, /id="chat-project-select"/);
  assert.match(app, /from\("projects"\)/);
  assert.match(app, /eq\("user_id", owner\)/);
  assert.match(app, /window\.MINDCORE_PROJECTS/);
  assert.match(chat, /project_id:projectId\|\|null/);
  assert.match(chat, /select\("id,title,project_id,created_at,updated_at"\)/);
  assert.match(chat, /setSelectedId\?\.\(conversation\.project_id\|\|""/);
});

test("Projects migration enforces RLS and same-owner composite conversation links", () => {
  assert.match(projectsMigration, /ALTER TABLE public\.projects ENABLE ROW LEVEL SECURITY/);
  assert.match(projectsMigration, /CREATE POLICY projects_select_own/);
  assert.match(projectsMigration, /CREATE POLICY projects_insert_own/);
  assert.match(projectsMigration, /CREATE POLICY projects_update_own/);
  assert.match(projectsMigration, /CREATE POLICY projects_delete_own/);
  assert.match(projectsMigration, /FOREIGN KEY \(project_id, user_id\)/);
  assert.match(projectsMigration, /REFERENCES public\.projects \(id, user_id\)/);
  assert.match(projectsMigration, /ON DELETE SET NULL \(project_id\)/);
});

test("Project workspace styling remains responsive and reduced-motion friendly", () => {
  assert.match(styles, /\.projects-layout/);
  assert.match(styles, /\.project-card/);
  assert.match(styles, /@media\(max-width:760px\)/);
  assert.match(styles, /prefers-reduced-motion:reduce/);
});


test("3D Studio exposes an authenticated text-to-3D workflow and persistent task history", () => {
  assert.match(index, /id="three-d-inspect-button"/);
  assert.match(index, /id="three-d-generate-button"/);
  assert.match(index, /id="three-d-endpoint"/);
  assert.match(index, /id="three-d-task-history"/);
  assert.match(index, /id="three-d-result-viewer"/);
  assert.match(threeDStudio, /functions\.invoke\("three-d-gateway"/);
  assert.match(threeDStudio, /action:"generate"/);
  assert.match(threeDStudio, /action:"status"/);
  assert.match(threeDStudio, /from\("three_d_tasks"\)/);
  assert.match(threeDStudio, /MINDCORE_PROJECTS/);
});

test("3D gateway keeps HF credentials server-side and blocks unsupported provider generation", () => {
  assert.match(threeDGateway, /Deno\.env\.get\("HF_TOKEN"\)/);
  assert.match(threeDGateway, /X-HF-Authorization/);
  assert.match(threeDGateway, /gradio_api\/info/);
  assert.match(threeDGateway, /generationAvailable:false/);
  assert.match(threeDGateway, /generation_not_enabled_by_space/);
  assert.doesNotMatch(threeDGateway, /gradio_api\/queue\/join/);
  assert.doesNotMatch(threeDStudio, /HF_TOKEN|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_SECRET_KEYS/);
});

test("3D task schema and shared quota lock remain private and globally bounded", () => {
  assert.match(threeDTasksMigration, /ALTER TABLE public\.three_d_tasks ENABLE ROW LEVEL SECURITY/);
  assert.match(threeDTasksMigration, /CREATE POLICY three_d_tasks_select_own/);
  assert.match(threeDTasksMigration, /FOREIGN KEY \(project_id, user_id\)/);
  assert.match(threeDTasksMigration, /FOREIGN KEY \(result_file_id, user_id\)/);
  assert.match(threeDQuotaMigration, /three_d_quota_lock/);
  assert.match(threeDQuotaMigration, /claim_three_d_quota/);
  assert.match(threeDQuotaMigration, /interval '24 hours'/);
  assert.match(threeDQuotaMigration, /REVOKE ALL ON FUNCTION public\.claim_three_d_quota\(uuid\) FROM PUBLIC, anon, authenticated/);
  assert.match(threeDQuotaMigration, /GRANT EXECUTE ON FUNCTION public\.claim_three_d_quota\(uuid\) TO service_role/);
});


test("3D Studio cannot spend quota until the live Space explicitly enables generation", () => {
  assert.match(threeDGateway, /generationAvailable:false/);
  assert.match(threeDGateway, /generation_not_enabled_by_space/);
  assert.match(threeDStudio, /generationAvailable !== true/);
  assert.match(threeDStudio, /Generación no habilitada/);
  assert.match(index, /Texto a 3D · No habilitado por el Space/);
  assert.match(index, /Inspección solamente · texto no inicializado/);
});


test("3D task mutations are reserved for the trusted Edge Function", () => {
  assert.match(threeDTaskPermissionsMigration, /REVOKE INSERT, UPDATE, DELETE ON TABLE public\.three_d_tasks FROM authenticated/);
  assert.match(threeDTaskPermissionsMigration, /GRANT SELECT ON TABLE public\.three_d_tasks TO authenticated/);
  assert.match(threeDTaskPermissionsMigration, /DROP POLICY IF EXISTS three_d_tasks_insert_own/);
  assert.match(threeDTaskPermissionsMigration, /DROP POLICY IF EXISTS three_d_tasks_update_own/);
  assert.match(threeDTaskPermissionsMigration, /DROP POLICY IF EXISTS three_d_tasks_delete_own/);
  assert.match(threeDGateway, /generation_not_enabled_by_space/);
});

test("3D inspection reports the provider limitation without enabling generation", () => {
  assert.match(threeDGateway, /generationAvailable:false/);
  assert.match(threeDGateway, /generationBlockReason/);
  assert.match(threeDStudio, /generationAvailable !== true/);
  assert.match(threeDStudio, /Generación no habilitada/);
  assert.match(index, /Texto a 3D · No habilitado por el Space/);
  assert.match(index, /Inspección solamente · texto no inicializado/);
});


test("3D documentation never claims generation is enabled by the current Hunyuan Space", async () => {
  const studioDocs = await readFile(new URL("../docs/3D_STUDIO.md", import.meta.url), "utf8");
  const progressDocs = await readFile(new URL("../docs/PROGRESS.md", import.meta.url), "utf8");
  assert.match(studioDocs, /La generación está bloqueada intencionalmente/);
  assert.match(studioDocs, /no inicializa el componente de texto a 3D/);
  assert.match(progressDocs, /la generación está bloqueada/);
  assert.match(threeDGateway, /generation_not_enabled_by_space/);
  assert.doesNotMatch(threeDGateway, /gradio_api\/queue\/join/);
});
