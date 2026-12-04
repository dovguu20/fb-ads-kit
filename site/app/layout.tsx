import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import MetaPixel from '@/components/MetaPixel';
import './globals.css';

const manrope = Manrope({ variable: '--font-manrope', subsets: ['latin', 'cyrillic'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://SITE_DOMAIN'),
  title: 'BRAND_NAME — ищем моделей для Онлифанс',
  description: 'Онлайн-сотрудничество в сфере создания фото- и видеоконтента с обучением и поддержкой команды.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'BRAND_NAME — ищем моделей для Онлифанс',
    description: 'Создание фото- и видеоконтента с обучением и поддержкой BRAND_NAME.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'BRAND_NAME — ищем моделей для Онлифанс',
    description: 'Создание фото- и видеоконтента с обучением и поддержкой BRAND_NAME.',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className={manrope.variable}>
        {children}
        <MetaPixel />
      </body>
    </html>
  );
}
