export default function AuthShell({ children }) {
  return (
    <div className="app auth-app">
      <header className="header">
        <h1>Thumbnailer.AI</h1>
      </header>
      <div className="auth-card">{children}</div>
    </div>
  );
}
