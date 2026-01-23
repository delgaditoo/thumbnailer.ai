import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import AuthShell from "./AuthShell";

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
    <AuthShell>
      <div className="status">Finishing sign-in...</div>
    </AuthShell>
  );
}
