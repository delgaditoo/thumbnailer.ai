import "./App.css";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppStateProvider, useAppState } from "./state/AppState";
import { AuthCallback, ForgotPage, LoginPage, SignupPage } from "./pages/AuthPages";
import AppPage from "./pages/AppPage";
import HistoryRoute from "./pages/HistoryRoute";

function AppRoutes() {
  const s = useAppState();

  return (
    <Routes>
      <Route path="/" element={<Navigate to={s.session ? "/app" : "/login"} replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot" element={<ForgotPage />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/app" element={<AppPage />} />
      <Route path="/history" element={<HistoryRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppRoutes />
    </AppStateProvider>
  );
}
