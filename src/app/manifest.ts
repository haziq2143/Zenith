import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ZENITH — Sistem Pengelolaan Hidup & Pertumbuhan Pribadi',
    short_name: 'ZENITH',
    description:
      'Sistem pribadi untuk menata waktu, menumbuhkan pengetahuan, membangun disiplin, dan mengukur perkembangan bermakna.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF8F4',
    theme_color: '#14213D',
    lang: 'id',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
