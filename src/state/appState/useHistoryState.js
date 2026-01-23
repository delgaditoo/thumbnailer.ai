import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "../../supabaseClient";

export function useHistoryState(user, { historyUrl, anonKey } = {}) {
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const requestIdRef = useRef(0);
  const loadingRef = useRef(false);
  const hasLoadedRef = useRef(false);

  const resetHistory = useCallback(() => {
    setHistoryItems([]);
    setHistoryError("");
    setHistoryLoading(false);
    loadingRef.current = false;
    hasLoadedRef.current = false;
  }, []);

  const loadHistory = useCallback(
    async ({ force = false } = {}) => {
      if (!user) {
        resetHistory();
        return;
      }

      if (!force && (loadingRef.current || hasLoadedRef.current)) {
        return;
      }

      const requestId = ++requestIdRef.current;
      loadingRef.current = true;

      setHistoryLoading(true);
      setHistoryError("");

      try {
        if (!historyUrl) throw new Error("Missing history function URL.");
        const { data: s1, error: s1Err } = await supabase.auth.getSession();
        if (s1Err) throw new Error(s1Err.message || "Failed to read session.");
        const sess = s1?.session;
        if (!sess?.access_token) throw new Error("You must be signed in.");

        const res = await fetch(historyUrl, {
          method: "POST",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
            apikey: anonKey,
            Authorization: `Bearer ${sess.access_token}`,
          },
          body: JSON.stringify({ force: true }),
        });

        const text = await res.text().catch(() => "");
        let payload = {};
        try {
          payload = text ? JSON.parse(text) : {};
        } catch {
          payload = { raw: text };
        }
        if (!res.ok) {
          const details =
            payload?.error ||
            payload?.details ||
            payload?.message ||
            payload?.raw ||
            text ||
            "Request failed.";
          throw new Error(`HTTP ${res.status}: ${details}`);
        }

        if (requestId !== requestIdRef.current) return;

        const items = payload?.items || [];
        setHistoryItems(items.filter(Boolean));
        hasLoadedRef.current = true;
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setHistoryError(err?.message || "Failed to load history.");
        hasLoadedRef.current = false;
      } finally {
        if (requestId === requestIdRef.current) {
          loadingRef.current = false;
          setHistoryLoading(false);
        }
      }
    },
    [user, historyUrl, anonKey, resetHistory]
  );

  useEffect(() => {
    if (!user) resetHistory();
  }, [user, resetHistory]);

  return {
    historyItems,
    historyLoading,
    historyError,
    loadHistory,
    setHistoryItems,
    resetHistory,
  };
}
