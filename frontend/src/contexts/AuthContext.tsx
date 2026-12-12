import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setAuthHeaderProvider } from '../services/api';
import { authService } from '../services/authService';
import type { AuthUser, LoginRequest, LoginResponse } from '../types/auth';

interface AuthContextValue {
  usuario: AuthUser | null;
  isAuthenticated: boolean;
  lastMessage: string | null;
  signIn: (credentials: LoginRequest) => Promise<LoginResponse>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<AuthUser | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);

  useEffect(() => {
    setAuthHeaderProvider((): Record<string, string> => {
      if (!token) {
        return {};
      }
      return { Authorization: `Bearer ${token}` };
    });

    return () => {
      setAuthHeaderProvider(null);
    };
  }, [token]);

  const signIn = useCallback(async (credentials: LoginRequest) => {
    const response = await authService.login(credentials);
    setToken(response.token);
    setUsuario(response.usuario);
    setLastMessage(response.mensagem);
    return response;
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    setUsuario(null);
    setLastMessage(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      isAuthenticated: Boolean(token && usuario),
      lastMessage,
      signIn,
      signOut,
    }),
    [usuario, token, lastMessage, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider.');
  }
  return ctx;
}
