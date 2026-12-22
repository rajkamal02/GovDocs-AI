'use client';

export default function ThemeToggle() {
  function switchTheme() {
    const root = document.documentElement;
    const isDark = !root.classList.contains('dark');
    root.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('govdocs-theme', isDark ? 'dark' : 'light');
    } catch {}
  }

  return (
    <button type="button" onClick={switchTheme}
      aria-label="Switch light or dark mode"
      title="Switch light or dark mode"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700">
      <span className="theme-icon-sun" aria-hidden="true">☀</span>
      <span className="theme-icon-moon" aria-hidden="true">☾</span>
    </button>
  );
}