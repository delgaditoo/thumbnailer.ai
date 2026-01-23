import { Link } from "react-router-dom";

export default function AuthTabs({ active, onReset }) {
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
