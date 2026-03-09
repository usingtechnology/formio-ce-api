'use client';

import { PageLoading } from '@/next/PageLoading';
import dynamic from 'next/dynamic';

const SubmissionViewPage = dynamic(
  () => import('@/next/pages/SubmissionViewPage').then((module) => module.SubmissionViewPage),
  { ssr: false, loading: () => <PageLoading /> }
);

export default function SubmissionViewPageRoute() {
  return <SubmissionViewPage />;
}
