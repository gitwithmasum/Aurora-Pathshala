import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeProvider } from '@/lib/theme-context';
import { AuthProvider } from '@/lib/auth-context';
import { AcademicProvider } from '@/lib/academic-context';
import { ServiceWorkerRegister } from '@/components/pwa/ServiceWorkerRegister';

export const viewport: Viewport = {
  themeColor: '#0F969C',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  metadataBase: new URL('https://aurora-pathshala.vercel.app'),
  title: {
    default: 'Aurora Pathshala',
    template: '%s | Aurora Pathshala',
  },
  applicationName: 'Aurora Pathshala',
  description: 'Aurora Pathshala — Enterprise grade School Operating System with Apple-inspired glassmorphic UI and comprehensive institutional management.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Aurora Pathshala',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/icons/icon-192x192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
  manifest: '/manifest.json',
  openGraph: {
    title: 'Aurora Pathshala',
    description: 'Aurora Pathshala',
    siteName: 'Aurora Pathshala',
    images: [
      {
        url: '/logos/aurora_pathshala_brand.png',
        width: 2560,
        height: 852,
        alt: 'Aurora Pathshala',
      },
    ],
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased selection:bg-teal-500 selection:text-white">
        <ServiceWorkerRegister />
        <ThemeProvider>
          <AuthProvider>
            <AcademicProvider>{children}</AcademicProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
