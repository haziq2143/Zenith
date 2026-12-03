import type { Metadata, Viewport } from 'next';
import '@fontsource/newsreader/400.css';
import '@fontsource/newsreader/500.css';
import '@fontsource/newsreader/600.css';
import '@fontsource/newsreader/700.css';
import '@fontsource/newsreader/400-italic.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'ZENITH — Sistem Pengelolaan Hidup & Pertumbuhan Pribadi',
    template: '%s · ZENITH',
  },
  description:
    'Sistem pribadi untuk menata waktu, menumbuhkan pengetahuan, membangun disiplin, dan mengukur perkembangan bermakna.',
  appleWebApp: {
    capable: true,
    title: 'ZENITH',
    statusBarStyle: 'default',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#14213D',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] antialiased selection:bg-[var(--gold-100)] selection:text-[var(--navy-900)]">
        {children}
      </body>
    </html>
  );
}
