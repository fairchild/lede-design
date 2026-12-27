import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ThemeProvider, ThemeScript } from '@/components/lede/theme-provider';
import { ToastProvider } from '@/components/lede/toast';
import { RouterLinks } from '@/components/router-link';
import './globals.css';

export const metadata: Metadata = { title: 'Lede on Next.js' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider surface="grouped" className="min-h-dvh">
          <ThemeScript />
          <RouterLinks>
            <ToastProvider>{children}</ToastProvider>
          </RouterLinks>
        </ThemeProvider>
      </body>
    </html>
  );
}
