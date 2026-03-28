import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'CyberGuard AI',
  description: 'AI-Powered Security Operations Platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body suppressHydrationWarning className={`${inter.className} bg-slate-950 text-slate-50 min-h-screen antialiased selection:bg-indigo-500/30`}>
        {children}
      </body>
    </html>
  );
}
