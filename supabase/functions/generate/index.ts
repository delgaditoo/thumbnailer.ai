import { createClient } from "@supabase/supabase-js";

/* -------------------- CORS -------------------- */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/* -------------------- Helpers -------------------- */
function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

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

/* -------------------- Handler -------------------- */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json(405, { error: "Method not allowed" });
  }

  /* -------- ENV -------- */
  const GEMINI_API_KEY = Deno.env.get("API_KEY");
  const SERVICE_ROLE_KEY = Deno.env.get("SERVICE_ROLE_KEY");
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL");

  if (!GEMINI_API_KEY) return json(500, { error: "Missing API_KEY" });
  if (!SERVICE_ROLE_KEY) return json(500, { error: "Missing SERVICE_ROLE_KEY" });
  if (!SUPABASE_URL) return json(500, { error: "Missing SUPABASE_URL" });

  /* -------- Auth -------- */
  const authHeader = req.headers.get("Authorization") ?? "";
  const accessToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : "";

  if (!accessToken) {
    return json(401, { error: "Missing bearer token" });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });

  const { data: userRes, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userRes?.user) {
    return json(401, { error: "Invalid session" });
  }

  const userId = userRes.user.id;

  /* -------- Body -------- */
  let body: { prompt: string; imageDataUrl: string };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "Invalid JSON body" });
  }

  const prompt = body.prompt?.trim();
  const imageDataUrl = body.imageDataUrl?.trim();

  if (!prompt) return json(400, { error: "prompt required" });
  if (!imageDataUrl?.startsWith("data:")) {
    return json(400, { error: "imageDataUrl must be data URL" });
  }

  /* -------- Token consume -------- */
  const { data: tokData, error: tokErr } = await supabase.rpc("consume_token");

  if (tokErr) {
    if (tokErr.message?.includes("NO_TOKENS")) {
      return json(402, { error: "Out of tokens" });
    }
    return json(500, { error: "Token consume failed", details: tokErr.message });
  }

  const isAdmin = tokData?.[0]?.is_admin ?? false;
  const tokensLeft = tokData?.[0]?.tokens_left ?? null;

  /* -------- Gemini -------- */
  const mimeType = getMimeTypeFromDataUrl(imageDataUrl);
  const base64 = getBase64FromDataUrl(imageDataUrl);

  const geminiBody = {
    contents: [
      {
        parts: [
          { text: prompt },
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

  const geminiJson = await geminiRes.json();

  interface GeminiPart {
    inlineData?: {
      data: string;
      mimeType?: string;
    };
    text?: string;
  }

  const parts: GeminiPart[] = geminiJson?.candidates?.[0]?.content?.parts ?? [];
  const imgPart = parts.find((p: GeminiPart) => p.inlineData?.data);

  if (!imgPart) {
    return json(502, { error: "No image returned from Gemini" });
  }

  const outB64 = imgPart.inlineData!.data;
  const outType = imgPart.inlineData!.mimeType ?? "image/png";

  /* -------- Upload -------- */
  const bytes = b64ToBytes(outB64);
  const ext = outType.includes("jpeg") ? "jpg" : "png";
  const filePath = `${userId}/result/${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from("thumbnails")
    .upload(filePath, bytes, {
      contentType: outType,
      upsert: false,
    });

  if (uploadErr) {
    return json(500, { error: "Upload failed", details: uploadErr.message });
  }

  await supabase.from("generations").insert({
    user_id: userId,
    prompt,
    result_image_path: filePath,
  });

  const { data: signed } = await supabase.storage
    .from("thumbnails")
    .createSignedUrl(filePath, 60 * 60 * 24);

  return json(200, {
    imageUrl: signed?.signedUrl,
    tokensLeft: isAdmin ? 999999 : tokensLeft,
    path: filePath,
  });
});
