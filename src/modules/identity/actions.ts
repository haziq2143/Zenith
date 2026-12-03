'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthenticatedUser } from '@/lib/supabase/server';
import { formatZodError, type ActionResult } from '@/lib/validation/common';
import { profileUpdateSchema, userSettingsUpdateSchema } from './schemas';
import { exportAllUserData } from './service';
import type { Profile, UserSettings } from '@/types/database';

export async function updateProfileAction(
  rawInput: unknown
): Promise<ActionResult<Profile>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid. Silakan login kembali.' };
  }

  const parsed = profileUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const { data, error } = await supabase
    .from('profiles')
    .upsert({
      id: user.id,
      full_name: parsed.data.full_name,
      bio: parsed.data.bio ?? null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return {
      success: false,
      error: `Gagal memperbarui profil${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/settings');
  return {
    success: true,
    data: data as Profile,
    message: 'Profil berhasil diperbarui.',
  };
}

export async function updateUserSettingsAction(
  rawInput: unknown
): Promise<ActionResult<UserSettings>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid. Silakan login kembali.' };
  }

  const parsed = userSettingsUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { success: false, ...formatZodError(parsed.error) };
  }

  const { data, error } = await supabase
    .from('user_settings')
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
      error: `Gagal memperbarui preferensi${error?.message ? `: ${error.message}` : '.'}`,
    };
  }

  revalidatePath('/');
  revalidatePath('/schedule');
  revalidatePath('/analytics');
  revalidatePath('/settings');

  return {
    success: true,
    data: data as UserSettings,
    message: 'Preferensi berhasil disimpan.',
  };
}

export async function exportPersonalDataAction(): Promise<ActionResult<string>> {
  const { supabase, user } = await requireAuthenticatedUser();
  if (!supabase || !user) {
    return { success: false, error: 'Sesi tidak valid.' };
  }

  const payload = await exportAllUserData(supabase, user.id);
  return {
    success: true,
    data: JSON.stringify(payload, null, 2),
    message: 'Arsip data pribadi siap diunduh.',
  };
}
