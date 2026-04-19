import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { UnauthorizedError } from "@/lib/api/client";
import { getAuthMe } from "@/lib/api/me";
import type { BackendUser } from "@/lib/auth/exchange";
import { exchangeBackendToken } from "@/lib/auth/exchange";
import { configureGoogleSignIn, signInWithGoogle, signOutGoogle } from "@/lib/auth/google-sign-in";
import { clearSpaceTasksSnapshotsForUser } from "@/lib/cache/space-tasks-snapshot";
import { clearAccessToken, getAccessToken, saveAccessToken } from "@/lib/auth/token-storage";

type AuthState = {
  user: BackendUser | null;
  accessToken: string | null;
  isReady: boolean;
  isSigningIn: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<BackendUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const signOut = useCallback(async () => {
    const userId = user?.id ?? null;
    await clearAccessToken();
    await signOutGoogle();
    setAccessToken(null);
    setUser(null);
    if (userId) {
      try {
        await clearSpaceTasksSnapshotsForUser(userId);
      } catch {
        /* best-effort */
      }
    }
  }, [user?.id]);

  const refreshUser = useCallback(async () => {
    const token = accessToken ?? (await getAccessToken());
    if (!token) {
      await signOut();
      return;
    }
    try {
      const me = await getAuthMe(token);
      setUser({
        id: me.id,
        email: me.email,
        name: me.name,
        imageUrl: me.imageUrl,
        publicCode: me.publicCode,
        googleSub: me.googleSub,
      });
    } catch (e) {
      if (e instanceof UnauthorizedError) {
        await signOut();
        return;
      }
      throw e;
    }
  }, [accessToken, signOut]);

  useEffect(() => {
    configureGoogleSignIn();
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          if (!cancelled) setIsReady(true);
          return;
        }
        const me = await getAuthMe(token);
        if (cancelled) return;
        setAccessToken(token);
        setUser({
          id: me.id,
          email: me.email,
          name: me.name,
          imageUrl: me.imageUrl,
          publicCode: me.publicCode,
          googleSub: me.googleSub,
        });
      } catch (e) {
        if (e instanceof UnauthorizedError) {
          await clearAccessToken();
        }
        if (!cancelled) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async () => {
    setIsSigningIn(true);
    try {
      const google = await signInWithGoogle();
      const exchanged = await exchangeBackendToken(google);
      await saveAccessToken(exchanged.accessToken);
      setAccessToken(exchanged.accessToken);
      setUser(exchanged.user);
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      accessToken,
      isReady,
      isSigningIn,
      signIn,
      signOut,
      refreshUser,
    }),
    [user, accessToken, isReady, isSigningIn, signIn, signOut, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
