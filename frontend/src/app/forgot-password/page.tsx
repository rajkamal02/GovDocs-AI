'use client';

import { useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import { request } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setError('');
    setLoading(true);

    try {
      const result = await request<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        body: { email: email.trim() },
      });
      setMessage(result?.message || 'If an eligible account exists, password reset instructions will be sent.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process the request.');
    } finally {
      setLoading(false);
    }
  }

  const inputClass = 'w-full min-h-12 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Forgot password?</h1>
        <p className="mt-2 text-sm text-slate-600">Enter your registered email address. If the account is eligible, we will send a password reset link.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email address</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className={inputClass} />

          {message && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{message}</p>}
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <button type="submit" disabled={loading} className="min-h-12 w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {loading ? 'Please wait...' : 'Send reset link'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm"><Link href="/sign-in" className="font-semibold text-blue-600 hover:underline">Back to sign in</Link></p>
      </section>
    </main>
  );
}
