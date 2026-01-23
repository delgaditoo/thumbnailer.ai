import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import { ADMIN_EMAIL } from "./constants";
import { clearSupabaseAuthStorage, isSessionForProject } from "./jwt";

export function useAuthState() {
  const [session, setSession] = useState(null);

  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirm, setAuthConfirm] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const user = session?.user || null;
  const isAdmin = (user?.email || "").toLowerCase() === ADMIN_EMAIL;

  useEffect(() => {
    let unsub = null;

    const init = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (error) {
        setSession(null);
        return;
      }

      const next = data?.session ?? null;
      if (next && !isSessionForProject(next)) {
        await supabase.auth.signOut();
        clearSupabaseAuthStorage();
        setAuthMessage("Session mismatch. Please sign in again.");
        setSession(null);
        return;
      }
      setSession(next);

      const sub = supabase.auth.onAuthStateChange(async (_evt, newSession) => {
        if (newSession && !isSessionForProject(newSession)) {
          await supabase.auth.signOut();
          clearSupabaseAuthStorage();
          setAuthMessage("Session mismatch. Please sign in again.");
          setSession(null);
          return;
        }
        setSession(newSession);
      });

      unsub = () => sub?.data?.subscription?.unsubscribe?.();
    };

    init();

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const handleLogin = useCallback(
    async (e) => {
      e?.preventDefault?.();
      setAuthMessage("");
      setAuthLoading(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });

      if (error) setAuthMessage(error.message);
      setAuthLoading(false);
    },
    [authEmail, authPassword]
  );

  const handleGoogleAuth = useCallback(async () => {
    setAuthMessage("");
    const redirectTo = `${window.location.origin}/auth/callback`;

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });

    if (error) setAuthMessage(error.message);
  }, []);

  const handleSignup = useCallback(
    async (e) => {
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

      if (error) setAuthMessage(error.message);
      else setAuthMessage("Check your email to confirm your account.");

      setAuthLoading(false);
    },
    [authEmail, authPassword, authConfirm]
  );

  const handleForgotPassword = useCallback(
    async (e) => {
      e?.preventDefault?.();
      setAuthMessage("");
      setAuthLoading(true);

      const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
        redirectTo: `${window.location.origin}/auth/callback`,
      });

      if (error) setAuthMessage(error.message);
      else setAuthMessage("Password reset email sent.");

      setAuthLoading(false);
    },
    [authEmail]
  );

  const handleSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  return {
    session,
    setSession,
    user,
    isAdmin,
    authEmail,
    setAuthEmail,
    authPassword,
    setAuthPassword,
    authConfirm,
    setAuthConfirm,
    authMessage,
    setAuthMessage,
    authLoading,
    setAuthLoading,
    handleLogin,
    handleSignup,
    handleGoogleAuth,
    handleForgotPassword,
    handleSignOut,
  };
}
