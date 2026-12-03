export const DEFAULT_TIMEZONE = 'Asia/Jakarta';

/**
 * Mengembalikan tanggal ISO (YYYY-MM-DD) saat ini berdasarkan zona waktu IANA pengguna.
 */
export function getLocalDateString(
  timeZone: string = DEFAULT_TIMEZONE,
  date: Date = new Date()
): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

/**
 * Mengembalikan jam & menit lokal (HH:MM) berdasarkan zona waktu IANA pengguna.
 */
export function getLocalTimeString(
  timeZone: string = DEFAULT_TIMEZONE,
  date: Date = new Date()
): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(11, 16);
  }
}

/**
 * Mengembalikan jam (0-23) di zona waktu pengguna untuk sapaan kontekstual.
 */
export function getLocalHour(timeZone: string = DEFAULT_TIMEZONE, date: Date = new Date()): number {
  const timeStr = getLocalTimeString(timeZone, date);
  const hour = Number(timeStr.split(':')[0]);
  return Number.isNaN(hour) ? date.getHours() : hour;
}

export function getIndonesianGreeting(timeZone: string = DEFAULT_TIMEZONE): string {
  const hour = getLocalHour(timeZone);
  if (hour >= 4 && hour < 11) return 'Selamat pagi';
  if (hour >= 11 && hour < 15) return 'Selamat siang';
  if (hour >= 15 && hour < 18) return 'Selamat sore';
  return 'Selamat malam';
}

export function formatIndonesianDate(dateInput: string | Date): string {
  const date = typeof dateInput === 'string' ? new Date(`${dateInput}T00:00:00`) : dateInput;
  if (Number.isNaN(date.getTime())) return String(dateInput);
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatShortDate(dateInput: string): string {
  const date = new Date(`${dateInput}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateInput;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function getWeekBounds(dateStr: string, weekStartsOn: number = 1): {
  start: string;
  end: string;
  days: string[];
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const currentDay = dt.getUTCDay();
  const diff = (currentDay - weekStartsOn + 7) % 7;
  const startDt = new Date(dt);
  startDt.setUTCDate(dt.getUTCDate() - diff);
  const start = startDt.toISOString().slice(0, 10);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return {
    start,
    end: days[6] ?? start,
    days,
  };
}

export function getMonthBounds(dateStr: string): {
  start: string;
  end: string;
} {
  const [y, m] = dateStr.split('-').map(Number);
  const year = y || 2026;
  const month = m || 1;
  const start = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const end = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  return { start, end };
}

export function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1)).getUTCDay();
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} mnt`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins === 0 ? `${hrs} jam` : `${hrs} jam ${mins} mnt`;
}
