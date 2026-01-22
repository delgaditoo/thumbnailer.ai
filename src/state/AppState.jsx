import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { supabase } from "../supabaseClient";

const AppStateContext = createContext(null);

const FUNCTION_URL = import.meta.env.VITE_FUNCTION_GENERATE_URL;
const ADMIN_EMAIL = "max.roesel.delgado@gmail.com";

export function AppStateProvider({ children }) {
  const [uploadedImageSrc, setUploadedImageSrc] = useState("");
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [session, setSession] = useState(null);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirm, setAuthConfirm] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const [versionImages, setVersionImages] = useState(["", "", ""]);
  const [versionNames, setVersionNames] = useState(["Original", "Variant 1", "Variant 2"]);
  const [selectedVersion, setSelectedVersion] = useState(0);

  const mainBoxRef = useRef(null);
  const [versionsHeight, setVersionsHeight] = useState(null);
  const [tokensRemaining, setTokensRemaining] = useState(null);

  const mainImage = versionImages[selectedVersion];
  const user = session?.user || null;
  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL;

  const hasTokens = isAdmin ? true : Number(tokensRemaining) > 0;
  const canGenerate = useMemo(() => {
    return (
      Boolean(uploadedImageSrc) &&
      Boolean(prompt.trim()) &&
      !isLoading &&
      Boolean(session) &&
      hasTokens
    );
  }, [uploadedImageSrc, prompt, isLoading, session, hasTokens]);

  // Session tracking
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session ?? null);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => data?.subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setTokensRemaining(null);
      return;
    }
    if (isAdmin) {
      setTokensRemaining(null);
      return;
    }
    const key = `thumbnail_tokens_${user.id || user.email || "anon"}`;
    const raw = localStorage.getItem(key);
    if (raw === null) {
      localStorage.setItem(key, "10");
      setTokensRemaining(10);
      return;
    }
    const stored = Number(raw);
    if (!Number.isFinite(stored)) {
      localStorage.setItem(key, "10");
      setTokensRemaining(10);
      return;
    }
    setTokensRemaining(Math.max(0, Math.floor(stored)));
  }, [user?.id, user?.email, isAdmin]);

  // Versions box height sync
  useLayoutEffect(() => {
    let observer;
    let rafId;
    let updateHeight;

    const setup = () => {
      const node = mainBoxRef.current;
      if (!node) {
        rafId = window.requestAnimationFrame(setup);
        return;
      }

      updateHeight = () => {
        if (window.innerWidth <= 900) {
          setVersionsHeight(null);
          return;
        }
        const rect = node.getBoundingClientRect();
        if (rect?.height) setVersionsHeight(Math.round(rect.height));
      };

      updateHeight();
      observer = new ResizeObserver(updateHeight);
      observer.observe(node);
      window.addEventListener("resize", updateHeight);
    };

    setup();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      if (updateHeight) window.removeEventListener("resize", updateHeight);
    };
  }, []);

  // ---------- AUTH ACTIONS ----------
  async function handleLogin(e) {
    e?.preventDefault?.();
    setAuthMessage("");
    setAuthLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: authEmail.trim(),
      password: authPassword,
    });
    if (error) setAuthMessage(error.message);
    setAuthLoading(false);
  }

  async function handleGoogleAuth() {
    setAuthMessage("");
    // Keep auth callback on current origin to avoid Vercel redirects.
    const redirectTo = `${window.location.origin}/auth/callback`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (error) setAuthMessage(error.message);
  }

  async function handleSignup(e) {
    e?.preventDefault?.();
    setAuthMessage("");
    if (authPassword !== authConfirm) {
      setAuthMessage("Passwords do not match.");
      return;
    }
    if (authPassword.trim().length < 6) {
      setAuthMessage("Password too short.");
      return;
    }
    setAuthLoading(true);

    const { error } = await supabase.auth.signUp({
      email: authEmail.trim(),
      password: authPassword,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) {
      const msg = String(error.message || "");
      if (msg.toLowerCase().includes("password") && msg.toLowerCase().includes("short")) {
        setAuthMessage("Password too short.");
      } else {
        setAuthMessage(error.message);
      }
    }
    else setAuthMessage("Check your email to confirm your account.");
    setAuthLoading(false);
  }

  async function handleForgotPassword(e) {
    e?.preventDefault?.();
    setAuthMessage("");
    setAuthLoading(true);

    const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
      redirectTo: `${window.location.origin}/auth/callback`,
    });

    if (error) setAuthMessage(error.message);
    else setAuthMessage("Password reset email sent.");
    setAuthLoading(false);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
  }

  // ---------- HISTORY ----------
  async function loadHistory() {
    if (!user) return;
    setHistoryLoading(true);
    setHistoryError("");

    try {
      let query = supabase
        .from("generations")
        .select("id, user_id, prompt, result_image_path, created_at")
        .order("created_at", { ascending: false });

      if (!isAdmin) query = query.eq("user_id", user.id);

      const { data, error } = await query;
      if (error) throw error;

      const signedResults = await Promise.all(
        (data || []).map(async (row) => {
          if (!row.result_image_path) return null;
          const { data: signed, error: signErr } = await supabase.storage
            .from("thumbnails")
            .createSignedUrl(row.result_image_path, 60 * 60);
          if (signErr || !signed?.signedUrl) return null;
          return { ...row, imageUrl: signed.signedUrl };
        })
      );

      setHistoryItems(signedResults.filter(Boolean));
    } catch (err) {
      setHistoryError(err?.message || "Failed to load history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  // ---------- IMAGE / GENERATION ----------
  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || "");
      setUploadedImageSrc(src);
      setVersionImages([src, "", ""]);
      setVersionNames(["Original", "Variant 1", "Variant 2"]);
      setSelectedVersion(0);
      setStatus("Original uploaded.");
    };
    reader.readAsDataURL(file);
  }

  function toTitleCase(text) {
    return String(text || "")
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function extractKeywords(p) {
    const stopwords = new Set([
      "the","a","an","and","or","of","with","without","in","on","for","to","from","by","at",
      "is","are","be","make","create","add","more","less","very","this","that","these","those",
      "thumbnail","youtube","image","photo","picture",
    ]);
    const words = String(p || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((word) => word && !stopwords.has(word));
    return words.slice(0, 3);
  }

  function generateSmartName(p, existingNames) {
    const keywords = extractKeywords(p);
    const existing = new Set(existingNames.filter(Boolean).map((name) => name.toLowerCase()));
    const base = keywords.length ? toTitleCase(keywords.join(" ")) : "Creative Variant";

    const styleHints = [];
    const lowerPrompt = String(p || "").toLowerCase();
    if (lowerPrompt.includes("blue")) styleHints.push("Blue");
    if (lowerPrompt.includes("red")) styleHints.push("Red");
    if (lowerPrompt.includes("green")) styleHints.push("Green");
    if (lowerPrompt.includes("yellow") || lowerPrompt.includes("gold")) styleHints.push("Golden");
    if (lowerPrompt.includes("neon")) styleHints.push("Neon");
    if (lowerPrompt.includes("dark")) styleHints.push("Moody");
    if (lowerPrompt.includes("bright") || lowerPrompt.includes("vibrant")) styleHints.push("Vivid");
    if (lowerPrompt.includes("soft")) styleHints.push("Soft");
    if (lowerPrompt.includes("bold")) styleHints.push("Bold");
    if (lowerPrompt.includes("glow")) styleHints.push("Glow");

    const candidates = [
      base,
      keywords.length > 1 ? toTitleCase([...keywords].reverse().join(" ")) : "",
      styleHints.length ? toTitleCase(`${styleHints[0]} ${base}`) : "",
      styleHints.length ? toTitleCase(`${base} ${styleHints[0]}`) : "",
    ].filter(Boolean);

    for (const candidate of candidates) {
      if (!existing.has(candidate.toLowerCase())) return candidate;
    }

    return toTitleCase(`${base} Concept`);
  }

  function downloadImage(src, name) {
    const link = document.createElement("a");
    link.download = `${String(name).replace(/[^a-z0-9]/gi, "_")}_${Date.now()}.png`;
    link.href = src;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  async function fetchAsDataUrl(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Failed to fetch generated image.");
    const blob = await res.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read generated image."));
      reader.readAsDataURL(blob);
    });
  }

  function ensureAspect16x9(dataUrl) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 1280;
        canvas.height = 720;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
        const drawWidth = Math.round(img.width * scale);
        const drawHeight = Math.round(img.height * scale);
        const dx = Math.round((canvas.width - drawWidth) / 2);
        const dy = Math.round((canvas.height - drawHeight) / 2);
        ctx.drawImage(img, dx, dy, drawWidth, drawHeight);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  }

  function pickNextSlot(images) {
    const emptyIndex = images.findIndex((src, index) => index > 0 && !src);
    return emptyIndex === -1 ? images.length : emptyIndex;
  }

  async function callGenerateFunction(imageDataUrl, userPrompt) {
    if (!FUNCTION_URL) throw new Error("Missing generate function URL.");
    const accessToken = session?.access_token;
    if (!accessToken) throw new Error("You must be signed in.");

    const res = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({ prompt: userPrompt, imageDataUrl }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error || "Generation failed.");

    return data?.imageUrl;
  }

  async function handleGenerate() {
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
      const generatedUrl = await callGenerateFunction(source, prompt.trim());
      if (!generatedUrl) throw new Error("No image returned from generate.");
      const generatedDataUrl = await fetchAsDataUrl(generatedUrl);
      const normalizedImage = await ensureAspect16x9(generatedDataUrl);

      const newImages = [...versionImages];
      if (nextSlot === newImages.length) newImages.push("");
      newImages[nextSlot] = normalizedImage;

      const newNames = [...versionNames];
      if (nextSlot === newNames.length) newNames.push("");
      newNames[nextSlot] = generateSmartName(prompt, newNames);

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
  }

  const value = {
    // session/user
    session,
    user,
    isAdmin,

    // auth form state
    authEmail, setAuthEmail,
    authPassword, setAuthPassword,
    authConfirm, setAuthConfirm,
    authMessage, setAuthMessage,
    authLoading, setAuthLoading,

    // auth actions
    handleLogin,
    handleSignup,
    handleGoogleAuth,
    handleForgotPassword,
    handleSignOut,

    // app/generation state
    uploadedImageSrc,
    prompt, setPrompt,
    status,
    isLoading,
    canGenerate,
    tokensRemaining,

    versionImages,
    versionNames,
    selectedVersion, setSelectedVersion,
    mainImage,
    mainBoxRef,
    versionsHeight,

    // app actions
    handleFileChange,
    handleGenerate,
    downloadImage,

    // history
    historyItems,
    historyLoading,
    historyError,
    loadHistory,
    setHistoryItems,
  };

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
