import type { SupabaseClient } from '@supabase/supabase-js';
import type { RunningSession, WorkoutSession } from '@/types/database';

export async function getPhysicalOverview(
  supabase: SupabaseClient,
  userId: string
): Promise<{
  runningSessions: RunningSession[];
  workoutSessions: WorkoutSession[];
  stats: {
    totalRuns: number;
    totalDistanceKm: number;
    totalRunMinutes: number;
    totalWorkouts: number;
    totalWorkoutMinutes: number;
  };
}> {
  const [{ data: runsData }, { data: workoutsData }] = await Promise.all([
    supabase
      .from('running_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('workout_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const runningSessions = (runsData ?? []) as RunningSession[];
  const workoutSessions = (workoutsData ?? []) as WorkoutSession[];

  const totalDistanceKm = runningSessions.reduce(
    (acc, r) => acc + Number(r.distance_km ?? 0),
    0
  );
  const totalRunSeconds = runningSessions.reduce(
    (acc, r) => acc + (r.duration_seconds || 0),
    0
  );
  const totalWorkoutMinutes = workoutSessions.reduce(
    (acc, w) => acc + (w.duration_minutes || 0),
    0
  );

  return {
    runningSessions,
    workoutSessions,
    stats: {
      totalRuns: runningSessions.length,
      totalDistanceKm: Math.round(totalDistanceKm * 100) / 100,
      totalRunMinutes: Math.round(totalRunSeconds / 60),
      totalWorkouts: workoutSessions.length,
      totalWorkoutMinutes,
    },
  };
}
