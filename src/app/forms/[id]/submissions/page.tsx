'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const FormSubmissionsPage = dynamic(
  () => import('@/next/pages/FormSubmissionsPage').then((module) => module.FormSubmissionsPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function FormSubmissionsPageRoute() {
  return <FormSubmissionsPage />;
}
