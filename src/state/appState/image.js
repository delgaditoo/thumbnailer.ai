export function fetchAsDataUrl(url) {
  return fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error("Failed to fetch generated image.");
      return res.blob();
    })
    .then(
      (blob) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read generated image."));
          reader.readAsDataURL(blob);
        }),
    );
}

export function ensureAspect16x9(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const drawW = Math.round(img.width * scale);
      const drawH = Math.round(img.height * scale);
      const dx = Math.round((canvas.width - drawW) / 2);
      const dy = Math.round((canvas.height - drawH) / 2);

      ctx.drawImage(img, dx, dy, drawW, drawH);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function pickNextSlot(images) {
  const idx = images.findIndex((src, i) => i > 0 && !src);
  return idx === -1 ? images.length : idx;
}
