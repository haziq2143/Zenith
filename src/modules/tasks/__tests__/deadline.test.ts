import { describe, expect, it } from 'vitest';
import { getDeadlineInfo } from '../deadline';

describe('getDeadlineInfo', () => {
  it('mengembalikan null saat tanggal kosong', () => {
    expect(getDeadlineInfo(null, '2026-12-04')).toBeNull();
    expect(getDeadlineInfo(undefined, '2026-12-04')).toBeNull();
  });

  it('menghitung tenggat hari ini, <= 3 hari (gold), dan <= 7 hari (navy)', () => {
    expect(getDeadlineInfo('2026-12-04', '2026-12-04')).toEqual({
      diffDays: 0,
      label: 'Hari ini',
      tone: 'burgundy',
      isOverdue: false,
    });

    expect(getDeadlineInfo('2026-12-05', '2026-12-04')).toEqual({
      diffDays: 1,
      label: 'H-1',
      tone: 'gold',
      isOverdue: false,
    });

    expect(getDeadlineInfo('2026-12-07', '2026-12-04')).toEqual({
      diffDays: 3,
      label: 'H-3',
      tone: 'gold',
      isOverdue: false,
    });

    expect(getDeadlineInfo('2026-12-10', '2026-12-04')).toEqual({
      diffDays: 6,
      label: 'H-6',
      tone: 'navy',
      isOverdue: false,
    });
  });

  it('menghitung tenggat lewat sebagai burgundy dengan isOverdue = true', () => {
    expect(getDeadlineInfo('2026-12-02', '2026-12-04')).toEqual({
      diffDays: -2,
      label: 'Terlewat 2 hari',
      tone: 'burgundy',
      isOverdue: true,
    });
  });

  it('menghitung tenggat > 7 hari sebagai neutral', () => {
    expect(getDeadlineInfo('2026-12-14', '2026-12-04')).toEqual({
      diffDays: 10,
      label: 'H-10',
      tone: 'neutral',
      isOverdue: false,
    });
  });
});
