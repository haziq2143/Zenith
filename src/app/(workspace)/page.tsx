import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatIndonesianDate, getIndonesianGreeting } from '@/lib/dates/timezone';
import { getCommandCenterData } from '@/modules/command-center/service';
import { CommandCenterClient } from '@/modules/command-center/components/command-center-client';

export const dynamic = 'force-dynamic';

export default async function CommandCenterPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const data = await getCommandCenterData(supabase, user.id, user.email ?? '');
  const greeting = getIndonesianGreeting(data.timezone);
  const formattedDate = formatIndonesianDate(data.todayStr);

  return (
    <CommandCenterClient
      data={data}
      greeting={greeting}
      formattedDate={formattedDate}
    />
  );
}
