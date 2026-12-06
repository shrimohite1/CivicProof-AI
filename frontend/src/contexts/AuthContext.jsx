import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth as firebaseAuth, isFirebaseClientConfigured } from '../config/firebase.js';
import { api, setAuthTokenGetter } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [systemMode, setSystemMode] = useState({
    isDemoMode: true,
    databaseMode: 'demo',
    aiMode: 'deterministic-fallback',
  });
  const [loading, setLoading] = useState(true);
  const isRegisteringRef = useRef(false);

  const refreshSystemStatus = useCallback(async () => {
    try {
      const status = await api.getSystemStatus();
      setSystemMode(status);
      return status;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let unsubscribe = () => {};

    async function bootstrap() {
      const status = await refreshSystemStatus();
      const useFirebaseAuth = Boolean(
        status && !status.isDemoMode && isFirebaseClientConfigured && firebaseAuth
      );

      if (useFirebaseAuth) {
        setAuthTokenGetter(async () => {
          if (!firebaseAuth.currentUser) return null;
          return firebaseAuth.currentUser.getIdToken();
        });

        unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
          if (!fbUser) {
            setUser(null);
            setLoading(false);
            return;
          }
          // Defer session sync until register() finishes updateProfile + token refresh
          if (isRegisteringRef.current) {
            return;
          }
          try {
            const res = await api.syncFirebaseSession();
            setUser(res.user);
            if (res.systemMode) setSystemMode(res.systemMode);
          } catch {
            setUser(null);
          } finally {
            setLoading(false);
          }
        });
      } else {
        setAuthTokenGetter(() => localStorage.getItem('civicproof_token'));
        const existingToken = localStorage.getItem('civicproof_token');
        if (existingToken) {
          try {
            const res = await api.getMe();
            setUser(res.user);
            if (res.systemMode) setSystemMode(res.systemMode);
          } catch {
            localStorage.removeItem('civicproof_token');
            setUser(null);
          }
        }
        setLoading(false);
      }
    }

    bootstrap();
    return () => unsubscribe();
  }, [refreshSystemStatus]);

  const login = async (email, password) => {
    const useFirebaseAuth = Boolean(
      !systemMode.isDemoMode && isFirebaseClientConfigured && firebaseAuth
    );
    if (useFirebaseAuth) {
      const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
      await cred.user.getIdToken(true);
      const res = await api.syncFirebaseSession();
      setUser(res.user);
      return res.user;
    }
    const res = await api.loginDemo(email, password);
    localStorage.setItem('civicproof_token', res.token);
    setUser(res.user);
    if (res.systemMode) setSystemMode(res.systemMode);
    return res.user;
  };

  const register = async (name, email, password) => {
    const useFirebaseAuth = Boolean(
      !systemMode.isDemoMode && isFirebaseClientConfigured && firebaseAuth
    );
    if (useFirebaseAuth) {
      isRegisteringRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
        await updateProfile(cred.user, { displayName: name });
        await cred.user.getIdToken(true);
        const res = await api.syncFirebaseSession(name);
        setUser(res.user);
        return res.user;
      } finally {
        isRegisteringRef.current = false;
        setLoading(false);
      }
    }
    const res = await api.registerDemo(name, email, password);
    localStorage.setItem('civicproof_token', res.token);
    setUser(res.user);
    if (res.systemMode) setSystemMode(res.systemMode);
    return res.user;
  };

  const logout = async () => {
    if (firebaseAuth && isFirebaseClientConfigured && !systemMode.isDemoMode) {
      await signOut(firebaseAuth);
    }
    localStorage.removeItem('civicproof_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        systemMode,
        refreshSystemStatus,
        login,
        register,
        logout,
        isAdmin: user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
