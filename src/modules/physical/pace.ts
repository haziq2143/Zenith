export function calculatePaceSecondsPerKm(
  distanceKm: number | null | undefined,
  durationSeconds: number
): number | null {
  if (!distanceKm || distanceKm <= 0 || durationSeconds <= 0) {
    return null;
  }
  return Math.round(durationSeconds / distanceKm);
}

export function formatPace(paceSecPerKm: number | null | undefined): string {
  if (!paceSecPerKm || paceSecPerKm <= 0) return '—';
  const mins = Math.floor(paceSecPerKm / 60);
  const secs = paceSecPerKm % 60;
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
}

export function formatSecondsAsClock(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
