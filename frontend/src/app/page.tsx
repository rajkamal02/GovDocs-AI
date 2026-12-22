import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

const FEATURES = [
  {
    icon: 'PDF',
    color: 'from-blue-500 to-cyan-400',
    title: 'Private document vault',
    description: 'Keep Aadhaar, PAN, photos, signatures and marksheets organised in your personal encrypted workspace.',
  },
  {
    icon: 'KB',
    color: 'from-violet-500 to-purple-400',
    title: 'Exact size, every time',
    description: 'Set file size, pixels, DPI and format. Find the right quality while keeping your original files unchanged.',
  },
  {
    icon: '24+',
    color: 'from-amber-500 to-orange-400',
    title: 'Exam-ready presets',
    description: 'Get started with presets for SSC, UPSC, Railway, Banking, Police, CUET, NEET and more.',
  },
  {
    icon: 'AI',
    color: 'from-fuchsia-500 to-pink-400',
    title: 'AI requirement reader',
    description: 'Paste an exam notification or screenshot and identify the document requirements.',
  },
  {
    icon: 'IMG',
    color: 'from-emerald-500 to-teal-400',
    title: 'Photo and signature tools',
    description: 'Prepare photos and signatures with background, crop, brightness and size adjustments.',
  },
  {
    icon: 'ZIP',
    color: 'from-sky-500 to-blue-400',
    title: 'One-click ready ZIP',
    description: 'Organise prepared documents into a convenient application-ready ZIP package.',
  },
];

const EXAMS = [
  'SSC CGL', 'SSC CHSL', 'UPSC CSE', 'RRB NTPC',
  'RRB Group D', 'SBI PO', 'IBPS PO', 'IBPS Clerk',
  'UP Police', 'Bihar Police', 'State PSC', 'DSSSB',
  'CUET UG', 'NEET UG', 'JEE Main',
];

const FILES = [
  { name: 'Profile Photo', detail: 'JPG  |  Prepared', size: '42 KB', type: 'JPG', color: 'text-sky-300 bg-sky-400/10' },
  { name: 'Signature', detail: 'JPG  |  Prepared', size: '18 KB', type: 'SIG', color: 'text-violet-300 bg-violet-400/10' },
  { name: 'Identity Document', detail: 'PDF  |  Stored', size: '280 KB', type: 'PDF', color: 'text-emerald-300 bg-emerald-400/10' },
];

