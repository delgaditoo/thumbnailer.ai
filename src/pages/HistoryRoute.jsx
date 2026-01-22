import { useEffect } from "react";
import { FiClock } from "react-icons/fi";
import { Navigate, useNavigate } from "react-router-dom";
import { useAppState } from "../state/AppState";

export default function HistoryRoute() {
  const s = useAppState();
  const navigate = useNavigate();

  useEffect(() => {
    if (s.session) s.loadHistory();
  }, [s.session, s.user?.id]);

  if (!s.session) return <Navigate to="/login" replace />;

  return (
    <div className="app history-app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
        <div className="header-actions">
          <button className="icon-btn" onClick={() => navigate("/app")} aria-label="Back to app">
            <FiClock />
          </button>
          <button className="generate-btn signout-btn" onClick={s.handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className="structure-box history-structure">
        <div className="history-header">
          <h2>History</h2>
          <div className="history-actions">
            {s.isAdmin && <span className="admin-badge">Admin access</span>}
            <button className="ghost-btn" onClick={s.loadHistory} disabled={s.historyLoading}>
              {s.historyLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        {s.historyError && <div className="status error">{s.historyError}</div>}
        {s.historyLoading && !s.historyItems.length && (
          <div className="status">Loading history...</div>
        )}
        {!s.historyLoading && !s.historyItems.length && !s.historyError && (
          <div className="status">No variations yet.</div>
        )}
        <div className="history-grid">
          {s.historyItems.map((item) => (
            <div className="history-card" key={item.id}>
              <div className="history-image">
                <img src={item.imageUrl} alt={item.prompt || "Generated variation"} />
              </div>
              <div className="history-meta">
                <div className="history-prompt">{item.prompt || "Untitled prompt"}</div>
                <div className="history-date">
                  {item.created_at ? new Date(item.created_at).toLocaleString() : "Unknown date"}
                </div>
                {s.isAdmin && <div className="history-user">User: {item.user_id}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
