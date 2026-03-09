'use client';

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

type ConfigResponse = {
  formioBaseUrl: string;
};

const FormioProviderClient = dynamic(
  () => import('./FormioProviderClient').then((module) => module.FormioProviderClient),
  { ssr: false }
);

function FormioSessionProviders({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { isAuthenticated, isReady } = useAuth();
  const fetchStarted = useRef(false);
  const [formioBaseUrl, setFormioBaseUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shouldUseFormio = isAuthenticated && pathname?.startsWith('/forms');

  useEffect(() => {
    if (!shouldUseFormio) return;
    if (fetchStarted.current) return;
    fetchStarted.current = true;

    let isCancelled = false;

    fetch('/api/config')
      .then((response) => response.json())
      .then((data: ConfigResponse) => {
        if (!isCancelled) {
          setFormioBaseUrl(data.formioBaseUrl.replace(/\/$/, ''));
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setError(String(err));
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [shouldUseFormio]);

  if (!isReady || !shouldUseFormio) {
    return <>{children}</>;
  }

  if (error) {
    return (
      <div className="app-root">
        <div className="app-error">
          <p>Failed to load config: {error}</p>
        </div>
      </div>
    );
  }

  if (!formioBaseUrl) {
    return (
      <div className="app-root">
        <div className="app-loading">Loading…</div>
      </div>
    );
  }

  return (
    <FormioProviderClient baseUrl={formioBaseUrl}>
      {children}
    </FormioProviderClient>
  );
}

export function ClientProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <FormioSessionProviders>{children}</FormioSessionProviders>
    </AuthProvider>
  );
}
