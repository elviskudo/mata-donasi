import type { Metadata } from 'next';
import { Roboto } from 'next/font/google';
import './globals.css';
import Script from 'next/script';

const roboto = Roboto({
  subsets: ['latin'],
  weight: ['400', '500', '700', '900'],
  variable: '--font-roboto'
});

export const metadata: Metadata = {
  title: 'MataDonasi - Bantu Mereka Bangkit',
  description: 'Platform donasi terpercaya.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className={roboto.className}>
        {children}
      </body>
    </html>
  );
}
