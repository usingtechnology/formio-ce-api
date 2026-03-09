'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const FormListPage = dynamic(
  () => import('@/next/pages/FormListPage').then((module) => module.FormListPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function FormsPageRoute() {
  return <FormListPage />;
}
