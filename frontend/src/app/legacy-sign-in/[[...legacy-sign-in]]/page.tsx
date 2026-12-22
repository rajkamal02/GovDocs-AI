import { SignIn } from '@clerk/nextjs';
import { redirect } from 'next/navigation';

export default function LegacySignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    redirect('/sign-in');
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-5 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Existing GovDocs AI account
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your original account to access your existing documents.
          </p>
        </div>
        <SignIn />
      </div>
    </main>
  );
}