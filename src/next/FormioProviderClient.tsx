'use client';

import { FormioProvider } from '@formio/react';
import type { ReactNode } from 'react';

export function FormioProviderClient({
  baseUrl,
  children,
}: {
  baseUrl: string;
  children: ReactNode;
}) {
  return (
    <FormioProvider baseUrl={baseUrl} projectUrl={baseUrl}>
      {children}
    </FormioProvider>
  );
}
