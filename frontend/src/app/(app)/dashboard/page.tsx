'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, ErrorBox, Loading, Empty } from '@/components/ui';
import { PreviewModal, SmartDownload, ShareDialog, Thumb, useDocs } from '@/components/shared';
import { useQuery } from '@/lib/hooks';
import type { Activity, Doc, Folder } from '@/lib/types';
import { ago, bytes, catOf } from '@/lib/util';

function Glyph({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m16 16 4 4" /></>,
    upload: <><path d="M12 16V4m-5 5 5-5 5 5" /><path d="M4 16v4h16v-4" /></>,
    folder: <><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
    more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    grid: <><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="8" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /><rect x="13" y="13" width="8" height="8" rx="2" /></>,
  };
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name] || paths.file}</svg>;
}

function FolderVisual({ folder }: { folder: Folder }) {
  return (
    <div className="relative flex h-28 items-center justify-center overflow-hidden rounded-t-2xl bg-gradient-to-br from-amber-400/20 via-orange-500/10 to-violet-500/20">
      <div className="absolute -right-5 -top-8 h-28 w-28 rounded-full bg-violet-500/10 blur-2xl" />
      <svg viewBox="0 0 100 76" className="relative h-[76px] w-[100px] drop-shadow-xl" fill="none">
        <path d="M8 17a7 7 0 0 1 7-7h23l10 10h37a7 7 0 0 1 7 7v35a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7z" fill="#D97706" opacity=".9"/>
        <path d="M8 29a7 7 0 0 1 7-7h70a7 7 0 0 1 7 7v33a7 7 0 0 1-7 7H15a7 7 0 0 1-7-7z" fill="#F59E0B"/>
        <path d="M10 34h80l-8 28H18z" fill="#FBBF24" opacity=".55"/>
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const stats = useQuery<any>('/account/stats');
  const docs = useDocs();
  const folders = useQuery<Folder[]>('/folders');
  const acts = useQuery<Activity[]>('/activity?limit=8');
  const me = useQuery<any>('/account/me');

  const [prev, setPrev] = useState<Doc | null>(null);
  const [dl, setDl] = useState<Doc | null>(null);
  const [share, setShare] = useState<Doc | null>(null);
  const [search, setSearch] = useState('');

  if (stats.error) return <ErrorBox text={stats.error} retry={stats.reload} />;
  if (stats.loading || !stats.data) return <Loading />;

  const s = stats.data;
  const filteredDocs = (docs.data || []).filter(d => d.name.toLowerCase().includes(search.toLowerCase()));

  const cards = [
    { label: 'Total documents', value: s.documents, note: 'Stored in your vault', icon: 'file', color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'Storage used', value: bytes(s.bytes), note: 'Your document storage', icon: 'grid', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Prepared files', value: s.generatedThisMonth, note: 'Created this month', icon: 'spark', color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Share links', value: s.shares, note: 'Links created', icon: 'arrow', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
  ];

  const quick = [
    { href: '/upload', title: 'Upload documents', detail: 'Add files to your vault', icon: 'upload', tone: 'from-violet-500/20 to-indigo-500/5', color: 'text-violet-300' },
    { href: '/presets', title: 'Government presets', detail: 'Application-ready formats', icon: 'file', tone: 'from-cyan-500/20 to-blue-500/5', color: 'text-cyan-300' },
    { href: '/ai-tools', title: 'AI tools', detail: 'Prepare files intelligently', icon: 'spark', tone: 'from-fuchsia-500/20 to-violet-500/5', color: 'text-fuchsia-300' },
    { href: '/packages', title: 'Build ready ZIP', detail: 'Organize application files', icon: 'folder', tone: 'from-amber-500/20 to-orange-500/5', color: 'text-amber-300' },
  ];

  return (
    <div className="min-h-[calc(100vh-7rem)] space-y-8 text-slate-100">
      <section className="relative overflow-hidden rounded-3xl border border-violet-400/15 bg-[#171426] p-6 shadow-2xl shadow-violet-950/20 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-28 h-72 w-72 rounded-full bg-violet-600/20 blur-[90px]" />
        <div className="pointer-events-none absolute bottom-[-100px] left-1/3 h-56 w-56 rounded-full bg-indigo-500/15 blur-[80px]" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1 text-xs font-semibold text-violet-200">
              <Glyph name="spark" className="h-3.5 w-3.5" /> YOUR PERSONAL DOCUMENT WORKSPACE
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Welcome{me.data?.name ? `, ${me.data.name.split(' ')[0]}` : ' back'}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Everything for your next application, organized and ready in a few taps.
            </p>
          </div>
          <Link href="/upload" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-900/30 transition hover:-translate-y-0.5 hover:shadow-violet-700/30">
            <Glyph name="upload" /> Upload files
          </Link>
        </div>
        {me.data?.devMode && <div className="relative mt-5 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">Running in local mode (no login). Add Clerk keys to enable sign-up and multi-device login.</div>}
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(card => (
          <div key={card.label} className="rounded-2xl border border-white/[0.07] bg-[#171923] p-4 transition hover:border-violet-400/30 hover:bg-[#1b1c2b] sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400 sm:text-sm">{card.label}</span>
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${card.bg} ${card.color}`}><Glyph name={card.icon} /></span>
            </div>
            <div className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">{card.value}</div>
            <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">{card.note}</p>
          </div>
        ))}
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-400">Get things done</p><h2 className="mt-1 font-display text-xl font-bold text-white">Quick actions</h2></div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {quick.map(item => (
            <Link key={item.href} href={item.href} className={`group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-gradient-to-br ${item.tone} p-4 transition hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-xl hover:shadow-violet-950/20`}>
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-black/20 ${item.color}`}><Glyph name={item.icon} className="h-6 w-6" /></span>
              <span className="min-w-0"><span className="block text-sm font-bold text-white">{item.title}</span><span className="mt-1 block text-xs text-slate-400">{item.detail}</span></span>
              <Glyph name="arrow" className="ml-auto h-4 w-4 shrink-0 text-slate-500 transition group-hover:translate-x-1 group-hover:text-violet-300" />
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-400">Organize your files</p><h2 className="mt-1 font-display text-xl font-bold text-white">Your folders</h2></div>
          <Link href="/vault" className="text-xs font-semibold text-violet-300 transition hover:text-violet-200">Manage folders <span aria-hidden="true">→</span></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {(folders.data || []).slice(0, 5).map(folder => (
            <Link key={folder.id} href={`/vault?folderId=${encodeURIComponent(folder.id)}`} className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171923] transition hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-xl hover:shadow-violet-950/20">
              <FolderVisual folder={folder} />
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0"><div className="truncate text-sm font-bold text-slate-100">{folder.name}</div><div className="mt-1 text-xs text-slate-500">{folder.count} documents</div></div>
                <Glyph name="more" className="h-5 w-5 shrink-0 text-slate-500 transition group-hover:text-violet-300" />
              </div>
            </Link>
          ))}
          <Link href="/vault" className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-center transition hover:border-violet-400/40 hover:bg-violet-500/5">
            <span className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><Glyph name="folder" /></span>
            <span className="text-sm font-semibold text-slate-300">View all folders</span><span className="mt-1 text-xs text-slate-500">Explore your vault</span>
          </Link>
        </div>
      </section>

      <section className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-violet-400">Your collection</p><h2 className="mt-1 font-display text-xl font-bold text-white">Recent documents</h2></div>
            <Link href="/vault" className="text-xs font-semibold text-violet-300 hover:text-violet-200">View all documents →</Link>
          </div>
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#171923] px-4 py-3">
            <Glyph name="search" className="h-4 w-4 shrink-0 text-slate-500" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search your recent documents..." className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
          </div>
          {filteredDocs.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {filteredDocs.slice(0, 8).map(d => (
                <button key={d.id} onClick={() => setPrev(d)} className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171923] text-left transition hover:-translate-y-1 hover:border-violet-400/30 hover:shadow-xl hover:shadow-violet-950/20">
                  <div className="relative overflow-hidden bg-[#202131]"><Thumb d={d} className="h-28 sm:h-36" /><span className="absolute right-2 top-2 rounded-lg border border-white/10 bg-black/60 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">{d.ext || 'FILE'}</span></div>
                  <div className="p-3"><div className="truncate text-sm font-semibold text-slate-100">{d.name}</div><div className="mt-1 truncate text-xs text-slate-500">{catOf(d.category).label} · {bytes(d.size)}</div></div>
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/[0.08] bg-[#171923] p-5 text-slate-200">
              <Empty icon=" " title={search ? 'No matching documents' : 'No documents yet'} text={search ? 'Try another search term.' : 'Upload your photo, signature and ID once. Use them for every application.'} action={!search ? <Link href="/upload" className="inline-flex rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white">Upload now</Link> : undefined} />
            </div>
          )}
        </div>

        <aside className="h-fit rounded-2xl border border-white/[0.07] bg-[#171923] p-5">
          <div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10 text-violet-300"><Glyph name="clock" /></span><div><h2 className="font-display text-lg font-bold text-white">Recent activity</h2><p className="text-xs text-slate-500">Your latest workspace updates</p></div></div>
          {acts.data?.length ? <ul className="space-y-4">{acts.data.map(a => (
            <li key={a.id} className="flex gap-3"><span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-violet-400 shadow-[0_0_10px_rgba(167,139,250,.6)]" /><div className="min-w-0"><p className="text-sm leading-5 text-slate-300">{a.message}</p><p className="mt-1 text-xs text-slate-600">{ago(a.createdAt)}</p></div></li>
          ))}</ul> : <p className="py-8 text-center text-sm text-slate-500">Your recent activity will appear here.</p>}
        </aside>
      </section>

      {prev && <PreviewModal doc={prev} onClose={() => setPrev(null)} onSmart={() => { setDl(prev); setPrev(null); }} onShare={() => { setShare(prev); setPrev(null); }} />}
      {dl && <SmartDownload doc={dl} onClose={() => setDl(null)} />}
      {share && <ShareDialog target={{ documentId: share.id, docs: docs.data || [] }} onClose={() => setShare(null)} />}
    </div>
  );
}
