'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { exchangeAuthCode } from '@/lib/api';

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const error = searchParams.get('error');
    if (error) {
      router.replace(`/login?error=${encodeURIComponent(error)}`);
      return;
    }

    const code = searchParams.get('code');
    const complete = code
      ? exchangeAuthCode(code).then(() => refreshUser())
      : refreshUser();

    let active = true;
    complete
      .then((me) => {
        if (!active) return;
        if (me) {
          router.replace('/dashboard');
        } else {
          router.replace('/login?error=session_failed');
        }
      })
      .catch(async () => {
        if (!active) return;
        await refreshUser();
        if (active) router.replace('/login?error=session_failed');
      });
    return () => { active = false; };
  }, [router, searchParams, refreshUser]);

  return (
    <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5">
      <div className="bg-white text-black border-4 border-black p-8 shadow-[8px_8px_0_#CCFF00] text-center max-w-sm w-full">
        <div className="w-10 h-10 bg-volt border-4 border-black mx-auto mb-4 animate-spin" />
        <h1 className="font-ranchers text-3xl uppercase mb-2">Signing You In</h1>
        <p className="font-space text-xs uppercase tracking-[0.1em] text-black/60">
          Verifying your session with Vakxo…
        </p>
      </div>
    </main>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5">
          <p className="font-space text-xs uppercase tracking-[0.15em] text-volt">
            Signing you in…
          </p>
        </main>
      }
    >
      <AuthCallbackContent />
    </Suspense>
  );
}

