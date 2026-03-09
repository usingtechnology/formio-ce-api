'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const JWT_STORAGE_KEY = 'formio_jwt';

type AuthContextValue = {
  isReady: boolean;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(JWT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function persistToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(JWT_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(JWT_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

async function verifyStoredToken(token: string): Promise<boolean> {
  try {
    const response = await fetch('/formio/current', {
      headers: { 'x-jwt-token': token },
    });

    if (!response.ok) {
      return false;
    }

    return true;
  } catch {
    // If the proxy is temporarily unreachable, keep the token and let the app retry later.
    return true;
  }
}

function setFormioToken(token: string | null): void {
  if (typeof window === 'undefined') return;

  void import('@formio/js')
    .then(({ Formio }) => {
      Formio.setToken(token ?? undefined);
    })
    .catch(() => {
      // ignore
    });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    void (async () => {
      const storedToken = readStoredToken();
      if (!storedToken) {
        if (!isCancelled) {
          setTokenState(null);
          setFormioToken(null);
          setIsReady(true);
        }
        return;
      }

      const isValid = await verifyStoredToken(storedToken);
      const nextToken = isValid ? storedToken : null;
      if (!isValid) {
        persistToken(null);
      }

      if (!isCancelled) {
        setTokenState(nextToken);
        setFormioToken(nextToken);
        setIsReady(true);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    if (token) {
      setFormioToken(token);
    } else {
      setFormioToken(null);
    }
  }, [isReady, token]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data?.error === 'string' ? data.error : 'Invalid email or password');
    }
    const jwt = data?.token;
    if (typeof jwt !== 'string') {
      throw new Error('Invalid login response');
    }
    persistToken(jwt);
    setTokenState(jwt);
    setFormioToken(jwt);
  }, []);

  const logout = useCallback(() => {
    persistToken(null);
    setTokenState(null);
    setFormioToken(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isReady,
      token,
      isAuthenticated: !!token,
      login,
      logout,
    }),
    [isReady, token, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
