import { useCallback, useReducer } from "react";

export function useTokensState(user, isAdmin) {
  const [_version, bump] = useReducer((v) => v + 1, 0);

  const key = !user || isAdmin ? null : `thumbnail_tokens_${user.id || user.email || "anon"}`;

  const tokensRemaining = (() => {
    if (!key) return null;
    const raw = localStorage.getItem(key);
    if (raw === null) return 10;
    const num = Number(raw);
    if (!Number.isFinite(num)) return 10;
    return Math.max(0, Math.floor(num));
  })();

  const setTokensRemaining = useCallback(
    (updater) => {
      if (!key) return;
      const raw = localStorage.getItem(key);
      let current = Number(raw);
      if (!Number.isFinite(current)) current = 10;
      const next = typeof updater === "function" ? updater(current) : updater;
      const clamped = Math.max(0, Math.floor(Number(next) || 0));
      localStorage.setItem(key, String(clamped));
      bump();
    },
    [key]
  );

  return { tokensRemaining, setTokensRemaining };
}
