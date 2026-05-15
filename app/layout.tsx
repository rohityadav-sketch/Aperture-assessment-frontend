import './globals.css';
import type { Metadata } from 'next';
import { Providers } from './providers';
import Link from 'next/link';
import { DEMO_ORG_ID } from '@/lib/config';

export const metadata: Metadata = {
  title: 'Aperture — Image Pipelines',
  description: 'Bulk image processing for creative teams.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}

function Header() {
  return (
    <header className="border-b border-ink-200">
      <div className="max-w-[1400px] mx-auto px-8 py-5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <span className="aperture-mark text-ink-900 group-hover:text-amber-400 transition-colors" />
          <span className="font-display text-2xl tracking-tightest text-ink-900">
            Aperture
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink href="/">Jobs</NavLink>
          <NavLink href="/jobs/new">New job</NavLink>
          <NavLink href="/developer">Developer</NavLink>
          <NavLink href="/admin/review">Admin</NavLink>
        </nav>

        <div className="flex items-center gap-2 text-xs font-mono text-ink-400">
          <span className="w-1.5 h-1.5 rounded-full bg-sage" />
          {DEMO_ORG_ID}
        </div>
      </div>
    </header>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="px-4 py-1.5 text-sm tracking-tight text-ink-600 hover:text-ink-900 hover:bg-ink-100 transition-colors"
    >
      {children}
    </Link>
  );
}

function Footer() {
  return (
    <footer className="border-t border-ink-200 mt-24">
      <div className="max-w-[1400px] mx-auto px-8 py-8 flex items-center justify-between text-xs font-mono text-ink-400">
        <span>APERTURE / DEMO BUILD</span>
        <span>presigned uploads · sqs-driven pipeline · marketplace v1</span>
      </div>
    </footer>
  );
}
