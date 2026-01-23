export function toTitleCase(text) {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function extractKeywords(p) {
  const stop = new Set([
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
    // German
    "der",
    "die",
    "das",
    "ein",
    "eine",
    "einen",
    "einem",
    "einer",
    "und",
    "oder",
    "mit",
    "ohne",
    "im",
    "am",
    "auf",
    "für",
    "von",
    "bei",
    "ist",
    "sind",
    "sei",
    "mach",
    "mache",
    "machst",
    "gib",
    "ihm",
    "ihr",
    "bitte",
    // Spanish (common)
    "el",
    "la",
    "los",
    "las",
    "un",
    "una",
    "y",
    "o",
    "con",
    "sin",
    "para",
    "de",
    "en",
    "por",
    "es",
    "son",
  ]);

  return String(p || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !stop.has(w))
    .slice(0, 3);
}

export function generateSmartName(prompt, existingNames) {
  const keywords = extractKeywords(prompt);
  const existing = new Set((existingNames || []).filter(Boolean).map((n) => n.toLowerCase()));
  let base = "Creative Variant";
  if (keywords.length === 1) {
    base = toTitleCase(keywords[0]);
  } else if (keywords.length >= 2) {
    const subject = keywords[0];
    const descriptor = keywords[keywords.length - 1];
    const extra = keywords.length > 2 ? keywords[keywords.length - 2] : "";
    const parts = [extra, descriptor, subject].filter(Boolean);
    base = toTitleCase(parts.join(" "));
  }

  const styleHints = [];
  const lower = String(prompt || "").toLowerCase();
  if (lower.includes("blue")) styleHints.push("Blue");
  if (lower.includes("red")) styleHints.push("Red");
  if (lower.includes("green")) styleHints.push("Green");
  if (lower.includes("yellow") || lower.includes("gold")) styleHints.push("Golden");
  if (lower.includes("neon")) styleHints.push("Neon");
  if (lower.includes("dark")) styleHints.push("Moody");
  if (lower.includes("bright") || lower.includes("vibrant")) styleHints.push("Vivid");
  if (lower.includes("soft")) styleHints.push("Soft");
  if (lower.includes("bold")) styleHints.push("Bold");
  if (lower.includes("glow")) styleHints.push("Glow");

  const candidates = [
    base,
    keywords.length > 1 ? toTitleCase([...keywords].reverse().join(" ")) : "",
    styleHints.length ? toTitleCase(`${styleHints[0]} ${base}`) : "",
    styleHints.length ? toTitleCase(`${base} ${styleHints[0]}`) : "",
  ].filter(Boolean);

  for (const c of candidates) {
    if (!existing.has(c.toLowerCase())) return c;
  }
  return toTitleCase(`${base} Concept`);
}
