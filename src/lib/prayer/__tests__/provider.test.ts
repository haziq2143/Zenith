import { describe, expect, it } from 'vitest';
import { calculateLocalPrayerTimes, findNextPrayer } from '../provider';

describe('prayer provider', () => {
  it('menghitung kelima waktu salat untuk Jakarta dengan metode Kemenag', () => {
    const res = calculateLocalPrayerTimes({
      dateStr: '2026-12-02',
      latitude: -6.2088,
      longitude: 106.8456,
      method: 'kemenag',
      madhab: 'shafi',
      timezone: 'Asia/Jakarta',
    });

    expect(res.items.map((i) => i.name)).toEqual([
      'Subuh',
      'Zuhur',
      'Asar',
      'Magrib',
      'Isya',
    ]);
    for (const item of res.items) {
      expect(item.time).toMatch(/^\d{2}:\d{2}$/);
    }
    expect(res.subuh < res.zuhur).toBe(true);
    expect(res.zuhur < res.asar).toBe(true);
    expect(res.asar < res.magrib).toBe(true);
    expect(res.magrib < res.isya).toBe(true);
  });

  it('menentukan waktu salat berikutnya berdasarkan jam sekarang', () => {
    const items = [
      { name: 'Subuh' as const, time: '04:10' },
      { name: 'Zuhur' as const, time: '11:45' },
      { name: 'Asar' as const, time: '15:10' },
      { name: 'Magrib' as const, time: '17:55' },
      { name: 'Isya' as const, time: '19:08' },
    ];
    const noonUtc = new Date('2026-12-02T05:00:00Z'); // 12:00 WIB
    const next = findNextPrayer(items, 'Asia/Jakarta', noonUtc);
    expect(next?.name).toBe('Asar');
  });
});
