import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getHabitsAndGoalsOverview } from '@/modules/habits/service';
import { HabitsClient } from '@/modules/habits/components/habits-client';

export const dynamic = 'force-dynamic';

export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const params = await searchParams;
  const { settings } = await getUserIdentityContext(supabase, user.id);
  const todayStr = getLocalDateString(settings.timezone);
  const selectedDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) && params.date <= todayStr
      ? params.date
      : todayStr;

  const { habitsWithStats, archivedHabits, goals } = await getHabitsAndGoalsOverview(
    supabase,
    user.id,
    selectedDate
  );

  return (
    <>
      <PageHeader
        eyebrow="05 · Disiplin Harian"
        title="Kebiasaan & Target"
        description="Bangun konsistensi yang tenang dan terukur berdasarkan ritme frekuensi Anda."
      />
      <HabitsClient
        todayStr={todayStr}
        selectedDate={selectedDate}
        habitsWithStats={habitsWithStats}
        archivedHabits={archivedHabits}
        goals={goals}
      />
    </>
  );
}
