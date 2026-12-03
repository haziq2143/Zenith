import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString, getWeekBounds } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getPrayerScheduleForDate } from '@/modules/prayer/service';
import { getScheduleDataForRange } from '@/modules/schedule/service';
import { ScheduleClient } from '@/modules/schedule/components/schedule-client';

export const dynamic = 'force-dynamic';

export default async function SchedulePage({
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
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayStr;

  const week = getWeekBounds(selectedDate, settings.week_starts_on);

  const [scheduleData, prayerResult] = await Promise.all([
    getScheduleDataForRange(supabase, user.id, week.start, week.end),
    getPrayerScheduleForDate(supabase, user.id, selectedDate),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="02 · Perencanaan Waktu"
        title="Manajemen Jadwal"
        description="Atur blok waktu harian dan mingguan, aktivitas berulang, prioritas, serta waktu ibadah dalam satu tata letak terstruktur."
      />
      <ScheduleClient
        selectedDate={selectedDate}
        weekDays={week.days}
        activities={scheduleData.activities}
        categories={scheduleData.categories}
        goals={scheduleData.goals}
        prayerResult={prayerResult}
      />
    </>
  );
}
