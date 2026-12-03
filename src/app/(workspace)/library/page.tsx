import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLibraryOverview } from '@/modules/library/service';
import { LibraryClient } from '@/modules/library/components/library-client';

export const dynamic = 'force-dynamic';

export default async function LibraryPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const { books, stats } = await getLibraryOverview(supabase, user.id);

  return (
    <>
      <PageHeader
        eyebrow="04 · Bacaan & Kutipan"
        title="Perpustakaan Pribadi"
        description="Kelola daftar bacaan, progres halaman, sesi membaca, kutipan berharga, serta ulasan pribadi."
      />
      <LibraryClient books={books} stats={stats} />
    </>
  );
}
