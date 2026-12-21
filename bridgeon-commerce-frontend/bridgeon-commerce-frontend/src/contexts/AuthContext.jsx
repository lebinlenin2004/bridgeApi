import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "@/services/auth.service";
import { tokenStorage, UNAUTHORIZED_EVENT } from "@/services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(Boolean(tokenStorage.get()));
  // Full API key, held in memory only so it can be shown once after registration.
  const [newApiKey, setNewApiKey] = useState(null);

  // Restore the session from a stored token.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authService
      .me()
      .then((data) => setUser(data.user))
      .catch(() => tokenStorage.clear())
      .finally(() => setInitializing(false));
  }, []);

  // Any 401 from the API client signs the user out.
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setNewApiKey(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const startSession = useCallback(({ token, user: nextUser, apiKey = null, remember = false }) => {
    tokenStorage.set(token, remember);
    setUser(nextUser);
    setNewApiKey(apiKey);
  }, []);

  const logout = useCallback(() => {
    const token = tokenStorage.get();
    if (token) authService.logout(token).catch(() => {}); // best effort; the local session is cleared regardless
    tokenStorage.clear();
    setUser(null);
    setNewApiKey(null);
  }, []);

  const clearNewApiKey = useCallback(() => setNewApiKey(null), []);

  const value = useMemo(
    () => ({ user, setUser, initializing, isAuthenticated: Boolean(user), startSession, logout, newApiKey, clearNewApiKey }),
    [user, initializing, startSession, logout, newApiKey, clearNewApiKey]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
};
