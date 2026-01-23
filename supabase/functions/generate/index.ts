import { createClient } from "@supabase/supabase-js";

/* ==================== CORS ==================== */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

/* ==================== HELPERS ==================== */
function getMimeTypeFromDataUrl(dataUrl: string) {
  return dataUrl.match(/^data:(.*?);base64,/)?.[1] ?? "image/png";
}

function getBase64FromDataUrl(dataUrl: string) {
  return dataUrl.split("base64,")[1]?.replace(/\s/g, "") ?? "";
}

function b64ToBytes(b64: string) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function cleanTitle(raw?: string) {
  const text = String(raw || "")
    .replace(/^title[:\\s-]*/i, "")
    .replace(/["'`]/g, "")
    .replace(/\\s+/g, " ")
    .trim();
  if (!text) return "";
  const words = text.split(" ").slice(0, 4).join(" ");
  return words || "";
}

/* ==================== HANDLER ==================== */
Deno.serve(async (req: Request) => {
  /* ---- Preflight ---- */
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  /* ---- ENV ---- */
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
  const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const GEMINI_API_KEY =
    Deno.env.get("GEMINI_API_KEY") ?? Deno.env.get("API_KEY");

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
    return json(500, { error: "Missing Supabase env vars" });
  }
  if (!GEMINI_API_KEY) {
    return json(500, { error: "Missing GEMINI_API_KEY" });
  }

  /* ---- AUTH HEADER ---- */
  const authHeader = req.headers.get("Authorization") ?? "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : "";

  if (!accessToken) {
    return json(401, { error: "Missing bearer token" });
  }

  /* ==================== CLIENTS ==================== */
  // 1) USER client (anon + bearer) → Auth & RPC (auth.uid())
  const userClient = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    },
  );

  // 2) ADMIN client (service role) → Storage & inserts
  const adminClient = createClient(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
  );

  /* ---- Validate user ---- */
  const { data: userRes, error: userErr } =
    await userClient.auth.getUser();

  if (userErr || !userRes?.user) {
    return json(401, { error: "Invalid session" });
  }

  const userId = userRes.user.id;

  /* ---- BODY ---- */
  let body: { prompt: string; imageDataUrl: string; title?: string };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON body" });
  }

  const prompt = body.prompt?.trim();
  const imageDataUrl = body.imageDataUrl?.trim();
  const title = body.title?.trim();

  if (!prompt) return json(400, { error: "prompt required" });
  if (!imageDataUrl?.startsWith("data:")) {
    return json(400, { error: "imageDataUrl must be data URL" });
  }

  /* ---- TOKEN CONSUME (USER CONTEXT!) ---- */
  const { data: tokData, error: tokErr } =
    await userClient.rpc("consume_token");

  if (tokErr) {
    if (tokErr.message?.includes("NO_TOKENS")) {
      return json(402, { error: "Out of tokens" });
    }
    // Non-fatal: allow generation to proceed if token RPC is missing/misconfigured.
    console.log("Token consume failed:", tokErr.message);
  }

  const isAdmin = tokData?.[0]?.is_admin ?? false;
  const tokensLeft = tokData?.[0]?.tokens_left ?? null;

  /* ==================== GEMINI ==================== */
  const mimeType = getMimeTypeFromDataUrl(imageDataUrl);
  const base64 = getBase64FromDataUrl(imageDataUrl);

  const geminiBody = {
    contents: [
      {
        parts: [
          {
            text:
              `${prompt}\\n\\n` +
              "Also provide a short 1-4 word variation title in the SAME language as the prompt. " +
              "Always include the main subject noun in the title (do not translate). " +
              "Return only the title text (no quotes, no punctuation).",
          },
          {
            inlineData: {
              mimeType,
              data: base64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
      temperature: 0.8,
    },
  };

  const geminiRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(geminiBody),
    },
  );

  if (!geminiRes.ok) {
    const text = await geminiRes.text();
    return json(502, {
      error: "Gemini API error",
      status: geminiRes.status,
      body: text.slice(0, 300),
    });
  }

  type GeminiPart = {
    text?: string;
    inlineData?: { data?: string; mimeType?: string };
  };
  type GeminiResponse = {
    candidates?: { content?: { parts?: GeminiPart[] } }[];
  };

  const geminiJson = (await geminiRes.json()) as GeminiResponse;
  const parts = geminiJson?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find((p) => p?.inlineData?.data);
  const textPart = parts.find((p) => typeof p?.text === "string");
  const aiTitle = cleanTitle(textPart?.text);

  if (!imgPart) {
    return json(502, { error: "No image returned from Gemini" });
  }

  const outB64 = imgPart.inlineData?.data;
  const outType = imgPart.inlineData?.mimeType ?? "image/png";

  /* ==================== UPLOAD ==================== */
  const bytes = b64ToBytes(outB64 ?? "");
  const ext = outType.includes("jpeg") ? "jpg" : "png";
  const filePath = `${userId}/result/${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await adminClient.storage
    .from("thumbnails")
    .upload(filePath, bytes, {
      contentType: outType,
      upsert: false,
    });

  if (uploadErr) {
    return json(500, { error: "Upload failed", details: uploadErr.message });
  }

  const resolvedTitle = aiTitle || title || undefined;
  let insertRes = await adminClient.from("generations").insert({
    user_id: userId,
    prompt,
    result_image_path: filePath,
    ...(resolvedTitle ? { title: resolvedTitle } : {}),
  });
  if (insertRes.error && resolvedTitle && insertRes.error.message?.includes('column "title"')) {
    insertRes = await adminClient.from("generations").insert({
      user_id: userId,
      prompt,
      result_image_path: filePath,
      ...(resolvedTitle ? { variant_title: resolvedTitle } : {}),
    });
  }

  if (insertRes.error) {
    return json(500, { error: "Insert failed", details: insertRes.error.message });
  }

  const { data: signed } = await adminClient.storage
    .from("thumbnails")
    .createSignedUrl(filePath, 60 * 60 * 24);

  return json(200, {
    imageUrl: signed?.signedUrl,
    tokensLeft: isAdmin ? 999999 : tokensLeft,
    path: filePath,
    title: aiTitle || title || null,
  });
});
