import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getAnalyticsOverview } from '@/modules/analytics/service';
import { AnalyticsClient } from '@/modules/analytics/components/analytics-client';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const { settings } = await getUserIdentityContext(supabase, user.id);
  const todayStr = getLocalDateString(settings.timezone);
  const overview = await getAnalyticsOverview(supabase, user.id, todayStr, settings);

  return (
    <>
      <PageHeader
        eyebrow="08 · Laporan Perkembangan"
        title="Analitik & Evaluasi"
        description="Laporan berbasis data nyata untuk meninjau konsistensi, pembelajaran, bacaan, kebugaran, dan refleksi berkala."
      />
      <AnalyticsClient overview={overview} />
    </>
  );
}
