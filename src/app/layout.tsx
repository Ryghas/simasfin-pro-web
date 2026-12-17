import type {Metadata} from 'next';
import {Inter} from 'next/font/google';

import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: {default: 'SimasFin PRO', template: '%s | SimasFin PRO'},
  description:
    'Loan Origination System Sinarmas Multifinance untuk analisa dan persetujuan kredit mobil dan motor.',
};

export default function RootLayout({children}: LayoutProps<'/'>) {
  return (
    <html lang="id" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
