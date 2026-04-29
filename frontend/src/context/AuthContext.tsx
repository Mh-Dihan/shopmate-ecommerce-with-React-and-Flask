import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { User } from '../types';
import { authAPI } from '../services/api';

interface AuthCtx {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  socialLogin: (provider: 'google' | 'apple' | 'facebook') => Promise<void>;
  completeOAuthLogin: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      authAPI.getProfile()
        .then((res) => setUser(res.data))
        .catch(() => localStorage.removeItem('auth_token'))
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authAPI.login(email, password);
    localStorage.setItem('auth_token', res.token);
    setUser(res.user);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const res = await authAPI.register(name, email, password);
    localStorage.setItem('auth_token', res.token);
    setUser(res.user);
  }, []);

  const socialLogin = useCallback(async (provider: 'google' | 'apple' | 'facebook') => {
    const res = await authAPI.socialLogin(provider);
    localStorage.setItem('auth_token', res.token);
    setUser(res.user);
  }, []);

  const completeOAuthLogin = useCallback(async (token: string) => {
    localStorage.setItem('auth_token', token);
    try {
      const res = await authAPI.getProfile();
      setUser(res.data);
    } catch (error) {
      localStorage.removeItem('auth_token');
      setUser(null);
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    await authAPI.logout();
    setUser(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, socialLogin, completeOAuthLogin, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
