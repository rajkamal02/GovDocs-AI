'use client';

import { Suspense, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';

function ResetPasswordContent() {
  const params = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!token) {
      setError('Password reset link is missing its token.');
      return;
    }
    if (password.length < 10) {
      setError('Password must contain at least 10 characters.');
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password must not exceed 72 UTF-8 bytes.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const result = await request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
      });
      setMessage(result?.message || 'Password reset successful. Please sign in with your new password.');
      setPassword('');
      setConfirm('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = 'w-full min-h-12 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-2 text-sm text-slate-600">Choose a new password for your GovDocs AI account.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">New password</label>
            <input id="password" type="password" required minLength={10} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className={inputClass} placeholder="Minimum 10 characters" />
          </div>
          <div>
            <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium text-slate-700">Confirm new password</label>
            <input id="confirm" type="password" required minLength={10} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className={inputClass} placeholder="Enter password again" />
          </div>

          {message && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={loading || !!message} className="min-h-12 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? 'Please wait...' : 'Update password'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm"><Link href="/sign-in" className="font-semibold text-blue-600 hover:underline">Back to sign in</Link></p>
      </section>
    </main>
  );
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="p-8 text-center">Loading reset form...</main>}><ResetPasswordContent /></Suspense>;
}
