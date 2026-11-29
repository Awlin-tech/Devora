import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onIdTokenChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { api, setAuthToken, setTokenProvider } from '../services/api';
import { syncPrivateUserProfile } from '../services/firestoreService';
import type { StudentProfile, User } from '../types/devora';

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<{ user: User; profile: StudentProfile | null }>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const syncSessionFromBackend = useCallback(async (idToken: string | null) => {
    if (!idToken) {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
      return { user: null as User | null, profile: null as StudentProfile | null };
    }

    setAuthToken(idToken);
    const { data } = await api.get('/auth/session');
    const syncedUser = (data.user as User | null) ?? null;
    const syncedProfile = (data.profile as StudentProfile | null) ?? null;
    setUser(syncedUser);
    setProfile(syncedProfile);
    return { user: syncedUser, profile: syncedProfile };
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const current = auth.currentUser;
      const token = current ? await current.getIdToken() : null;
      await syncSessionFromBackend(token);
    } catch {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [syncSessionFromBackend]);

  useEffect(() => {
    setTokenProvider(async () => {
      if (!auth.currentUser) return null;
      return auth.currentUser.getIdToken();
    });

    const unsubscribe = onIdTokenChanged(auth, async (fbUser) => {
      try {
        if (!fbUser) {
          await syncSessionFromBackend(null);
          return;
        }
        const token = await fbUser.getIdToken();
        const { user: dbUser } = await syncSessionFromBackend(token);

        if (dbUser && fbUser.emailVerified && fbUser.email) {
          syncPrivateUserProfile({
            uid: fbUser.uid,
            email: fbUser.email,
            displayName: fbUser.displayName || dbUser.name || fbUser.email.split('@')[0],
          }).catch((err) => {
            console.warn('Private Firestore profile sync skipped:', err);
          });
        }
      } catch (err) {
        console.error('Auth state synchronization error:', err);
        setAuthToken(null);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return () => {
      setTokenProvider(null);
      unsubscribe();
    };
  }, [syncSessionFromBackend]);

  const signInWithGoogle = useCallback(async () => {
    const credential = await signInWithPopup(auth, googleAuthProvider);
    const token = await credential.user.getIdToken();
    const result = await syncSessionFromBackend(token);
    if (!result.user) {
      throw new Error('Could not establish a workspace session for this Google account.');
    }

    if (credential.user.emailVerified && credential.user.email) {
      await syncPrivateUserProfile({
        uid: credential.user.uid,
        email: credential.user.email,
        displayName:
          credential.user.displayName || result.user.name || credential.user.email.split('@')[0],
      });
    }

    return { user: result.user, profile: result.profile };
  }, [syncSessionFromBackend]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      await api.post('/auth/logout').catch(() => undefined);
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
        signInWithGoogle,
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
