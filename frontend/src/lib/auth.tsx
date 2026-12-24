'use client';

import React, {
  createContext, useCallback, useContext, useEffect,
  useMemo, useRef, useState,
} from 'react';
import { useAuth, useClerk } from '@clerk/nextjs';
import { request } from './api';

type User = {
  id: string;
  email: string;
  name?: string | null;
  authMode?: string;
  devMode?: boolean;
};

type AuthResult = { token: string; user: User };

type AuthValue = {
  ready: boolean;
  token: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  getToken: () => Promise<string | null>;
  connectExternalSession: (
    account: User,
    getExternalToken: () => Promise<string | null>,
    signOutExternal: () => Promise<void>,
  ) => void;
  clearExternalSession: () => void;
};

const KEY = 'govdocs-session-token';
const Context = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const externalTokenRef = useRef<(() => Promise<string | null>) | null>(null);
  const externalSignOutRef = useRef<(() => Promise<void>) | null>(null);

  const clearExternalSession = useCallback(() => {
    externalTokenRef.current = null;
    externalSignOutRef.current = null;
    setUser(null);
  }, []);

  const connectExternalSession = useCallback((
    account: User,
    getExternalToken: () => Promise<string | null>,
    signOutExternal: () => Promise<void>,
  ) => {
    if (!account?.id) throw new Error('Invalid external account response.');

    // Do not keep two active application identities in this browser.
    localStorage.removeItem(KEY);
    setToken(null);

    externalTokenRef.current = getExternalToken;
    externalSignOutRef.current = signOutExternal;
    setUser(account);
    setReady(true);
  }, []);

  const save = useCallback((result: AuthResult) => {
    if (!result?.token || !result?.user?.id) {
      throw new Error('Invalid authentication response from server.');
    }

    externalTokenRef.current = null;
    externalSignOutRef.current = null;

    localStorage.setItem(KEY, result.token);
    setToken(result.token);
    setUser(result.user);
    setReady(true);
  }, []);

  const logout = useCallback(() => {
    const externalSignOut = externalSignOutRef.current;

    externalTokenRef.current = null;
    externalSignOutRef.current = null;
    localStorage.removeItem(KEY);
    setToken(null);
    setUser(null);

    if (externalSignOut) {
      void externalSignOut().catch(() => {
        // Local application state is already cleared.
      });
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        const saved = localStorage.getItem(KEY);

        if (saved) {
          const account = await request<User>('/account/me', { token: saved });

          if (active) {
            setToken(saved);
            setUser(account);
          }
        }
      } catch {
        localStorage.removeItem(KEY);
      } finally {
        if (active) setReady(true);
      }
    }

    void restore();
    return () => { active = false; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const externalSignOut = externalSignOutRef.current;
    if (externalSignOut) await externalSignOut();

    externalTokenRef.current = null;
    externalSignOutRef.current = null;

    const result = await request<AuthResult>('/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
    });

    save(result);
  }, [save]);

  const register = useCallback(async (email: string, password: string) => {
    const externalSignOut = externalSignOutRef.current;
    if (externalSignOut) await externalSignOut();

    externalTokenRef.current = null;
    externalSignOutRef.current = null;

    localStorage.removeItem(KEY);
    setToken(null);
    setUser(null);

    await request<{ message: string }>('/auth/register', {
      method: 'POST',
      body: { email: email.trim(), password },
    });
  }, [save]);

  const getToken = useCallback(async () => {
    if (externalTokenRef.current) {
      return externalTokenRef.current();
    }
    return token;
  }, [token]);

  const value = useMemo(() => ({
    ready, token, user, login, register, logout, getToken,
    connectExternalSession, clearExternalSession,
  }), [
    ready, token, user, login, register, logout, getToken,
    connectExternalSession, clearExternalSession,
  ]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function ClerkSessionBridge() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const auth = useAuthSession();

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      auth.clearExternalSession();
      return;
    }

    let active = true;

    async function connect() {
      try {
        const clerkToken = await getToken();

        if (!clerkToken) {
          throw new Error('Clerk session token unavailable.');
        }

        const account = await request<User>('/account/me', {
          token: clerkToken,
        });

        if (active) {
          auth.connectExternalSession(
            account,
            () => getToken(),
            () => signOut(),
          );
        }
      } catch {
        if (active) auth.clearExternalSession();
      }
    }

    void connect();

    return () => { active = false; };
  }, [
    isLoaded, isSignedIn, getToken, signOut,
    auth.connectExternalSession, auth.clearExternalSession,
  ]);

  return null;
}

export function useAuthSession() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider is missing.');
  return value;
}

export function useToken() {
  const auth = useAuthSession();
  return { ready: auth.ready, getToken: auth.getToken };
}

export function UserBadge() {
  const { user } = useAuthSession();
  const letter = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
      {letter}
    </div>
  );
}

export function ProfileControl() {
  const { user, logout } = useAuthSession();

  return (
    <div className="flex items-center gap-3">
      <span className="hidden max-w-[180px] truncate text-sm text-slate-600 sm:block">
        {user?.email || 'Account'}
      </span>
      <button
        type="button"
        onClick={logout}
        className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
      >
        Logout
      </button>
    </div>
  );
}
