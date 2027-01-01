import type { Metadata } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import { Suspense, type ReactNode } from 'react';
import { Nav } from '@/components/nav';
import './globals.css';

const body = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body' });
const code = IBM_Plex_Mono({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-code' });

export const metadata: Metadata = { title: 'Aptitude prep' };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${code.variable}`}>
      <body>
        <Suspense>
          <Nav />
        </Suspense>
        <main className="ml-[232px] min-[601px]:peer-data-collapsed:ml-16 phone:ml-0 phone:pb-[76px]">
          <Suspense>{children}</Suspense>
        </main>
      </body>
    </html>
  );
}
