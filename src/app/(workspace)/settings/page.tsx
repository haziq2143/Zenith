import { redirect } from 'next/navigation';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { PageHeader } from '@/components/layout/page-header';
import { getUserIdentityContext } from '@/modules/identity/service';
import { getPrayerPreferences, getPrayerScheduleForDate } from '@/modules/prayer/service';
import { SettingsClient } from '@/modules/identity/components/settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) redirect('/login');

  const [{ profile, settings }, prayerPreferences, prayerPreview] = await Promise.all([
    getUserIdentityContext(supabase, user.id),
    getPrayerPreferences(supabase, user.id),
    getPrayerScheduleForDate(supabase, user.id),
  ]);

  return (
    <>
      <PageHeader
        eyebrow="09 · Preferensi & Privasi"
        title="Pengaturan Sistem"
        description="Kelola profil pribadi, zona waktu, target evaluasi bulanan, lokasi waktu salat, dan ekspor data Anda."
      />
      <SettingsClient
        profile={profile}
        settings={settings}
        prayerPreferences={prayerPreferences}
        prayerPreview={prayerPreview}
        userEmail={user.email ?? ''}
      />
    </>
  );
}
