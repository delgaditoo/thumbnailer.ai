import "./App.css";
import { Navigate, Route, Routes } from "react-router-dom";
import { Suspense, lazy } from "react";
import { AppStateProvider } from "./state/AppState";
import { useAppState } from "./state/AppStateContext";

const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const SignupPage = lazy(() => import("./pages/auth/SignupPage"));
const ForgotPage = lazy(() => import("./pages/auth/ForgotPage"));
const AuthCallback = lazy(() => import("./pages/auth/AuthCallback"));
const AppPage = lazy(() => import("./pages/AppPage"));
const HistoryRoute = lazy(() => import("./pages/history/HistoryRoute"));

function AppRoutes() {
  const s = useAppState();

  return (
    <Suspense fallback={<div className="status">Loading...</div>}>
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
    </Suspense>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppRoutes />
    </AppStateProvider>
  );
}
