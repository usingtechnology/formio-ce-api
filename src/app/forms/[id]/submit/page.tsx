'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const FormRenderPage = dynamic(
  () => import('@/next/pages/FormRenderPage').then((module) => module.FormRenderPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function FormSubmitPageRoute() {
  return <FormRenderPage />;
}
