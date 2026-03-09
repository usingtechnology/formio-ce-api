import { LoginPage } from '@/next/pages/LoginPage';

export default async function LoginRoutePage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const nextPath = typeof params.next === 'string'
    ? params.next
    : Array.isArray(params.next)
      ? params.next[0] ?? null
      : null;

  return <LoginPage nextPath={nextPath} />;
}
