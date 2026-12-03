import { describe, expect, it } from 'vitest';
import { calculatePaceSecondsPerKm, formatPace } from '../pace';

describe('physical pace calculator', () => {
  it('menghitung pace per km dari jarak dan durasi', () => {
    // 5 km dalam 25 menit (1500 detik) = 300 detik/km (5:00 /km)
    const pace = calculatePaceSecondsPerKm(5, 1500);
    expect(pace).toBe(300);
    expect(formatPace(pace)).toBe('5:00 /km');
  });

  it('mengembalikan null jika jarak tidak diisi', () => {
    expect(calculatePaceSecondsPerKm(null, 1500)).toBeNull();
    expect(formatPace(null)).toBe('—');
  });
});
