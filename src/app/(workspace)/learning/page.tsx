import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getLearningOverview } from '@/modules/learning/service';
import { LearningOverviewClient } from '@/modules/learning/components/learning-overview-client';

export const dynamic = 'force-dynamic';

export default async function LearningPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const [{ settings }, overview] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getLearningOverview(supabase, user.id),
  ]);

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="03 · Kurikulum Pribadi"
        title="Akademi Belajar"
        description="Kelola bidang ilmu, jalur pembelajaran terstruktur, topik dan subtopik, serta dokumentasi sesi belajar."
      />
      <LearningOverviewClient
        todayStr={todayStr}
        subjects={overview.subjects}
        recentSessions={overview.recentSessions}
        learningNotes={overview.learningNotes}
        journalLinks={overview.journalLinks}
        books={overview.books}
      />
    </>
  );
}
