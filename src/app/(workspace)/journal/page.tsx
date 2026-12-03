import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getJournalOverview } from '@/modules/journal/service';
import { JournalClient } from '@/modules/journal/components/journal-client';

export const dynamic = 'force-dynamic';

export default async function JournalPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const [{ settings }, overview] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getJournalOverview(supabase, user.id),
  ]);

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="07 · Refleksi & Ide"
        title="Jurnal Pengetahuan"
        description="Ruang tenang untuk refleksi harian, gagasan orisinal, dan sintesis pengetahuan dalam format Markdown."
      />
      <JournalClient
        todayStr={todayStr}
        entries={overview.entries}
        knowledgeNotes={overview.knowledgeNotes}
        tags={overview.tags}
        subjects={overview.subjects}
        books={overview.books}
      />
    </>
  );
}
