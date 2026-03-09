import '@formio/js/dist/formio.full.min.css';
import '../index.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ClientProviders } from '../next/ClientProviders';

export const metadata: Metadata = {
  title: 'Formio Forms',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" />
      </head>
      <body>
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
