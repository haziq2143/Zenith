import { z } from 'zod';
import { isoDateSchema } from '@/lib/validation/common';

export const runningSessionSchema = z.object({
  session_date: isoDateSchema,
  title: z.string().trim().max(120).optional().nullable(),
  distance_km: z.coerce.number().positive('Jarak harus lebih dari 0 km.').max(500).optional().nullable(),
  duration_minutes: z.coerce.number().int().min(0).max(1440),
  duration_seconds_extra: z.coerce.number().int().min(0).max(59).default(0),
  elevation_gain_m: z.coerce.number().int().nonnegative().max(15000).optional().nullable(),
  notes: z.string().trim().max(1500).optional().nullable(),
}).refine(
  (v) => v.duration_minutes * 60 + v.duration_seconds_extra > 0,
  { message: 'Durasi lari harus lebih dari 0 detik.', path: ['duration_minutes'] }
);

export const workoutExerciseSchema = z.object({
  name: z.string().trim().min(1, 'Nama gerakan wajib diisi.').max(100),
  sets: z.coerce.number().int().positive().max(100).optional().nullable(),
  reps: z.string().trim().max(30).optional().nullable(),
  weight_kg: z.coerce.number().nonnegative().max(1000).optional().nullable(),
});

export const workoutSessionSchema = z.object({
  session_date: isoDateSchema,
  workout_type: z.string().trim().min(1, 'Jenis latihan wajib diisi.').max(100),
  duration_minutes: z.coerce.number().int().positive('Durasi minimal 1 menit.').max(600),
  exercises_json: z.array(workoutExerciseSchema).default([]),
  perceived_effort: z.coerce.number().int().min(1).max(10).optional().nullable(),
  notes: z.string().trim().max(1500).optional().nullable(),
});
