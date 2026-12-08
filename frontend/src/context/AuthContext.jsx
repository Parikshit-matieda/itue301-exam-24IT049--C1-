import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { apiRequest } from '../api/client.js';

const STORAGE_KEY = 'medislot.auth';
const EMPTY_AUTH = { user: null, token: null, role: null };

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user ?? null,
      token: parsed.token ?? null,
      role: parsed.role ?? null,
    };
  } catch {
    return EMPTY_AUTH;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);

  const login = useCallback(async ({ email, password }) => {
    // POST /api/v1/auth/login -> { success, token, user: { id, name, email, role } }
    const data = await apiRequest('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    const nextAuth = {
      token: data.token,
      role: data.user.role,
      user: data.user,
    };

    setAuth(nextAuth);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth));
    return nextAuth;
  }, []);

  const logout = useCallback(() => {
    setAuth(EMPTY_AUTH);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo(
    () => ({ ...auth, login, logout }),
    [auth, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>.');
  }
  return context;
}
