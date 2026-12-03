import { notFound, redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getLocalDateString } from '@/lib/dates/timezone';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getBookDetail } from '@/modules/library/service';
import { BookDetailClient } from '@/modules/library/components/book-detail-client';

export const dynamic = 'force-dynamic';

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const { bookId } = await params;
  const [{ settings }, detail] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getBookDetail(supabase, user.id, bookId),
  ]);

  if (!detail.book) {
    notFound();
  }

  const todayStr = getLocalDateString(settings.timezone);

  return (
    <>
      <PageHeader
        eyebrow="04 · Perpustakaan Pribadi"
        title={detail.book.title}
        description={`Karya ${detail.book.author}${detail.book.category ? ` · ${detail.book.category}` : ''}`}
      />
      <BookDetailClient
        todayStr={todayStr}
        book={detail.book}
        sessions={detail.sessions}
        notes={detail.notes}
      />
    </>
  );
}