export default function Landing() {
  return (
    <main data-theme-surface="landing" className="min-h-screen overflow-hidden bg-[#080d1b] text-white">
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-48 top-24 h-96 w-96 rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute -right-48 top-80 h-96 w-96 rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      <nav className="relative z-10 border-b border-white/[0.08] bg-[#080d1b]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="/" className="flex items-center gap-3" aria-label="GovDocs AI home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-lg font-black shadow-lg shadow-blue-500/20">G</span>
            <span className="font-display text-xl font-bold tracking-tight">GovDocs <span className="text-blue-400">AI</span></span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-slate-400 md:flex">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#exams" className="transition hover:text-white">Exam presets</a>
            <a href="#security" className="transition hover:text-white">Security</a>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link href="/sign-in" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/5 hover:text-white sm:px-4">Log in</Link>
            <Link href="/sign-up" className="rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400 sm:px-5">Get started</Link>
          </div>
        </div>
      </nav>

      <section className="relative z-[1] mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-10 lg:pb-32 lg:pt-28">
        <div className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/[0.08] px-4 py-2 text-xs font-semibold tracking-wide text-blue-300 sm:text-sm">
            <span className="h-2 w-2 rounded-full bg-blue-400 shadow-[0_0_12px_#60a5fa]" />
            YOUR DOCUMENT WORKSPACE
          </div>

          <h1 className="font-display text-[2.7rem] font-extrabold leading-[1.1] tracking-tight sm:text-6xl lg:text-[4.3rem]">
            Every document.
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">Ready when you are.</span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
            Prepare, organise and manage your application documents in one secure workspace. Get your photos, signatures and PDFs ready for exam and government application portals.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link href="/sign-up" className="inline-flex items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 px-7 py-4 text-sm font-bold text-white shadow-xl shadow-blue-600/20 transition hover:-translate-y-0.5 hover:from-blue-400 hover:to-blue-500">
              Create your workspace <span aria-hidden="true">-&gt;</span>
            </Link>
            <Link href="/dashboard" className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] px-7 py-4 text-sm font-bold text-slate-200 transition hover:border-white/30 hover:bg-white/[0.08]">
              Open the app
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-white/10 pt-7 text-xs font-medium text-slate-400 sm:text-sm">
            <span className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Personal workspace</span>
            <span className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Original files preserved</span>
            <span className="flex items-center gap-2"><span className="text-emerald-400">✓</span> Exam-focused tools</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[590px]">
          <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-br from-blue-500/20 to-violet-500/20 blur-3xl" />
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#10182a] shadow-2xl shadow-black/40">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 text-sm font-black">G</div>
                <div>
                  <p className="text-sm font-bold text-white">Document Workspace</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">Your files, organised</p>
                </div>
              </div>
              <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold text-emerald-300">PRIVATE SPACE</span>
            </div>

            <div className="p-5 sm:p-7">
              <div className="mb-6 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">YOUR WORKSPACE</p>
                  <h2 className="mt-1 text-xl font-bold text-white">My Documents</h2>
                </div>
                <span className="rounded-lg bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-300">All files</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Photos', count: '01', icon: 'IMG', color: 'from-blue-500/20 to-cyan-500/5', text: 'text-blue-300' },
                  { label: 'Signatures', count: '01', icon: 'SIG', color: 'from-violet-500/20 to-purple-500/5', text: 'text-violet-300' },
                  { label: 'Documents', count: '01', icon: 'PDF', color: 'from-emerald-500/20 to-teal-500/5', text: 'text-emerald-300' },
                ].map((item) => (
                  <div key={item.label} className={`rounded-xl border border-white/[0.07] bg-gradient-to-br ${item.color} p-3 sm:p-4`}>
                    <span className={`text-[10px] font-black tracking-wider ${item.text}`}>{item.icon}</span>
                    <p className="mt-4 text-lg font-bold text-white">{item.count}</p>
                    <p className="mt-1 text-[10px] text-slate-400 sm:text-xs">{item.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex items-center justify-between">
                <p className="text-sm font-bold text-white">Recent files</p>
                <span className="text-[11px] text-slate-500">Workspace preview</span>
              </div>

              <div className="mt-3 space-y-2">
                {FILES.map((file) => (
                  <div key={file.name} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                    <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[10px] font-black ${file.color}`}>{file.type}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-200 sm:text-sm">{file.name}</p>
                      <p className="mt-1 text-[10px] text-slate-500">{file.detail}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-400 sm:text-xs">{file.size}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-blue-400/15 bg-blue-500/[0.07] p-4">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-lg bg-blue-400/10 text-sm font-black text-blue-300">AI</div>
                  <div>
                    <p className="text-xs font-bold text-white">Application document tools</p>
                    <p className="mt-1 text-[10px] text-slate-400">Resize, prepare and organise your files.</p>
                  </div>
                  <span className="ml-auto text-blue-300" aria-hidden="true">-&gt;</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.08] bg-black/10 px-5 py-3 text-[10px] text-slate-500">
              <span>GovDocs AI workspace concept</span>
              <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Designed for your workflow</span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative z-[1] border-y border-white/[0.07] bg-[#0c1323] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-400">Everything in one place</p>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Tools built around your applications</h2>
            <p className="mt-4 text-sm leading-7 text-slate-400 sm:text-base">Less document confusion. A more organised way to prepare for your next application.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="group rounded-2xl border border-white/[0.08] bg-[#111b2e] p-6 transition duration-300 hover:-translate-y-1 hover:border-blue-400/30 hover:bg-[#142039] hover:shadow-xl hover:shadow-blue-950/20">
                <div className={`mb-6 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br ${feature.color} text-xs font-black text-white shadow-lg`}>{feature.icon}</div>
                <h3 className="text-lg font-bold text-white">{feature.title}</h3>
                <p className="mt-3 text-sm leading-7 text-slate-400">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="exams" className="relative z-[1] px-5 py-20 sm:px-8 lg:px-10 lg:py-24">
        <div className="mx-auto max-w-5xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-400">Made for applicants</p>
          <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">One workspace. Many exam portals.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-400 sm:text-base">Explore typical presets for popular exams and application categories.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            {EXAMS.map((exam) => (
              <span key={exam} className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-blue-400/40 hover:bg-blue-400/10 hover:text-blue-200 sm:text-sm">{exam}</span>
            ))}
          </div>
          <p className="mt-7 text-xs leading-6 text-slate-500">Portal requirements can change with each notification. Always verify the official notice or use the requirement reader to identify the latest instructions.</p>
        </div>
      </section>

      <section id="security" className="relative z-[1] px-5 pb-20 sm:px-8 lg:px-10 lg:pb-24">
        <div className="mx-auto grid max-w-7xl gap-8 overflow-hidden rounded-3xl border border-blue-400/15 bg-gradient-to-br from-[#14213a] via-[#101a30] to-[#17132d] p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center lg:p-14">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-300">Privacy matters</p>
            <h2 className="mt-4 font-display text-3xl font-bold text-white sm:text-4xl">Your documents deserve a secure home.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-400">Your personal documents are important. GovDocs AI is designed with privacy-focused document handling and controls.</p>
            <ul className="mt-7 space-y-3 text-sm text-slate-300">
              <li className="flex gap-3"><span className="text-emerald-400">✓</span> Files encrypted with AES-256-GCM before storage.</li>
              <li className="flex gap-3"><span className="text-emerald-400">✓</span> Original uploads remain unchanged during processing.</li>
              <li className="flex gap-3"><span className="text-emerald-400">✓</span> Share links can support expiry, passwords and download limits.</li>
              <li className="flex gap-3"><span className="text-emerald-400">✓</span> AI processing is optional for supported workflows.</li>
            </ul>
          </div>
          <div className="mx-auto grid h-36 w-36 place-items-center rounded-full border border-blue-300/20 bg-blue-400/[0.06] shadow-[0_0_80px_rgba(59,130,246,0.12)]">
            <div className="grid h-24 w-24 place-items-center rounded-full border border-blue-300/20 bg-gradient-to-br from-blue-500/20 to-violet-500/20 text-4xl text-blue-200">◇</div>
          </div>
        </div>
      </section>

      <section className="relative z-[1] px-5 pb-20 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 rounded-2xl border border-white/10 bg-white/[0.035] p-7 text-center sm:p-10 lg:flex-row lg:text-left">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">Get your documents application-ready.</h2>
            <p className="mt-2 text-sm text-slate-400">Start organising your document workspace today.</p>
          </div>
          <Link href="/sign-up" className="inline-flex shrink-0 items-center justify-center gap-3 rounded-xl bg-blue-500 px-7 py-4 text-sm font-bold text-white transition hover:bg-blue-400">Get started free <span aria-hidden="true">-&gt;</span></Link>
        </div>
      </section>

      <footer className="relative z-[1] border-t border-white/[0.08] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
          <Link href="/" className="font-display text-lg font-bold text-white">GovDocs <span className="text-blue-400">AI</span></Link>
          <p className="text-xs text-slate-500">© GovDocs AI. Not affiliated with any government body.</p>
          <div className="flex gap-5 text-xs font-medium text-slate-400">
            <Link href="/sign-in" className="transition hover:text-white">Log in</Link>
            <Link href="/sign-up" className="transition hover:text-white">Sign up</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
