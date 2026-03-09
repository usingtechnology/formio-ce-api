'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          type="button"
          onClick={() => router.push('/forms')}
          className="app-logo-btn"
        >
          Forms
        </button>
        <div className="app-header-actions">
          <button
            type="button"
            onClick={() => {
              logout();
              router.replace('/login');
            }}
            className="app-btn app-btn--secondary"
          >
            Log out
          </button>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
