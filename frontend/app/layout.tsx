import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Ledgerline | Plan vs Actual',
  description: 'A clear monthly view of planned and actual spend.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
