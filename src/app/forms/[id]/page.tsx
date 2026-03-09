'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const FormEditPage = dynamic(
  () => import('@/next/pages/FormEditPage').then((module) => module.FormEditPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function EditFormPageRoute() {
  return <FormEditPage />;
}
