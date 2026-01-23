import { Link, Navigate } from "react-router-dom";
import { useAppState } from "../../state/AppStateContext";
import AuthShell from "./AuthShell";

export default function ForgotPage() {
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
