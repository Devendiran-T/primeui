import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, type AuthUser } from '../services/authApi';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refreshAuth: () => Promise<AuthUser | null>;
  setUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    const current = await authApi.me();
    setUser(current);
    setIsLoading(false);
    return current;
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, refreshAuth, setUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Graceful fallback for isolated unit tests that render Navbar without App wrapper
    return {
      user: null,
      isLoading: false,
      refreshAuth: async () => null,
      setUser: () => undefined,
      logout: async () => undefined,
    };
  }
  return ctx;
}
