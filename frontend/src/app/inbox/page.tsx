import { redirect } from 'next/navigation';

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  Object.entries(sp || {}).forEach(([k, v]) => {
    if (typeof v === 'string') qs.set(k, v);
  });
  const suffix = qs.toString();
  redirect(suffix ? `/messages?${suffix}` : '/messages');
}
