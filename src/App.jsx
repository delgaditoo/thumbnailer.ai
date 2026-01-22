import { useLayoutEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import { API_KEY } from "./config";

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent";


function App() {
  const [uploadedImageSrc, setUploadedImageSrc] = useState("");
  const [prompt, setPrompt] = useState("");
  const [status, setStatus] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [versionImages, setVersionImages] = useState(["", "", ""]);
  const [versionNames, setVersionNames] = useState(["Original", "Variant 1", "Variant 2"]);
  const [selectedVersion, setSelectedVersion] = useState(0);
  const mainBoxRef = useRef(null);
  const [versionsHeight, setVersionsHeight] = useState(null);

  const mainImage = versionImages[selectedVersion];

  const canGenerate = useMemo(() => {
    return Boolean(uploadedImageSrc) && Boolean(prompt.trim()) && !isLoading;
  }, [uploadedImageSrc, prompt, isLoading]);

  useLayoutEffect(() => {
    if (!mainBoxRef.current) return undefined;
    const updateHeight = () => {
      if (window.innerWidth <= 900) {
        setVersionsHeight(null);
        return;
      }
      const rect = mainBoxRef.current.getBoundingClientRect();
      if (rect?.height) setVersionsHeight(Math.round(rect.height));
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(mainBoxRef.current);
    window.addEventListener("resize", updateHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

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
      "the",
      "a",
      "an",
      "and",
      "or",
      "of",
      "with",
      "without",
      "in",
      "on",
      "for",
      "to",
      "from",
      "by",
      "at",
      "is",
      "are",
      "be",
      "make",
      "create",
      "add",
      "more",
      "less",
      "very",
      "this",
      "that",
      "these",
      "those",
      "thumbnail",
      "youtube",
      "image",
      "photo",
      "picture",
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

    const fallbackAdjectives = [
      "Bold",
      "Crisp",
      "Clean",
      "Dynamic",
      "Vivid",
      "Moody",
      "Sharp",
      "Soft",
      "Glow",
      "Punchy",
    ];

    for (const adjective of fallbackAdjectives) {
      const candidate = toTitleCase(`${adjective} ${base}`);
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

  function getMimeTypeFromDataUrl(dataUrl) {
    return dataUrl.match(/^data:(.*?);base64,/)?.[1] || "image/png";
  }

  function getBase64FromDataUrl(dataUrl) {
    const b64 = dataUrl.split("base64,")[1] || "";
    return b64.replace(/\s/g, "");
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

  async function callNanoBanana(base64, mimeType, userPrompt) {
    const apiKey = API_KEY;

    // Google format: text first, image second.
    const contents = [{
      parts: [
        {
          text:
            userPrompt ||
            "Create variations of this YouTube thumbnail. Keep the style similar but improve colors and lighting.",
        },
        {
          inlineData: {
            mimeType: mimeType,
            data: base64
          }
        }
      ]
    }];

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: contents,
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
            temperature: 0.8
          }
        })
      }
    );

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Image API error: ${res.status} ${text.slice(0, 200)}`);
    }

    const data = await res.json();

    // Extract images (Google format).
    const images = [];
    if (data.candidates?.[0]?.content?.parts) {
      for (const part of data.candidates[0].content.parts) {
        if (part.inlineData) {
          const b64 = part.inlineData.data;
          const type = part.inlineData.mimeType || "image/png";
          images.push(`data:${type};base64,${b64}`);
        }
      }
    }

    if (!images.length) {
      throw new Error("No images returned from the image API.");
    }

    return images.slice(0, 4); // Limit to a few results for speed.
  }

  async function handleGenerate() {
    if (!uploadedImageSrc || !prompt.trim()) {
      setStatus("Image and prompt required.");
      return;
    }

    const nextSlot = pickNextSlot(versionImages);

    setIsLoading(true);
    setStatus("Generating...");

    try {
      const source = versionImages[selectedVersion] || uploadedImageSrc;
      const mimeType = getMimeTypeFromDataUrl(source);
      const base64 = getBase64FromDataUrl(source);
      
      const images = await callNanoBanana(base64, mimeType, prompt.trim());
      const normalizedImage = await ensureAspect16x9(images[0]);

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
    } catch (err) {
      setStatus("Error: " + (err?.message || String(err)));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
      </header>

      <div className="structure-box main-structure" ref={mainBoxRef}>
        <div className="image-section">
          <label className="upload-label">
            Upload Thumbnail
            <input type="file" id="imageInput" accept="image/*" onChange={handleFileChange} />
          </label>

          <div
            className="image-container"
            onClick={() => mainImage && downloadImage(mainImage, versionNames[selectedVersion])}
          >
            {mainImage ? (
              <img src={mainImage} alt="Main thumbnail" className="main-image" />
            ) : (
              <div className="image-placeholder">No image selected</div>
            )}
            {mainImage && <div className="save-icon">💾</div>}
          </div>
        </div>

        <div className="prompt-section">
          <input
            type="text"
            placeholder="Prompt for variations..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="prompt-input"
          />
          <button className="generate-btn" onClick={handleGenerate} disabled={!canGenerate}>
            {isLoading ? "Generating..." : "Generate"}
          </button>
        </div>

        <div className="status">{status}</div>
      </div>

      <div
        className="structure-box versions-structure"
        style={versionsHeight ? { height: `${versionsHeight}px` } : undefined}
      >
        <h2>Versions</h2>
        <div className="versions-list">
          {versionImages.map((src, index) => {
            const displayName =
              versionNames[index] || (index === 0 ? "Original" : `Variant ${index}`);
            return (
            <div
              key={index}
              className={`version-item ${selectedVersion === index ? "selected" : ""}`}
              onClick={() => setSelectedVersion(index)}
            >
              <div className="version-thumb-placeholder">
                {src ? <img src={src} alt={displayName} /> : <span>Empty</span>}
              </div>
              <div className="version-name">{displayName}</div>
            </div>
          );
          })}
        </div>
      </div>
    </div>
  );
}

export default App;
