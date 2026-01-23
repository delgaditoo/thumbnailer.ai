import { Link, Navigate } from "react-router-dom";
import { useAppState } from "../../state/AppStateContext";
import AuthShell from "./AuthShell";
import AuthTabs from "./AuthTabs";

export default function LoginPage() {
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
