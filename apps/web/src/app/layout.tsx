import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AppStoreProvider } from '@/context/app-store';
import { PwaRegistrar } from '@/components/pwa-registrar';
import { PwaInstallBanner } from '@/components/pwa-install-banner';

export const metadata: Metadata = {
  title: 'Cuen-tita · Tu dinero, bajo control',
  description:
    'Control de gastos e ingresos personal y empresarial (iOS, Android y Web) con Face ID, huella, patrón 3×3 y sincronización de cuenta.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Cuen-tita',
  appleWebApp: {
    capable: true,
    title: 'Cuen-tita',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/assets/universe/logo_circle.png',
    apple: '/assets/universe/logo_circle.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#080b12',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <body className="min-h-[100dvh] font-sans antialiased selection:bg-[var(--app-accent)] selection:text-[var(--app-accent-ink)]">
        <PwaRegistrar />
        <AppStoreProvider>{children}</AppStoreProvider>
        <PwaInstallBanner />
      </body>
    </html>
  );
}
