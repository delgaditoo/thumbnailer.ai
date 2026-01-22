import { useEffect } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAppState } from "../state/AppState";
import { supabase } from "../supabaseClient";

function AuthShell({ children }) {
  return (
    <div className="app auth-app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
      </header>
      <div className="auth-card">{children}</div>
    </div>
  );
}

function AuthTabs({ active, onReset }) {
  return (
    <div className="auth-tabs">
      {active === "login" ? (
        <button className="auth-tab active" type="button" onClick={onReset}>
          Log In
        </button>
      ) : (
        <Link className="auth-tab" to="/login" onClick={onReset}>
          Log In
        </Link>
      )}
      {active === "signup" ? (
        <button className="auth-tab active" type="button" onClick={onReset}>
          Sign Up
        </button>
      ) : (
        <Link className="auth-tab" to="/signup" onClick={onReset}>
          Sign Up
        </Link>
      )}
    </div>
  );
}

export function LoginPage() {
  const s = useAppState();

  if (s.session) return <Navigate to="/app" replace />;

  return (
    <AuthShell>
      <AuthTabs active="login" onReset={() => s.setAuthMessage("")} />
      <form className="auth-form" onSubmit={s.handleLogin}>
        <h2>Welcome back</h2>
        <p>Sign in to generate new variations!</p>

        <button
          className="oauth-btn"
          type="button"
          onClick={s.handleGoogleAuth}
          disabled={s.authLoading}
        >
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <input
          type="email"
          placeholder="Email"
          value={s.authEmail}
          onChange={(e) => s.setAuthEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={s.authPassword}
          onChange={(e) => s.setAuthPassword(e.target.value)}
          required
        />

        <button className="generate-btn auth-btn" type="submit" disabled={s.authLoading}>
          {s.authLoading ? "Signing in..." : "Log In"}
        </button>

        <div className="auth-links">
          <Link to="/forgot" onClick={() => s.setAuthMessage("")}>
            Forgot password?
          </Link>
        </div>

        {s.authMessage && <div className="auth-message">{s.authMessage}</div>}
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const s = useAppState();

  if (s.session) return <Navigate to="/app" replace />;

  return (
    <AuthShell>
      <AuthTabs active="signup" onReset={() => s.setAuthMessage("")} />
      <form className="auth-form" onSubmit={s.handleSignup}>
        <h2>Create your account</h2>
        <p>Start creating AI thumbnail variations!</p>

        <button
          className="oauth-btn"
          type="button"
          onClick={s.handleGoogleAuth}
          disabled={s.authLoading}
        >
          Continue with Google
        </button>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <input
          type="email"
          placeholder="Email"
          value={s.authEmail}
          onChange={(e) => s.setAuthEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={s.authPassword}
          onChange={(e) => s.setAuthPassword(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Confirm password"
          value={s.authConfirm}
          onChange={(e) => s.setAuthConfirm(e.target.value)}
          required
        />

        <button className="generate-btn auth-btn" type="submit" disabled={s.authLoading}>
          {s.authLoading ? "Creating..." : "Sign Up"}
        </button>

        {s.authMessage && <div className="auth-message">{s.authMessage}</div>}
      </form>
    </AuthShell>
  );
}

export function ForgotPage() {
  const s = useAppState();

  if (s.session) return <Navigate to="/app" replace />;

  return (
    <AuthShell>
      <form className="auth-form" onSubmit={s.handleForgotPassword}>
        <h2>Reset password</h2>
        <p>We’ll email you a reset link!</p>

        <input
          type="email"
          placeholder="Email"
          value={s.authEmail}
          onChange={(e) => s.setAuthEmail(e.target.value)}
          required
        />

        <button className="generate-btn auth-btn" type="submit" disabled={s.authLoading}>
          {s.authLoading ? "Sending..." : "Send reset email"}
        </button>

        <div className="auth-links">
          <Link to="/login" onClick={() => s.setAuthMessage("")}>
            Back to login
          </Link>
        </div>

        {s.authMessage && <div className="auth-message">{s.authMessage}</div>}
      </form>
    </AuthShell>
  );
}

export function AuthCallback() {
  const navigate = useNavigate();

  useEffect(() => {
    let isActive = true;
    const finalize = async () => {
      await supabase.auth.getSession();
      if (isActive) navigate("/app", { replace: true });
    };
    finalize();
    return () => {
      isActive = false;
    };
  }, [navigate]);

  return (
    <AuthShell>
      <div className="status">Finishing sign-in...</div>
    </AuthShell>
  );
}
