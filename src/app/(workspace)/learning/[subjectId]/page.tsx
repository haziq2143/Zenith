import { notFound, redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getLearningSubjectDetail } from '@/modules/learning/service';
import { SubjectDetailClient } from '@/modules/learning/components/subject-detail-client';

export const dynamic = 'force-dynamic';

export default async function LearningSubjectDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const { subjectId } = await params;
  const [{ settings }, detail] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getLearningSubjectDetail(supabase, user.id, subjectId),
  ]);

  if (!detail.subject) {
    notFound();
  }

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="03 · Akademi Belajar"
        title={detail.subject.name}
        description={detail.subject.description ?? 'Jalur belajar, topik terstruktur, dan catatan sesi.'}
      />
      <SubjectDetailClient
        todayStr={todayStr}
        subject={detail.subject}
        paths={detail.paths}
        topics={detail.topics}
        sessions={detail.sessions}
        notes={detail.notes}
        journalLinks={detail.journalLinks}
        books={detail.books}
      />
    </>
  );
}
