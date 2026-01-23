import { useEffect, useMemo, useState } from "react";

export function useVersionsState() {
  const initial = (() => {
    if (typeof window === "undefined") {
      return {
        images: ["", "", ""],
        names: ["Original", "Variant 1", "Variant 2"],
        selected: 0,
      };
    }
    try {
      const rawImages = localStorage.getItem("thumbnail_version_images");
      const rawNames = localStorage.getItem("thumbnail_version_names");
      const rawSelected = localStorage.getItem("thumbnail_selected_version");
      const images = rawImages ? JSON.parse(rawImages) : null;
      const names = rawNames ? JSON.parse(rawNames) : null;
      const selected = rawSelected ? Number(rawSelected) : 0;
      if (Array.isArray(images) && Array.isArray(names) && names.length === images.length) {
        return {
          images,
          names,
          selected: Number.isFinite(selected) ? Math.max(0, selected) : 0,
        };
      }
    } catch {
      // ignore storage errors
    }
    const initialImage = localStorage.getItem("thumbnail_uploaded_src") || "";
    return {
      images: initialImage ? [initialImage, "", ""] : ["", "", ""],
      names: ["Original", "Variant 1", "Variant 2"],
      selected: 0,
    };
  })();

  const [versionImages, setVersionImages] = useState(initial.images);
  const [versionNames, setVersionNames] = useState(initial.names);
  const [selectedVersion, setSelectedVersion] = useState(initial.selected);

  const mainImage = useMemo(
    () => versionImages[selectedVersion],
    [versionImages, selectedVersion]
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem("thumbnail_version_images", JSON.stringify(versionImages));
      localStorage.setItem("thumbnail_version_names", JSON.stringify(versionNames));
      localStorage.setItem("thumbnail_selected_version", String(selectedVersion));
    } catch {
      // ignore storage failures
    }
  }, [versionImages, versionNames, selectedVersion]);

  return {
    versionImages,
    setVersionImages,
    versionNames,
    setVersionNames,
    selectedVersion,
    setSelectedVersion,
    mainImage,
  };
}
