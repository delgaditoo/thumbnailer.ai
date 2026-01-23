import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const ADMIN_EMAIL = Deno.env.get("ADMIN_EMAIL") || "";

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return json(500, { error: "Missing Supabase env vars" });
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const accessToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!accessToken) {
    return json(401, { error: "Missing bearer token" });
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: userRes, error: userErr } = await adminClient.auth.getUser(accessToken);
  if (userErr || !userRes?.user) {
    return json(401, { error: "Invalid session" });
  }

  const user = userRes.user;
  const isAdmin =
    ADMIN_EMAIL && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const buildQuery = (selectCols: string) => {
    let q = adminClient
      .from("generations")
      .select(selectCols)
      .order("created_at", { ascending: false });
    if (!isAdmin) q = q.eq("user_id", user.id);
    return q;
  };

  let { data, error } = await buildQuery(
    "id, user_id, prompt, result_image_path, created_at, title, variant_title",
  );

  if (error && error.message?.includes('column "title"')) {
    ({ data, error } = await buildQuery(
      "id, user_id, prompt, result_image_path, created_at, variant_title",
    ));
  }

  if (error && error.message?.includes('column "variant_title"')) {
    ({ data, error } = await buildQuery(
      "id, user_id, prompt, result_image_path, created_at, title",
    ));
  }

  if (error && (error.message?.includes('column \"title\"') || error.message?.includes('column \"variant_title\"'))) {
    ({ data, error } = await buildQuery(
      "id, user_id, prompt, result_image_path, created_at",
    ));
  }

  if (error) {
    return json(500, { error: "History query failed", details: error.message });
  }

  type GenerationRow = {
    id: string;
    user_id: string;
    prompt: string | null;
    result_image_path: string | null;
    created_at: string | null;
    title?: string | null;
    variant_title?: string | null;
  };

  const signedResults = await Promise.all(
    (data as GenerationRow[] | null || []).map(async (row) => {
      if (!row?.result_image_path) return null;
      const { data: signed, error: signErr } = await adminClient.storage
        .from("thumbnails")
        .createSignedUrl(row.result_image_path, 60 * 60);
      if (signErr || !signed?.signedUrl) return null;
      return { ...row, imageUrl: signed.signedUrl };
    }),
  );

  return json(200, { items: signedResults.filter(Boolean) });
});
