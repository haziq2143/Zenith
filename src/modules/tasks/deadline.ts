import type { BadgeTone } from '@/components/ui/badge';

export interface DeadlineInfo {
  diffDays: number;
  label: string;
  tone: BadgeTone;
  isOverdue: boolean;
}

/**
 * Menghitung selisih hari (kalender) antara targetDate dan todayStr serta menghasilkan label editorial.
 */
export function getDeadlineInfo(
  targetDate: string | null | undefined,
  todayStr: string
): DeadlineInfo | null {
  if (!targetDate) return null;

  const [ty, tm, td] = targetDate.split('-').map(Number);
  const [ny, nm, nd] = todayStr.split('-').map(Number);
  const targetUtc = Date.UTC(ty || 2026, (tm || 1) - 1, td || 1);
  const todayUtc = Date.UTC(ny || 2026, (nm || 1) - 1, nd || 1);
  const diffDays = Math.round((targetUtc - todayUtc) / 86_400_000);

  if (diffDays < 0) {
    return {
      diffDays,
      label: `Terlewat ${Math.abs(diffDays)} hari`,
      tone: 'burgundy',
      isOverdue: true,
    };
  }
  if (diffDays === 0) {
    return {
      diffDays: 0,
      label: 'Hari ini',
      tone: 'burgundy',
      isOverdue: false,
    };
  }
  if (diffDays <= 3) {
    return {
      diffDays,
      label: `H-${diffDays}`,
      tone: 'gold',
      isOverdue: false,
    };
  }
  if (diffDays <= 7) {
    return {
      diffDays,
      label: `H-${diffDays}`,
      tone: 'navy',
      isOverdue: false,
    };
  }
  return {
    diffDays,
    label: `H-${diffDays}`,
    tone: 'neutral',
    isOverdue: false,
  };
}
