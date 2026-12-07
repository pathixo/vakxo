'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import { getGoogleLoginUrl } from '@/lib/api';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const error = searchParams.get('error');

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, user, router]);

  const errorMessage =
    error === 'authentication_failed'
      ? 'Google sign-in was cancelled or failed. Please try again.'
      : error === 'session_failed'
        ? 'Could not verify your session cookie. Please sign in again.'
        : error
          ? `Sign-in error: ${error}`
          : null;

  return (
    <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5 py-16 relative overflow-hidden">
      <div className="absolute inset-0 bg-hero-grid bg-grid pointer-events-none opacity-60" />
      <div className="relative z-10 w-full max-w-[440px] bg-white text-black border-4 border-black p-8 sm:p-10 shadow-[8px_8px_0_#CCFF00]">
        <div className="inline-block bg-volt border-4 border-black px-3 py-1 font-space text-[10px] font-bold uppercase tracking-[0.12em] -rotate-2 mb-5">
          Vakxo Account
        </div>

        <h1 className="font-ranchers text-[42px] leading-[0.92] uppercase mb-3">
          Sign In To Vakxo
        </h1>
        <p className="text-sm text-black/65 leading-relaxed mb-6">
          Access your subscriptions, billing history, and early-access workspace.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 bg-[#fee2e2] border-4 border-black px-4 py-3 font-space text-xs font-bold text-[#991b1b]"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            window.location.href = getGoogleLoginUrl();
          }}
          className="w-full flex items-center justify-center gap-3 bg-black text-white font-space text-xs font-bold uppercase tracking-[0.1em] px-5 py-4 border-4 border-black shadow-[4px_4px_0_#CCFF00] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all cursor-pointer"
        >
          <span>Continue with Google</span>
          <span>→</span>
        </button>

        <div className="mt-6 pt-5 border-t-4 border-black/10 flex items-center justify-between text-xs font-space text-black/60">
          <Link href="/pricing" className="underline hover:text-black">
            View Plans
          </Link>
          <Link href="/" className="underline hover:text-black">
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5">
          <p className="font-space text-xs uppercase tracking-[0.15em] text-volt">
            Loading…
          </p>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
