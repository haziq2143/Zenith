import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  Feather,
  GraduationCap,
  LineChart,
  Settings,
  Trophy,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  eyebrow: string;
  icon: LucideIcon;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    href: '/',
    label: 'Pusat Kendali',
    shortLabel: 'Pusat',
    eyebrow: '01 · Ringkasan Harian',
    icon: Compass,
  },
  {
    href: '/schedule',
    label: 'Manajemen Jadwal',
    shortLabel: 'Jadwal',
    eyebrow: '02 · Perencanaan Waktu',
    icon: CalendarDays,
  },
  {
    href: '/learning',
    label: 'Akademi Belajar',
    shortLabel: 'Belajar',
    eyebrow: '03 · Kurikulum Pribadi',
    icon: GraduationCap,
  },
  {
    href: '/library',
    label: 'Perpustakaan',
    shortLabel: 'Pustaka',
    eyebrow: '04 · Bacaan & Kutipan',
    icon: BookOpen,
  },
  {
    href: '/habits',
    label: 'Kebiasaan & Target',
    shortLabel: 'Habit',
    eyebrow: '05 · Disiplin Harian',
    icon: CheckSquare,
  },
  {
    href: '/physical',
    label: 'Fisik & Kebugaran',
    shortLabel: 'Fisik',
    eyebrow: '06 · Lari & Latihan',
    icon: Activity,
  },
  {
    href: '/journal',
    label: 'Jurnal Pengetahuan',
    shortLabel: 'Jurnal',
    eyebrow: '07 · Refleksi & Ide',
    icon: Feather,
  },
  {
    href: '/analytics',
    label: 'Analitik & Evaluasi',
    shortLabel: 'Analitik',
    eyebrow: '08 · Laporan Perkembangan',
    icon: LineChart,
  },
  {
    href: '/tasks',
    label: 'Lomba & Tugas',
    shortLabel: 'Tugas',
    eyebrow: '09 · Kompetisi & Deliverable',
    icon: Trophy,
  },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  href: '/settings',
  label: 'Pengaturan',
  shortLabel: 'Setelan',
  eyebrow: '10 · Preferensi & Privasi',
  icon: Settings,
};
