import { redirect } from 'next/navigation';

export default async function PreviousMcpConsentPage({ params, searchParams }: {
  params: Promise<{ orgId: string }>; searchParams: Promise<{ request?: string }>;
}) {
  const [{ orgId }, { request }] = await Promise.all([params, searchParams]);
  redirect(`/connect/mcp?request=${encodeURIComponent(request ?? '')}&org=${encodeURIComponent(orgId)}`);
}
