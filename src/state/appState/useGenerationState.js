import { useCallback, useMemo, useState } from "react";
import { supabase } from "../../supabaseClient";
import { ANON_KEY, FUNCTION_URL, SUPABASE_URL } from "./constants";
import { clearSupabaseAuthStorage, getJwtPayload, isSessionForProject } from "./jwt";
import { ensureAspect16x9, fetchAsDataUrl, pickNextSlot } from "./image";
import { generateSmartName } from "./naming";

export function useGenerationState({
  session,
  user,
  isAdmin,
  tokensRemaining,
  setTokensRemaining,
  versionImages,
  setVersionImages,
  versionNames,
  setVersionNames,
  selectedVersion,
  setSelectedVersion,
  setSession,
}) {
  const [uploadedImageSrc, setUploadedImageSrc] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("thumbnail_uploaded_src") || "";
  });
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const hasTokens = isAdmin ? true : Number(tokensRemaining) > 0;

  const canGenerate = useMemo(
    () =>
      Boolean(uploadedImageSrc) &&
      Boolean(prompt.trim()) &&
      Boolean(session) &&
      !isLoading &&
      hasTokens,
    [uploadedImageSrc, prompt, session, isLoading, hasTokens]
  );

  const handleFileChange = useCallback(
    (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result || "");
        setUploadedImageSrc(src);
        try {
          localStorage.setItem("thumbnail_uploaded_src", src);
        } catch {
          // ignore storage failures
        }
        setVersionImages([src, "", ""]);
        setVersionNames(["Original", "Variant 1", "Variant 2"]);
        setSelectedVersion(0);
        setStatus("Original uploaded.");
      };
      reader.readAsDataURL(file);
    },
    [setVersionImages, setVersionNames, setSelectedVersion]
  );

  const downloadImage = useCallback((src, name) => {
    const link = document.createElement("a");
    link.download = `${String(name).replace(/[^a-z0-9]/gi, "_")}_${Date.now()}.png`;
    link.href = src;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  const callGenerateFunction = useCallback(
    async (imageDataUrl, userPrompt, { debug = false } = {}) => {
      if (!FUNCTION_URL) throw new Error("Missing VITE_FUNCTION_GENERATE_URL.");
      if (!ANON_KEY) throw new Error("Missing VITE_SUPABASE_ANON_KEY.");
      if (!SUPABASE_URL) throw new Error("Missing VITE_SUPABASE_URL.");

      const { data: s1, error: s1Err } = await supabase.auth.getSession();
      if (s1Err) throw new Error(s1Err.message || "Failed to read session.");
      const sess = s1?.session;
      if (!sess?.access_token) throw new Error("You must be signed in.");

      if (!isSessionForProject(sess)) {
        await supabase.auth.signOut();
        clearSupabaseAuthStorage();
        setSession(null);
        throw new Error("Session mismatch. Please sign in again.");
      }

      let accessToken = sess.access_token;
      const { error: uErr } = await supabase.auth.getUser();
      if (uErr) {
        const { data: ref, error: rErr } = await supabase.auth.refreshSession();
        if (rErr || !ref?.session?.access_token) {
          throw new Error("Session expired. Please sign in again.");
        }
        accessToken = ref.session.access_token;
      }

      const headers = {
        "Content-Type": "application/json",
        apikey: ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      };

      if (debug) headers["x-debug"] = "1";

      const res = await fetch(FUNCTION_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({ prompt: userPrompt, imageDataUrl }),
      });

      const text = await res.text().catch(() => "");
      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { raw: text };
      }

      if (!res.ok) {
        const details = data?.error || data?.details || data?.message || data?.raw || text || "Request failed.";
        const jwtPayload = getJwtPayload(accessToken);
        const jwtIss = jwtPayload?.iss || "unknown";
        const jwtAud = jwtPayload?.aud || "unknown";
        const jwtSub = jwtPayload?.sub || "unknown";
        let fnHost = "missing";
        try {
          fnHost = new URL(FUNCTION_URL).hostname;
        } catch {
          // ignore
        }
        throw new Error(
          `HTTP ${res.status}: ${details} | token iss=${jwtIss} aud=${jwtAud} sub=${jwtSub} | fn=${fnHost}`
        );
      }

      if (debug && data?.supabaseUrl) {
        console.log("EDGE DEBUG:", data);
      }

      return { imageUrl: data?.imageUrl, title: data?.title };
    },
    [setSession]
  );

  const handleGenerate = useCallback(async () => {
    if (!uploadedImageSrc || !prompt.trim()) {
      setStatus("Image and prompt required.");
      return;
    }
    if (!isAdmin && Number(tokensRemaining) <= 0) {
      setStatus("No tokens left. Please upgrade or contact support.");
      return;
    }

    const nextSlot = pickNextSlot(versionImages);

    setIsLoading(true);
    setStatus("Generating...");

    try {
      const source = versionImages[selectedVersion] || uploadedImageSrc;
      const fallbackName = generateSmartName(prompt, versionNames);
      const { imageUrl, title } = await callGenerateFunction(source, prompt.trim());
      if (!imageUrl) throw new Error("No imageUrl returned.");
      const generatedDataUrl = await fetchAsDataUrl(imageUrl);
      const normalizedImage = await ensureAspect16x9(generatedDataUrl);

      const newImages = [...versionImages];
      if (nextSlot === newImages.length) newImages.push("");
      newImages[nextSlot] = normalizedImage;

      const newNames = [...versionNames];
      if (nextSlot === newNames.length) newNames.push("");
      newNames[nextSlot] = title || fallbackName;

      setVersionImages(newImages);
      setVersionNames(newNames);
      setSelectedVersion(nextSlot);

      setStatus(`Generated "${newNames[nextSlot]}"!`);

      if (!isAdmin) {
        const key = `thumbnail_tokens_${user?.id || user?.email || "anon"}`;
        setTokensRemaining((prev) => {
          const next = Math.max(0, Number(prev || 0) - 1);
          localStorage.setItem(key, String(next));
          return next;
        });
      }
    } catch (err) {
      setStatus("Error: " + (err?.message || String(err)));
    } finally {
      setIsLoading(false);
    }
  }, [
    uploadedImageSrc,
    prompt,
    isAdmin,
    tokensRemaining,
    versionImages,
    selectedVersion,
    versionNames,
    user?.id,
    user?.email,
    setTokensRemaining,
    setVersionImages,
    setVersionNames,
    setSelectedVersion,
    callGenerateFunction,
  ]);

  return {
    uploadedImageSrc,
    setUploadedImageSrc,
    prompt,
    setPrompt,
    status,
    setStatus,
    isLoading,
    canGenerate,
    handleFileChange,
    handleGenerate,
    downloadImage,
  };
}
