import { EXPECTED_ISS, SUPABASE_URL } from "./constants";

export function getJwtPayload(token) {
  if (!token) return null;
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(normalized));
  } catch {
    return null;
  }
}

export function isSessionForProject(session) {
  const iss = getJwtPayload(session?.access_token)?.iss;
  if (!EXPECTED_ISS || !iss) return true;
  return String(iss).startsWith(EXPECTED_ISS);
}

export function getProjectRefFromUrl(url) {
  try {
    const host = new URL(url).hostname;
    return host.split(".")[0] || "";
  } catch {
    return "";
  }
}

export function clearSupabaseAuthStorage() {
  const ref = getProjectRefFromUrl(SUPABASE_URL);
  if (!ref) return;
  localStorage.removeItem(`sb-${ref}-auth-token`);
}
