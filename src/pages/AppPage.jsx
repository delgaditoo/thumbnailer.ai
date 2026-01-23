import { FiClock, FiUploadCloud } from "react-icons/fi";
import { GiDiamonds } from "react-icons/gi";
import { Navigate, useNavigate } from "react-router-dom";
import { useAppState } from "../state/AppStateContext";
import { useLayoutSync } from "../state/appState/useLayoutSync";

export default function AppPage() {
  const navigate = useNavigate();
  const {
    session,
    isAdmin,
    tokensRemaining,
    handleSignOut,
    mainImage,
    versionNames,
    selectedVersion,
    handleFileChange,
    prompt,
    setPrompt,
    handleGenerate,
    canGenerate,
    isLoading,
    status,
    versionImages,
    setSelectedVersion,
    downloadImage,
  } = useAppState();
  const { mainBoxRef, versionsHeight } = useLayoutSync();

  if (!session) return <Navigate to="/login" replace />;

  const handleDownload = () => {
    if (mainImage) downloadImage(mainImage, versionNames[selectedVersion]);
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
        <div className="header-actions">
          <div className="token-badge" aria-label="Tokens remaining">
            <GiDiamonds />
            <span className="token-count">
              {isAdmin ? "∞" : Number.isFinite(tokensRemaining) ? tokensRemaining : 0}
            </span>
          </div>
          <button className="icon-btn" onClick={() => navigate("/history")} aria-label="History">
            <FiClock />
          </button>
          <button className="generate-btn signout-btn" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </header>

      <div className="structure-box main-structure" ref={mainBoxRef}>
        <div className="image-section">
          <label className="upload-label">
            <span className="upload-icon" aria-hidden="true">
              <FiUploadCloud />
            </span>
            Upload Thumbnail
            <input type="file" id="imageInput" accept="image/*" onChange={handleFileChange} />
          </label>

          <div className="image-container" onClick={handleDownload}>
            {mainImage ? (
              <img
                src={mainImage}
                alt="Main thumbnail"
                className="main-image"
                decoding="async"
                fetchpriority="high"
              />
            ) : (
              <div className="image-placeholder">No image selected</div>
            )}
            {mainImage && <div className="save-icon">💾</div>}
          </div>
        </div>

        <div className="prompt-section">
          <input
            type="text"
            placeholder="Prompt for variations..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="prompt-input"
          />
          <button className="generate-btn" onClick={handleGenerate} disabled={!canGenerate}>
            {isLoading ? "Generating..." : "Generate"}
          </button>
        </div>

        <div className="status">{status}</div>
      </div>

      <div
        className="structure-box versions-structure"
        style={versionsHeight ? { height: `${versionsHeight}px` } : undefined}
      >
        <h2>Versions</h2>
        <div className="versions-list">
          {versionImages.map((src, index) => {
            const displayName =
              versionNames[index] || (index === 0 ? "Original" : `Variant ${index}`);
            return (
              <div
                key={index}
                className={`version-item ${selectedVersion === index ? "selected" : ""}`}
                onClick={() => setSelectedVersion(index)}
              >
                <div className="version-thumb-placeholder">
                  {src ? (
                    <img src={src} alt={displayName} loading="lazy" decoding="async" />
                  ) : (
                    <span>Empty</span>
                  )}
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
