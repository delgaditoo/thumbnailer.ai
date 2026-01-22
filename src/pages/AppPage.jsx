import { FiUploadCloud } from "react-icons/fi";
import { GiDiamonds } from "react-icons/gi";
import { Navigate, useNavigate } from "react-router-dom";
import { useAppState } from "../state/AppState";

export default function AppPage() {
  const s = useAppState();
  const navigate = useNavigate();

  if (!s.session) return <Navigate to="/login" replace />;

  const handleDownload = () => {
    if (s.mainImage) s.downloadImage(s.mainImage, s.versionNames[s.selectedVersion]);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
        <div className="header-actions">
          <div className="token-badge" aria-label="Tokens remaining">
            <GiDiamonds />
            <span className="token-count">
              {s.isAdmin ? "∞" : Number.isFinite(s.tokensRemaining) ? s.tokensRemaining : 0}
            </span>
          </div>
          <button className="icon-btn" onClick={() => navigate("/history")} aria-label="History">
            <svg className="history-icon" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M3 12a9 9 0 1 0 9-9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M3 3v6h6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12 7v5l3 2"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button className="generate-btn signout-btn" onClick={s.handleSignOut}> 
            Sign out
          </button>
        </div>
      </header>

      <div className="structure-box main-structure" ref={s.mainBoxRef}>
        <div className="image-section">
          <label className="upload-label">
            <span className="upload-icon" aria-hidden="true">
              <FiUploadCloud />
            </span>
            Upload Thumbnail
            <input type="file" id="imageInput" accept="image/*" onChange={s.handleFileChange} />
          </label>

          <div className="image-container" onClick={handleDownload}>
            {s.mainImage ? (
              <img src={s.mainImage} alt="Main thumbnail" className="main-image" />
            ) : (
              <div className="image-placeholder">No image selected</div>
            )}
            {s.mainImage && <div className="save-icon">💾</div>}
          </div>
        </div>

        <div className="prompt-section">
          <input
            type="text"
            placeholder="Prompt for variations..."
            value={s.prompt}
            onChange={(e) => s.setPrompt(e.target.value)}
            className="prompt-input"
          />
          <button className="generate-btn" onClick={s.handleGenerate} disabled={!s.canGenerate}>
            {s.isLoading ? "Generating..." : "Generate"}
          </button>
        </div>

        <div className="status">{s.status}</div>
      </div>

      <div
        className="structure-box versions-structure"
        style={s.versionsHeight ? { height: `${s.versionsHeight}px` } : undefined}
      >
        <h2>Versions</h2>
        <div className="versions-list">
          {s.versionImages.map((src, index) => {
            const displayName =
              s.versionNames[index] || (index === 0 ? "Original" : `Variant ${index}`);
            return (
              <div
                key={index}
                className={`version-item ${s.selectedVersion === index ? "selected" : ""}`}
                onClick={() => s.setSelectedVersion(index)}
              >
                <div className="version-thumb-placeholder">
                  {src ? <img src={src} alt={displayName} /> : <span>Empty</span>}
                </div>
                <div className="version-name">{displayName}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
