import { createContext, useContext, useEffect, useState } from 'react';
import { api, postJson, setToken } from '../api/client';
import type { User } from '../types';

type RegisterPayload = {
  email: string;
  password: string;
  full_name: string;
  group_name: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  setAuthenticatedUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<User>('/api/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const d = await postJson<{ access_token: string; user: User }>(
      '/api/auth/login',
      { email, password },
    );
    setToken(d.access_token);
    setUser(d.user);
  }

  async function register(payload: RegisterPayload) {
    const d = await postJson<{ access_token: string; user: User }>(
      '/api/auth/register',
      payload,
    );
    setToken(d.access_token);
    setUser(d.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  function setAuthenticatedUser(nextUser: User) {
    setUser(nextUser);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setAuthenticatedUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth outside provider');
  return ctx;
}
