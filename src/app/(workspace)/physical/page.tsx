import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getPhysicalOverview } from '@/modules/physical/service';
import { PhysicalClient } from '@/modules/physical/components/physical-client';

export const dynamic = 'force-dynamic';

export default async function PhysicalPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const [{ settings }, overview] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getPhysicalOverview(supabase, user.id),
  ]);

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="06 · Lari & Latihan"
        title="Pengembangan Fisik"
        description="Catat sesi lari, kalkulasi pace, serta latihan kekuatan untuk menjaga vitalitas jangka panjang."
      />
      <PhysicalClient
        todayStr={todayStr}
        runningSessions={overview.runningSessions}
        workoutSessions={overview.workoutSessions}
        stats={overview.stats}
      />
    </>
  );
}
