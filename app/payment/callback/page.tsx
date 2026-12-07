'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import type { VerifyPaymentResponse } from '@/types/api';

function PaymentCallbackContent() {
  const searchParams = useSearchParams();
  const orderId =
    searchParams.get('order_id') || searchParams.get('orderId') || '';

  const [loading, setLoading] = useState(Boolean(orderId));
  const [result, setResult] = useState<VerifyPaymentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<VerifyPaymentResponse>(
        '/api/v1/payments/verify',
        {
          method: 'POST',
          body: JSON.stringify({ orderId }),
        },
      );
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not verify payment right now.',
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;
    let active = true;
    apiFetch<VerifyPaymentResponse>('/api/v1/payments/verify', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not verify payment right now.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  return (
    <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5 py-16">
      <div className="bg-white text-black border-4 border-black p-8 sm:p-10 shadow-[8px_8px_0_#CCFF00] max-w-md w-full">
        {!orderId ? (
          <>
            <h1 className="font-ranchers text-4xl uppercase mb-3">
              Payment Return
            </h1>
            <p className="text-sm text-black/65 mb-6">
              Check your latest payment and subscription status in your dashboard.
            </p>
            <Link
              href="/dashboard"
              className="block text-center bg-black text-white font-space text-xs font-bold uppercase tracking-[0.1em] px-5 py-3.5 border-4 border-black shadow-[4px_4px_0_#CCFF00]"
            >
              Go to Dashboard →
            </Link>
          </>
        ) : loading ? (
          <div className="text-center">
            <div className="w-10 h-10 bg-volt border-4 border-black mx-auto mb-4 animate-spin" />
            <h1 className="font-ranchers text-3xl uppercase mb-2">
              Verifying Payment
            </h1>
            <p className="font-space text-xs uppercase text-black/60">
              Confirming order {orderId} with Cashfree…
            </p>
          </div>
        ) : error ? (
          <>
            <div className="inline-block bg-[#fee2e2] border-2 border-black px-3 py-1 font-space text-[10px] font-bold uppercase text-[#991b1b] mb-4">
              Verification Error
            </div>
            <h1 className="font-ranchers text-3xl uppercase mb-2">
              Could Not Confirm Yet
            </h1>
            <p className="text-sm text-black/70 mb-6">{error}</p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void verify()}
                className="bg-volt text-black font-space text-xs font-bold uppercase px-5 py-3 border-4 border-black cursor-pointer"
              >
                Check Status Again
              </button>
              <Link
                href="/dashboard"
                className="text-center bg-black text-white font-space text-xs font-bold uppercase px-5 py-3 border-4 border-black"
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        ) : result?.success ? (
          <>
            <div className="inline-block bg-volt border-2 border-black px-3 py-1 font-space text-[10px] font-bold uppercase mb-4">
              Payment Confirmed
            </div>
            <h1 className="font-ranchers text-4xl uppercase mb-2">
              You&apos;re Active
            </h1>
            <p className="text-sm text-black/70 mb-6">
              Your payment was verified with Cashfree and your subscription is
              active.
            </p>
            <Link
              href="/dashboard"
              className="block text-center bg-black text-white font-space text-xs font-bold uppercase tracking-[0.1em] px-5 py-3.5 border-4 border-black shadow-[4px_4px_0_#CCFF00]"
            >
              Open Dashboard →
            </Link>
          </>
        ) : (
          <>
            <div className="inline-block bg-[#fef3c7] border-2 border-black px-3 py-1 font-space text-[10px] font-bold uppercase text-[#92400e] mb-4">
              {result?.status || 'Pending'}
            </div>
            <h1 className="font-ranchers text-3xl uppercase mb-2">
              Payment Not Completed
            </h1>
            <p className="text-sm text-black/70 mb-6">
              {result?.message ||
                'Your payment has not completed yet. You can sync or retry it from your dashboard.'}
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => void verify()}
                className="bg-volt text-black font-space text-xs font-bold uppercase px-5 py-3 border-4 border-black cursor-pointer"
              >
                Refresh Status
              </button>
              <Link
                href="/dashboard"
                className="text-center bg-black text-white font-space text-xs font-bold uppercase px-5 py-3 border-4 border-black"
              >
                Go to Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5">
          <p className="font-space text-xs uppercase tracking-[0.15em] text-volt">
            Verifying payment…
          </p>
        </main>
      }
    >
      <PaymentCallbackContent />
    </Suspense>
  );
}
