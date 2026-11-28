import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/lib/theme-context';
import { AcademicProvider } from '@/lib/academic-context';

export const metadata: Metadata = {
  title: 'Aurora School Management OS — Complete School ERP Platform',
  description: 'Enterprise grade School Operating System with glassmorphic dual-theme UI and comprehensive operational management.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-teal-500 selection:text-white">
        <ThemeProvider>
          <AcademicProvider>{children}</AcademicProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
