import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);

  const configuredSecret = Deno.env.get("MINDCORE_SKILLS_SYNC_SECRET");
  const suppliedSecret = req.headers.get("x-mindcore-sync-secret");
  if (!configuredSecret || !suppliedSecret || suppliedSecret !== configuredSecret) {
    return respond({ error: "Unauthorized" }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!supabaseUrl || !secretKeysRaw) {
    return respond({ error: "Supabase server configuration is missing" }, 500);
  }

  let serviceKey: string;
  try {
    const secretKeys = JSON.parse(secretKeysRaw);
    serviceKey = secretKeys.default;
    if (!serviceKey) throw new Error("default secret key missing");
  } catch {
    return respond({ error: "Supabase secret key is unavailable" }, 500);
  }

  let input: { skills?: Array<{ slug?: string; name?: string; description?: string; instructions_md?: string }> };
  try {
    input = await req.json();
  } catch {
    return respond({ error: "Invalid JSON body" }, 400);
  }

  if (!Array.isArray(input.skills) || input.skills.length < 1 || input.skills.length > 50) {
    return respond({ error: "Send between 1 and 50 Skills" }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const synced: string[] = [];

  for (const item of input.skills) {
    const slug = String(item.slug ?? "");
    const name = String(item.name ?? "").trim();
    const description = String(item.description ?? "").trim();
    const instructions = String(item.instructions_md ?? "").trim();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
        name.length < 1 || name.length > 100 ||
        description.length > 500 ||
        instructions.length < 20 || instructions.length > 30000) {
      return respond({ error: "Invalid Skill metadata or instructions", slug }, 400);
    }

    const { data: existing, error: lookupError } = await admin
      .from("skills")
      .select("id")
      .eq("slug", slug)
      .eq("origin", "builtin")
      .is("owner_id", null)
      .maybeSingle();

    if (lookupError) return respond({ error: "Could not inspect the existing catalog", slug }, 500);

    const record = {
      owner_id: null,
      slug,
      name,
      description,
      instructions_md: instructions,
      origin: "builtin",
      is_public: true,
    };

    const result = existing
      ? await admin.from("skills").update(record).eq("id", existing.id)
      : await admin.from("skills").insert(record);

    if (result.error) return respond({ error: "Could not synchronize catalog Skill", slug }, 500);
    synced.push(slug);
  }

  return respond({ success: true, synced, count: synced.length });
});
