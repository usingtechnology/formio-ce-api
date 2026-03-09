'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const FormNewPage = dynamic(
  () => import('@/next/pages/FormNewPage').then((module) => module.FormNewPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function NewFormPageRoute() {
  return <FormNewPage />;
}
