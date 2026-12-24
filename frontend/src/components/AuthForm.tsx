'use client';

import ThemeToggle from '@/components/ThemeToggle';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthSession } from '@/lib/auth';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const router = useRouter();
  const { login, register } = useAuthSession();
  const isRegister = mode === 'register';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password.length < 10) {
      setError('Password must contain at least 10 characters.');
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must not exceed 72 UTF-8 bytes.');
      return;
    }

    if (isRegister && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await register(email, password);
        setSuccess('Account created. Please check your email and click the verification link before signing in.');
      } else {
        await login(email, password);
        router.replace('/dashboard');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full min-h-12 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  function PasswordToggle({
    visible,
    onToggle,
    label,
  }: {
    visible: boolean;
    onToggle: () => void;
    label: string;
  }) {
    return (
      <button
        type="button"
        onClick={onToggle}
        aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex min-w-12 items-center justify-center rounded-r-lg text-slate-500 hover:bg-slate-50 hover:text-blue-600 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
      >
        {visible ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1.1-1.3 2.4-2.6 3.5M6.2 6.2C3.8 7.7 2.8 10 2.5 12c.5 1.4 1.8 3.3 4.4 4.8A10.4 10.4 0 0012 19c1.1 0 2.1-.2 3-.5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
        )}
      </button>
    );
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 sm:px-6 sm:py-10">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
            G
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            GovDocs AI secure workspace
          </p>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={10}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Minimum 10 characters"
                className={`${inputClass} pr-12`}
              />
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword(value => !value)}
                label="password"
              />
            </div>
          </div>

          {!isRegister && (
            <div className="text-right">
              <Link href="/forgot-password" className="text-sm font-semibold text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>
          )}

          {isRegister && (
            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <div className="relative">
                <input
                  id="confirm"
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  placeholder="Enter password again"
                  className={`${inputClass} pr-12`}
                />
                <PasswordToggle
                  visible={showConfirm}
                  onToggle={() => setShowConfirm(value => !value)}
                  label="confirm password"
                />
              </div>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-3 py-3 text-sm text-green-800">
              {success}
              <div className="mt-2">
                <Link href="/sign-in" className="font-semibold text-blue-700 hover:underline">
                  Go to sign in
                </Link>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="min-h-12 w-full rounded-lg bg-blue-600 px-4 py-3 text-base font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <Link
            href={isRegister ? '/sign-in' : '/sign-up'}
            className="font-semibold text-blue-600 hover:underline"
          >
            {isRegister ? 'Sign in' : 'Create account'}
          </Link>
        </p>

        {!isRegister && (
          <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="text-sm text-slate-600">
              Have an older GovDocs AI account?
            </p>
            <Link
              href="/legacy-sign-in"
              className="mt-1 inline-block text-sm font-semibold text-blue-600 hover:underline"
            >
              Continue with legacy sign-in
            </Link>
          </div>
        )}

        <div className="mt-5 text-center">
          <Link href="/" className="text-sm text-slate-500 hover:text-blue-600">
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
