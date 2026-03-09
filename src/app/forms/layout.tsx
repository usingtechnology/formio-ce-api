import type { ReactNode } from 'react';
import { AppShell } from '@/next/AppShell';
import { RequireAuth } from '@/next/RequireAuth';

export default function FormsLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth>
      <AppShell>{children}</AppShell>
    </RequireAuth>
  );
}
