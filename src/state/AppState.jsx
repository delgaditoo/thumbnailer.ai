import React, { useCallback, useMemo } from "react";
import { ANON_KEY, HISTORY_URL } from "./appState/constants";
import { AppStateContext } from "./AppStateContext";
import { useAuthState } from "./appState/useAuthState";
import { useGenerationState } from "./appState/useGenerationState";
import { useHistoryState } from "./appState/useHistoryState";
import { useTokensState } from "./appState/useTokensState";
import { useVersionsState } from "./appState/useVersionsState";

export function AppStateProvider({ children }) {
  const auth = useAuthState();
  const { tokensRemaining, setTokensRemaining } = useTokensState(auth.user, auth.isAdmin);
  const versions = useVersionsState();
  const history = useHistoryState(auth.user, { historyUrl: HISTORY_URL, anonKey: ANON_KEY });

  const generation = useGenerationState({
    session: auth.session,
    user: auth.user,
    isAdmin: auth.isAdmin,
    tokensRemaining,
    setTokensRemaining,
    versionImages: versions.versionImages,
    setVersionImages: versions.setVersionImages,
    versionNames: versions.versionNames,
    setVersionNames: versions.setVersionNames,
    selectedVersion: versions.selectedVersion,
    setSelectedVersion: versions.setSelectedVersion,
    setSession: auth.setSession,
  });

  const { handleSignOut: authHandleSignOut } = auth;
  const { resetHistory } = history;
  const handleSignOut = useCallback(async () => {
    await authHandleSignOut();
    resetHistory();
  }, [authHandleSignOut, resetHistory]);

  const value = useMemo(
    () => ({
      // session/user
      session: auth.session,
      user: auth.user,
      isAdmin: auth.isAdmin,

      // auth form state
      authEmail: auth.authEmail,
      setAuthEmail: auth.setAuthEmail,
      authPassword: auth.authPassword,
      setAuthPassword: auth.setAuthPassword,
      authConfirm: auth.authConfirm,
      setAuthConfirm: auth.setAuthConfirm,
      authMessage: auth.authMessage,
      setAuthMessage: auth.setAuthMessage,
      authLoading: auth.authLoading,
      setAuthLoading: auth.setAuthLoading,

      // auth actions
      handleLogin: auth.handleLogin,
      handleSignup: auth.handleSignup,
      handleGoogleAuth: auth.handleGoogleAuth,
      handleForgotPassword: auth.handleForgotPassword,
      handleSignOut,

      // app/generation state
      uploadedImageSrc: generation.uploadedImageSrc,
      prompt: generation.prompt,
      setPrompt: generation.setPrompt,
      status: generation.status,
      isLoading: generation.isLoading,
      canGenerate: generation.canGenerate,
      tokensRemaining,

      versionImages: versions.versionImages,
      versionNames: versions.versionNames,
      selectedVersion: versions.selectedVersion,
      setSelectedVersion: versions.setSelectedVersion,
      mainImage: versions.mainImage,

      // app actions
      handleFileChange: generation.handleFileChange,
      handleGenerate: generation.handleGenerate,
      downloadImage: generation.downloadImage,

      // history
      historyItems: history.historyItems,
      historyLoading: history.historyLoading,
      historyError: history.historyError,
      loadHistory: history.loadHistory,
      setHistoryItems: history.setHistoryItems,
    }),
    [
      auth.session,
      auth.user,
      auth.isAdmin,
      auth.authEmail,
      auth.setAuthEmail,
      auth.authPassword,
      auth.setAuthPassword,
      auth.authConfirm,
      auth.setAuthConfirm,
      auth.authMessage,
      auth.setAuthMessage,
      auth.authLoading,
      auth.setAuthLoading,
      auth.handleLogin,
      auth.handleSignup,
      auth.handleGoogleAuth,
      auth.handleForgotPassword,
      handleSignOut,
      generation.uploadedImageSrc,
      generation.prompt,
      generation.setPrompt,
      generation.status,
      generation.isLoading,
      generation.canGenerate,
      tokensRemaining,
      versions.versionImages,
      versions.versionNames,
      versions.selectedVersion,
      versions.setSelectedVersion,
      versions.mainImage,
      generation.handleFileChange,
      generation.handleGenerate,
      generation.downloadImage,
      history.historyItems,
      history.historyLoading,
      history.historyError,
      history.loadHistory,
      history.setHistoryItems,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}
