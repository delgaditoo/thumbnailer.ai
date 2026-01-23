import { useEffect, useState } from "react";
import { FiUploadCloud } from "react-icons/fi";
import { GiDiamonds } from "react-icons/gi";
import { Navigate, useNavigate } from "react-router-dom";
import { useAppState } from "../../state/AppStateContext";
import { generateSmartName } from "../../state/appState/naming";

export default function HistoryRoute() {
  const {
    session,
    user,
    isAdmin,
    tokensRemaining,
    handleSignOut,
    historyItems,
    historyLoading,
    historyError,
    loadHistory,
    downloadImage,
  } = useAppState();
  const navigate = useNavigate();
  const [selectedItem, setSelectedItem] = useState(null);

  const toTitle = (text = "") =>
    text
      .trim()
      .split(/\s+/)
      .slice(0, 3)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ") || "Variation";

  const getTitle = (item) =>
    item?.title ||
    item?.variant_title ||
    item?.name ||
    generateSmartName(item?.prompt || "", []);

  useEffect(() => {
    if (session) loadHistory();
  }, [session, user?.id, loadHistory]);

  if (!session) return <Navigate to="/login" replace />;

  return (
    <div className="app history-app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
        <div className="header-actions">
          <div className="token-badge" aria-label="Tokens remaining">
            <GiDiamonds />
            <span className="token-count">
              {isAdmin ? "∞" : Number.isFinite(tokensRemaining) ? tokensRemaining : 0}
            </span>
          </div>
          <button className="icon-btn" onClick={() => navigate("/app")} aria-label="Back to app">
            <FiUploadCloud />
          </button>
          <button className="generate-btn signout-btn" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className="structure-box history-structure">
        <div className="history-header">
          <h2>History</h2>
          <div className="history-actions">
            {isAdmin && <span className="admin-badge">Admin access</span>}
            <button
              className="ghost-btn"
              onClick={() => loadHistory({ force: true })}
              disabled={historyLoading}
            >
              {historyLoading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>
        {historyError && <div className="status error">{historyError}</div>}
        {historyLoading && !historyItems.length && (
          <div className="status">Loading history...</div>
        )}
        {!historyLoading && !historyItems.length && !historyError && (
          <div className="status">No variations yet.</div>
        )}
        <div className={`history-grid ${historyItems.length ? "" : "history-grid-empty"}`}>
          {historyItems.map((item) => (
            <div className="history-card" key={item.id} onClick={() => setSelectedItem(item)}>
              <div
                className="history-image"
                style={item.imageUrl ? { "--history-bg": `url(${item.imageUrl})` } : undefined}
              >
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.prompt || "Generated variation"}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="image-placeholder">Image unavailable</div>
                )}
              </div>
              <div className="history-meta">
                <div className="history-prompt">{getTitle(item)}</div>
                <div className="history-date">{item.prompt || "Untitled prompt"}</div>
                <div className="history-date">
                  {item.created_at ? new Date(item.created_at).toLocaleString() : "Unknown date"}
                </div>
                {isAdmin && <div className="history-user">User: {item.user_id}</div>}
              </div>
              {item.imageUrl && (
                <button
                  className="history-save-btn"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadImage(item.imageUrl, toTitle(item.prompt));
                  }}
                  aria-label="Save image"
                >
                  💾
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {selectedItem && (
        <div className="history-modal-backdrop" onClick={() => setSelectedItem(null)}>
          <div className="history-modal" onClick={(e) => e.stopPropagation()}>
            <button className="history-modal-close" onClick={() => setSelectedItem(null)}>
              <span className="history-modal-close-icon" aria-hidden="true">
                ×
              </span>
            </button>
            <div
              className="history-modal-image"
              style={
                selectedItem.imageUrl
                  ? { "--history-bg": `url(${selectedItem.imageUrl})` }
                  : undefined
              }
            >
              {selectedItem.imageUrl ? (
                <img
                  src={selectedItem.imageUrl}
                  alt={selectedItem.prompt || "Generated variation"}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <div className="image-placeholder">Image unavailable</div>
              )}
            </div>
            <div className="history-modal-meta">
              <div className="history-prompt">{getTitle(selectedItem)}</div>
              <div className="history-date">
                {selectedItem.prompt || "Untitled prompt"}
              </div>
              <div className="history-date">
                {selectedItem.created_at
                  ? new Date(selectedItem.created_at).toLocaleString()
                  : "Unknown date"}
              </div>
              {isAdmin && <div className="history-user">User: {selectedItem.user_id}</div>}
              {selectedItem.imageUrl && (
                <button
                  className="ghost-btn"
                  type="button"
                  onClick={() =>
                    downloadImage(selectedItem.imageUrl, toTitle(selectedItem.prompt))
                  }
                >
                  Save image
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
