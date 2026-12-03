'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, type ActionResult } from '@/lib/validation/common';
import { prayerPreferencesSchema } from './schemas';
import type { PrayerPreferences } from '@/types/database';

export async function updatePrayerPreferencesAction(
  rawInput: unknown
): Promise<ActionResult<PrayerPreferences>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid. Silakan login kembali.' };
  }

  const parsed = prayerPreferencesSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const { data, error } = await supabase
    .from('prayer_preferences')
    .upsert(
      {
        user_id: user.id,
        ...parsed.data,
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal menyimpan pengaturan waktu salat${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/settings');

  return {
    success: true,
    data: data as PrayerPreferences,
    message: 'Pengaturan waktu salat berhasil diperbarui.',
  };
}
