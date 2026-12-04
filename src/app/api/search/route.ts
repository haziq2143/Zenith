import { NextResponse, type NextRequest } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/supabase/server';

export interface GlobalSearchResultItem {
  id: string;
  kind: 'book' | 'note' | 'journal' | 'journal_link' | 'competition' | 'task';
  title: string;
  subtitle: string;
  href: string;
  external?: boolean;
}

export async function GET(request: NextRequest) {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rawQ = request.nextUrl.searchParams.get('q')?.trim() ?? '';
  if (rawQ.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const pattern = `%${rawQ.replace(/[%_]/g, '')}%`;

  const [
    { data: books },
    { data: notes },
    { data: entries },
    { data: links },
    { data: competitions },
    { data: tasks },
  ] = await Promise.all([
    supabase
      .from('books')
      .select('id, title, author')
      .eq('user_id', user.id)
      .or(`title.ilike.${pattern},author.ilike.${pattern}`)
      .limit(5),
    supabase
      .from('knowledge_notes')
      .select('id, title, category, subject_id')
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .ilike('title', pattern)
      .limit(5),
    supabase
      .from('journal_entries')
      .select('id, title, entry_date')
      .eq('user_id', user.id)
      .eq('is_archived', false)
      .ilike('title', pattern)
      .limit(5),
    supabase
      .from('learning_journal_links')
      .select('id, title, url, subject_id')
      .eq('user_id', user.id)
      .or(`title.ilike.${pattern},url.ilike.${pattern}`)
      .limit(5),
    supabase
      .from('competitions')
      .select('id, title, organizer, category')
      .eq('user_id', user.id)
      .or(`title.ilike.${pattern},organizer.ilike.${pattern},category.ilike.${pattern}`)
      .limit(5),
    supabase
      .from('tasks')
      .select('id, title, due_date, priority')
      .eq('user_id', user.id)
      .ilike('title', pattern)
      .limit(5),
  ]);

  const results: GlobalSearchResultItem[] = [
    ...((books ?? []) as Array<{ id: string; title: string; author: string }>).map(
      (b) => ({
        id: `book-${b.id}`,
        kind: 'book' as const,
        title: b.title,
        subtitle: `Buku · ${b.author}`,
        href: `/library/${b.id}`,
      })
    ),
    ...(
      (notes ?? []) as Array<{
        id: string;
        title: string;
        category: string;
        subject_id: string | null;
      }>
    ).map((n) => ({
      id: `note-${n.id}`,
      kind: 'note' as const,
      title: n.title,
      subtitle: `Catatan (${n.category})`,
      href: n.subject_id ? `/learning/${n.subject_id}` : '/journal',
    })),
    ...(
      (entries ?? []) as Array<{ id: string; title: string; entry_date: string }>
    ).map((e) => ({
      id: `entry-${e.id}`,
      kind: 'journal' as const,
      title: e.title,
      subtitle: `Jurnal · ${e.entry_date}`,
      href: '/journal',
    })),
    ...(
      (links ?? []) as Array<{
        id: string;
        title: string | null;
        url: string;
        subject_id: string;
      }>
    ).map((l) => ({
      id: `link-${l.id}`,
      kind: 'journal_link' as const,
      title: l.title?.trim() || l.url,
      subtitle: 'Link Jurnal Akademik',
      href: l.url,
      external: true,
    })),
    ...(
      (competitions ?? []) as Array<{
        id: string;
        title: string;
        organizer: string | null;
        category: string | null;
      }>
    ).map((c) => ({
      id: `competition-${c.id}`,
      kind: 'competition' as const,
      title: c.title,
      subtitle: ['Lomba', c.organizer, c.category].filter(Boolean).join(' · '),
      href: '/tasks?tab=competitions',
    })),
    ...(
      (tasks ?? []) as Array<{
        id: string;
        title: string;
        due_date: string | null;
        priority: string;
      }>
    ).map((t) => {
      const priorityLabel =
        t.priority === 'critical'
          ? 'Kritis'
          : t.priority === 'high'
          ? 'Tinggi'
          : t.priority === 'low'
          ? 'Rendah'
          : 'Sedang';
      return {
        id: `task-${t.id}`,
        kind: 'task' as const,
        title: t.title,
        subtitle: t.due_date
          ? `Tugas · Tenggat ${t.due_date}`
          : `Tugas · Prioritas ${priorityLabel}`,
        href: '/tasks',
      };
    }),
  ];

  return NextResponse.json({ results });
}
