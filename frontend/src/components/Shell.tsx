'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import clsx from 'clsx';
import { UserBadge, ProfileControl } from '@/lib/auth';
import ThemeToggle from '@/components/ThemeToggle';

type IconName =
  | 'dashboard' | 'folder' | 'upload' | 'landmark'
  | 'package' | 'bot' | 'download' | 'share' | 'settings'
  | 'menu' | 'close';

function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></>,
    landmark: <><path d="m3 9 9-6 9 6"/><path d="M4 10h16M5 10v9m4-9v9m6-9v9m4-9v9M3 21h18"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5v9l-9 5-9-5z"/><path d="M12 13v9"/></>,
    bot: <><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 3v4m-4 6h.01M16 13h.01M9 17h6M2 12h2m16 0h2"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v3h16v-3"/></>,
    share: <><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L7.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  };

  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}

const NAV: { href: string; icon: IconName; label: string }[] = [
  { href: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { href: '/vault', icon: 'folder', label: 'My Documents' },
  { href: '/upload', icon: 'upload', label: 'Upload Center' },
  { href: '/presets', icon: 'landmark', label: 'Govt Presets' },
  { href: '/packages', icon: 'package', label: 'Ready Packages' },
  { href: '/ai-tools', icon: 'bot', label: 'AI Tools' },
  { href: '/downloads', icon: 'download', label: 'Downloads' },
  { href: '/share', icon: 'share', label: 'Share Center' },
  { href: '/settings', icon: 'settings', label: 'Settings' },
];

const BOTTOM = NAV.filter((n) =>
  ['/dashboard', '/vault', '/upload', '/packages', '/ai-tools'].includes(n.href)
);

function Links({ onClick }: { onClick?: () => void }) {
  const path = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1">
      {NAV.map((n) => {
        const active = path === n.href || path.startsWith(n.href + '/');

        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onClick}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'group flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-all duration-200',
              active
                ? 'border-blue-100 bg-gradient-to-r from-blue-50 to-violet-50 font-semibold text-blue-700 shadow-sm dark:border-blue-900 dark:from-blue-950/60 dark:to-violet-950/40 dark:text-blue-300'
                : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-blue-700 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-blue-300'
            )}
          >
            <span className={clsx(
              'grid h-9 w-9 shrink-0 place-items-center rounded-lg transition-colors',
              active
                ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-800 dark:text-blue-300'
                : 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-blue-600 dark:bg-slate-800 dark:text-slate-400 dark:group-hover:bg-slate-700 dark:group-hover:text-blue-300'
            )}>
              <Icon name={n.icon} className="h-5 w-5" />
            </span>
            <span>{n.label}</span>
            {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-600" />}
          </Link>
        );
      })}
    </nav>
  );
}

const Logo = () => (
  <Link href="/dashboard" className="flex items-center gap-2.5">
    <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/20">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5M8 17h8"/>
      </svg>
    </span>
    <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
      GovDocs <span className="text-blue-600 dark:text-blue-400">AI</span>
    </span>
  </Link>
);

export function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="mb-7 px-2 pt-1"><Logo /></div>
        <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</div>
        <div className="flex-1 overflow-y-auto"><Links /></div>
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
          <UserBadge />
          <div className="min-w-0 text-xs">
            <div className="font-semibold text-slate-800 dark:text-slate-100">My account</div>
            <div className="text-slate-500 dark:text-slate-400">Email + Password</div>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 shadow-sm backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:ml-64 lg:px-10">
        <div className="lg:hidden"><Logo /></div>
        <div className="hidden text-sm font-medium text-slate-500 dark:text-slate-400 lg:block">Your document workspace</div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <ProfileControl />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open navigation menu"
            className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
          <div
            className="absolute right-0 top-0 h-full w-80 max-w-[88vw] animate-up overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation menu" className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
                <Icon name="close" className="h-5 w-5" />
              </button>
            </div>
            <Links onClick={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="px-4 pb-24 pt-5 sm:px-6 lg:ml-64 lg:px-10 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-6xl animate-up" key={path}>{children}</div>
      </main>

      <nav aria-label="Mobile navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-5px_20px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        {BOTTOM.map((n) => {
          const active = path === n.href || path.startsWith(n.href + '/');
          return (
            <Link
              key={n.href}
              href={n.href}
              aria-label={n.label}
              aria-current={active ? 'page' : undefined}
              className={clsx(
                'flex flex-col items-center gap-1 py-2 text-[10px] font-semibold transition-colors',
                active ? 'text-blue-700 dark:text-blue-300' : 'text-slate-500 dark:text-slate-400'
              )}
            >
              <Icon name={n.icon} className="h-5 w-5" />
              <span>{n.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
