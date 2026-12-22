import type { Metadata, Viewport } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Toaster } from 'sonner';
import { AuthProvider, ClerkSessionBridge } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'GovDocs AI',
  description: 'Secure document management and AI workspace.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  const content = (
    <AuthProvider>
      {hasClerk ? <ClerkSessionBridge /> : null}
      {children}
      <Toaster position="top-center" richColors closeButton />
    </AuthProvider>
  );

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('govdocs-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d)}catch(_){}})()`,
          }}
        />
      </head>
      <body>
        {hasClerk ? <ClerkProvider>{content}</ClerkProvider> : content}
      </body>
    </html>
  );
}