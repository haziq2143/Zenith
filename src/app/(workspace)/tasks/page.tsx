import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getTasksAndCompetitionsOverview } from '@/modules/tasks/service';
import { TasksClient } from '@/modules/tasks/components/tasks-client';

export const dynamic = 'force-dynamic';

export default async function TasksPage({
  searchParams,
}: {
  searchParams?: Promise<{ tab?: string }>;
}) {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const resolvedParams = searchParams ? await searchParams : {};
  const initialTab = resolvedParams.tab === 'competitions' ? 'competitions' : 'tasks';

  const [{ settings }, overview] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getTasksAndCompetitionsOverview(supabase, user.id),
  ]);

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="09 · Kompetisi & Deliverable"
        title="Manajemen Lomba & Tugas"
        description="Pantau tenggat pendaftaran dan submit lomba, pecah target menjadi deliverable konkret, serta kelola tugas harian Anda."
      />
      <TasksClient
        key={initialTab}
        initialTab={initialTab}
        todayStr={todayStr}
        competitions={overview.competitions}
        tasks={overview.tasks}
        subjects={overview.subjects}
      />
    </>
  );
}
