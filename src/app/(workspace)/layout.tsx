import * as React from 'react';
import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/app-shell';
import { DEFAULT_TIMEZONE } from '@/lib/dates/timezone';

export const dynamic = 'force-dynamic';

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { supabase, user, unconfigured } = await requireAuthenticatedUser();

  if (unconfigured || !supabase || !user) {
    redirect('/login');
  }

  const [{ data: profile }, { data: settings }, { data: subjects }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('user_settings')
        .select('timezone')
        .eq('user_id', user.id)
        .maybeSingle(),
      supabase
        .from('learning_subjects')
        .select('id, name')
        .eq('user_id', user.id)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true }),
    ]);

  const displayName = profile?.full_name?.trim() || user.email?.split('@')[0] || 'Pengguna';

  return (
    <AppShell
      userDisplayName={displayName}
      userEmail={user.email ?? ''}
      timezone={settings?.timezone ?? DEFAULT_TIMEZONE}
      learningSubjects={(subjects ?? []) as Array<{ id: string; name: string }>}
    >
      {children}
    </AppShell>
  );
}
