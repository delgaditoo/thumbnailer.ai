import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";

export default function AuthCallback() {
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
    <div className="app auth-app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
      </header>
      <div className="auth-card">
        <div className="status">Finishing sign-in...</div>
      </div>
    </div>
  );
}
