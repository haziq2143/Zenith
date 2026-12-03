import { CalculationMethod, Madhab, type CalculationParameters } from 'adhan';
import type { PrayerCalculationMethod, PrayerMadhab } from '@/types/database';

export interface PrayerMethodOption {
  value: PrayerCalculationMethod;
  label: string;
  description: string;
}

export const PRAYER_METHOD_OPTIONS: PrayerMethodOption[] = [
  {
    value: 'kemenag',
    label: 'Kemenag RI / MABIMS (Subuh 20°, Isya 18°)',
    description: 'Standar Kementerian Agama Republik Indonesia & Asia Tenggara.',
  },
  {
    value: 'singapore',
    label: 'MUIS Singapura (Subuh 20°, Isya 18°)',
    description: 'Majlis Ugama Islam Singapura.',
  },
  {
    value: 'mwl',
    label: 'Muslim World League (MWL)',
    description: 'Standar internasional (Subuh 18°, Isya 17°).',
  },
  {
    value: 'isna',
    label: 'ISNA (Amerika Utara)',
    description: 'Islamic Society of North America (15° / 15°).',
  },
  {
    value: 'egypt',
    label: 'Egyptian General Authority',
    description: 'Standar Mesir & sebagian Afrika (19.5° / 17.5°).',
  },
  {
    value: 'makkah',
    label: 'Umm Al-Qura (Makkah)',
    description: 'Standar Arab Saudi.',
  },
  {
    value: 'karachi',
    label: 'University of Islamic Sciences, Karachi',
    description: 'Standar Asia Selatan (18° / 18°).',
  },
  {
    value: 'tehran',
    label: 'Institute of Geophysics, Tehran',
    description: 'Standar Tehran (17.7° / 14°).',
  },
  {
    value: 'turkey',
    label: 'Diyanet İşleri Başkanlığı (Turki)',
    description: 'Standar Turki.',
  },
];

export const PRAYER_CITY_PRESETS: Array<{
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
}> = [
  { label: 'Jakarta, Indonesia', latitude: -6.2088, longitude: 106.8456, timezone: 'Asia/Jakarta' },
  { label: 'Cilegon, Indonesia', latitude: -6.0174, longitude: 106.0538, timezone: 'Asia/Jakarta' },
  { label: 'Bandung, Indonesia', latitude: -6.9175, longitude: 107.6191, timezone: 'Asia/Jakarta' },
  { label: 'Yogyakarta, Indonesia', latitude: -7.7956, longitude: 110.3695, timezone: 'Asia/Jakarta' },
  { label: 'Surabaya, Indonesia', latitude: -7.2575, longitude: 112.7521, timezone: 'Asia/Jakarta' },
  { label: 'Medan, Indonesia', latitude: 3.5952, longitude: 98.6722, timezone: 'Asia/Jakarta' },
  { label: 'Makassar, Indonesia', latitude: -5.1477, longitude: 119.4327, timezone: 'Asia/Makassar' },
  { label: 'Denpasar, Indonesia', latitude: -8.6705, longitude: 115.2126, timezone: 'Asia/Makassar' },
  { label: 'Jayapura, Indonesia', latitude: -2.5916, longitude: 140.669, timezone: 'Asia/Jayapura' },
];

export function resolveCalculationParameters(
  method: PrayerCalculationMethod,
  madhab: PrayerMadhab
): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
    case 'kemenag':
    case 'singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'egypt':
      params = CalculationMethod.Egyptian();
      break;
    case 'makkah':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'turkey':
      params = CalculationMethod.Turkey();
      break;
    default:
      params = CalculationMethod.Singapore();
  }

  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}
