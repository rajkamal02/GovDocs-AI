'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { request } from '@/lib/api';

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('Verifying your email...');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    if (!token) {
      setStatus('Verification link is missing its token.');
      setFailed(true);
      return;
    }

    request('/auth/verify-email', {
      method: 'POST',
      body: { token },
    }).then(() => {
      if (active) setStatus('Your email has been verified. You can now sign in.');
    }).catch((error) => {
      if (active) {
        setStatus(error instanceof Error ? error.message : 'Email verification failed.');
        setFailed(true);
      }
    });

    return () => { active = false; };
  }, [token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900">Email verification</h1>
        <p role={failed ? 'alert' : 'status'} className={`mt-4 text-sm ${failed ? 'text-red-700' : 'text-slate-600'}`}>
          {status}
        </p>
        <Link href="/sign-in" className="mt-6 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700">
          Go to sign in
        </Link>
      </section>
    </main>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={<main className="p-8 text-center">Loading verification...</main>}><VerifyEmailContent /></Suspense>;
}
