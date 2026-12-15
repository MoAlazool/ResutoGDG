import { redirect } from 'next/navigation';

export default async function PreviousMcpAuthorizePage({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  const { request } = await searchParams;
  redirect(`/connect/mcp?request=${encodeURIComponent(request ?? '')}`);
}
