import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../services/api';
import type { StudentProfile, User } from '../types/devora';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ user: User; profile: StudentProfile | null }>;
  register: (name: string, email: string, password: string) => Promise<{ user: User; profile: StudentProfile | null }>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/session');
      setUser(data.user ?? null);
      setProfile(data.profile ?? null);
      if (!data.user) setAuthToken(null);
    } catch {
      setUser(null);
      setProfile(null);
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
    setProfile(data.profile ?? null);
    return { user: data.user, profile: data.profile ?? null };
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    if (data.token) setAuthToken(data.token);
    setUser(data.user);
    setProfile(data.profile ?? null);
    return { user: data.user, profile: data.profile ?? null };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        login,
        register,
        logout,
        refreshAuth,
        setProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
