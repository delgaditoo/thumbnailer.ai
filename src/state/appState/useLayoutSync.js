import { useLayoutEffect, useRef, useState } from "react";

export function useLayoutSync() {
  const mainBoxRef = useRef(null);
  const [versionsHeight, setVersionsHeight] = useState(null);

  useLayoutEffect(() => {
    let observer = null;
    let rafId = null;

    const setup = () => {
      const node = mainBoxRef.current;
      if (!node) {
        rafId = window.requestAnimationFrame(setup);
        return;
      }

      const update = () => {
        if (window.innerWidth <= 900) {
          setVersionsHeight(null);
          return;
        }
        const rect = node.getBoundingClientRect();
        if (rect?.height) {
          const next = Math.round(rect.height);
          setVersionsHeight((prev) => (prev === next ? prev : next));
        }
      };

      update();
      observer = new ResizeObserver(update);
      observer.observe(node);
      window.addEventListener("resize", update);

      return () => {
        if (observer) observer.disconnect();
        window.removeEventListener("resize", update);
      };
    };

    const cleanup = setup();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (cleanup) cleanup();
    };
  }, []);

  return { mainBoxRef, versionsHeight };
}
