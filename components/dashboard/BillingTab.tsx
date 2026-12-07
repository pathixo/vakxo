'use client';

import { useState } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';
import { apiFetch } from '@/lib/api';
import { formatDate, formatPrice, loadCashfree } from '@/lib/cashfree';
import type {
  Payment,
  RetryOrderResponse,
  Subscription,
  User,
  VerifyPaymentResponse,
} from '@/types/api';

const LS_PHONE = 'vakxo.checkout.phone';

interface BillingTabProps {
  user: User;
  subs: Subscription[];
  payments: Payment[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onNotify: (notice: { kind: 'ok' | 'warn' | 'error'; message: string }) => void;
}

export default function BillingTab({
  user,
  subs,
  payments,
  loading,
  onRefresh,
  onNotify,
}: BillingTabProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [retryTarget, setRetryTarget] = useState<Payment | null>(null);
  const [phone, setPhone] = useState(() =>
    typeof window !== 'undefined'
      ? localStorage.getItem(LS_PHONE) ?? ''
      : '',
  );

  async function handleSyncSubscription(id: string) {
    setBusyKey(`sub-sync-${id}`);
    try {
      await apiFetch<Subscription>(`/api/v1/subscriptions/${id}/sync`, {
        method: 'POST',
      });
      onNotify({ kind: 'ok', message: 'Subscription status synced.' });
      await onRefresh();
    } catch (err) {
      onNotify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Sync failed',
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCancelSubscription(id: string) {
    if (!window.confirm('Cancel this recurring subscription?')) return;
    setBusyKey(`sub-cancel-${id}`);
    try {
      await apiFetch<Subscription>(`/api/v1/subscriptions/${id}/cancel`, {
        method: 'POST',
      });
      onNotify({ kind: 'ok', message: 'Subscription cancelled.' });
      await onRefresh();
    } catch (err) {
      onNotify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Cancel failed',
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function handleReconcilePayment(orderId: string) {
    setBusyKey(`pay-sync-${orderId}`);
    try {
      const result = await apiFetch<VerifyPaymentResponse>(
        `/api/v1/payments/reconcile/${encodeURIComponent(orderId)}`,
        { method: 'POST' },
      );
      onNotify({
        kind: result.success ? 'ok' : 'warn',
        message: result.success
          ? 'Payment confirmed and subscription activated.'
          : result.message || 'Payment is still pending on Cashfree.',
      });
      await onRefresh();
    } catch (err) {
      onNotify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Status check failed',
      });
    } finally {
      setBusyKey(null);
    }
  }

  async function submitRetry(e: React.FormEvent) {
    e.preventDefault();
    if (!retryTarget) return;

    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      onNotify({
        kind: 'warn',
        message: 'Enter a 10-digit Indian mobile number to continue.',
      });
      return;
    }
    localStorage.setItem(LS_PHONE, trimmedPhone);

    const target = retryTarget;
    setRetryTarget(null);
    setBusyKey(`pay-retry-${target.id}`);

    try {
      const retry = await apiFetch<RetryOrderResponse>(
        `/api/v1/payments/${encodeURIComponent(target.id)}/retry`,
        {
          method: 'POST',
          body: JSON.stringify({
            phone: trimmedPhone,
            name: user.name ?? undefined,
          }),
        },
      );

      if (retry.alreadyCompleted) {
        onNotify({
          kind: 'ok',
          message:
            'Payment was already completed on Cashfree. Subscription activated.',
        });
        await onRefresh();
        return;
      }

      const Cashfree = await loadCashfree();
      let checkoutError: string | null = null;
      try {
        const res = await Cashfree({ mode: retry.environment }).checkout({
          paymentSessionId: retry.paymentSessionId,
          redirectTarget: '_modal',
        });
        if (res?.error?.message) checkoutError = res.error.message;
      } catch (err) {
        checkoutError =
          err instanceof Error ? err.message : 'Checkout was interrupted';
      }

      const verification = await apiFetch<VerifyPaymentResponse>(
        '/api/v1/payments/verify',
        {
          method: 'POST',
          body: JSON.stringify({ orderId: retry.orderId }),
        },
      );

      onNotify({
        kind: verification.success ? 'ok' : 'warn',
        message: verification.success
          ? 'Payment verified and subscription activated.'
          : checkoutError
            ? `${verification.message || 'Payment not completed'} (${checkoutError})`
            : verification.message || 'Payment not completed yet.',
      });
      await onRefresh();
    } catch (err) {
      onNotify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Retry failed',
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Subscriptions */}
      <section className="bg-white text-black border-4 border-black p-6 sm:p-7 shadow-sb">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-ranchers text-2xl sm:text-3xl uppercase leading-none">
              Subscriptions
            </h2>
            <p className="text-xs text-black/60 mt-1">
              Active passes and recurring Cashfree mandates.
            </p>
          </div>
          <Link
            href="/pricing"
            className="bg-volt text-black font-space text-[11px] font-bold uppercase px-3.5 py-2 border-2 border-black"
          >
            + Add Plan
          </Link>
        </div>

        {loading ? (
          <p className="font-space text-xs text-black/50">Loading…</p>
        ) : subs.length === 0 ? (
          <p className="text-sm text-black/65">
            No subscriptions yet.{' '}
            <Link href="/pricing" className="underline font-semibold text-black">
              Browse plans
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-3">
            {subs.map((sub) => (
              <div
                key={sub.id}
                className="border-4 border-black p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-bold text-base">{sub.plan.name}</span>
                    <StatusBadge status={sub.status} />
                  </div>
                  <p className="font-space text-xs text-black/60 mt-1">
                    {sub.isCurrentlyActive ? 'Renews / expires' : 'Ended'}{' '}
                    {formatDate(sub.expiresAt)} · {sub.provider}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyKey === `sub-sync-${sub.id}`}
                    onClick={() => void handleSyncSubscription(sub.id)}
                    className="bg-[#f4f4f5] text-black font-space text-[11px] font-bold uppercase px-3 py-2 border-2 border-black cursor-pointer disabled:opacity-50"
                  >
                    Sync
                  </button>
                  {sub.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={busyKey === `sub-cancel-${sub.id}`}
                      onClick={() => void handleCancelSubscription(sub.id)}
                      className="bg-[#fee2e2] text-[#991b1b] font-space text-[11px] font-bold uppercase px-3 py-2 border-2 border-black cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Invoices & Payments */}
      <section className="bg-white text-black border-4 border-black p-6 sm:p-7 shadow-sb">
        <div className="mb-5">
          <h2 className="font-ranchers text-2xl sm:text-3xl uppercase leading-none">
            Payment History
          </h2>
          <p className="text-xs text-black/60 mt-1">
            Order history, payment attempts, and recovery actions.
          </p>
        </div>

        {loading ? (
          <p className="font-space text-xs text-black/50">Loading…</p>
        ) : payments.length === 0 ? (
          <p className="text-sm text-black/65">No payments recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {payments.map((payment) => {
              const canSync =
                payment.status === 'pending' && Boolean(payment.cashfreeOrderId);
              const canRetry =
                payment.provider === 'cashfree' &&
                (payment.status === 'failed' ||
                  payment.status === 'cancelled' ||
                  payment.status === 'expired');

              return (
                <div key={payment.id} className="border-4 border-black p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-bold text-base">
                          {payment.plan ? payment.plan.name : payment.planId}
                        </span>
                        <StatusBadge status={payment.status} />
                      </div>
                      <p className="font-space text-xs text-black/60 mt-1">
                        {formatPrice(payment.amount, payment.currency)} ·{' '}
                        {formatDate(payment.createdAt)} · {payment.provider}
                      </p>
                      {payment.status !== 'completed' &&
                        payment.failureReason && (
                          <p className="text-xs text-[#991b1b] mt-1 font-medium">
                            {payment.failureReason}
                          </p>
                        )}
                    </div>

                    <div className="flex gap-2">
                      {canSync && (
                        <button
                          type="button"
                          disabled={
                            busyKey === `pay-sync-${payment.cashfreeOrderId}`
                          }
                          onClick={() =>
                            void handleReconcilePayment(
                              payment.cashfreeOrderId!,
                            )
                          }
                          className="bg-[#f4f4f5] text-black font-space text-[11px] font-bold uppercase px-3 py-2 border-2 border-black cursor-pointer disabled:opacity-50"
                        >
                          Sync Status
                        </button>
                      )}
                      {canRetry && (
                        <button
                          type="button"
                          disabled={busyKey === `pay-retry-${payment.id}`}
                          onClick={() => setRetryTarget(payment)}
                          className="bg-volt text-black font-space text-[11px] font-bold uppercase px-3 py-2 border-2 border-black cursor-pointer disabled:opacity-50"
                        >
                          Retry Payment
                        </button>
                      )}
                    </div>
                  </div>

                  {payment.attempts && payment.attempts.length > 0 && (
                    <details className="mt-3 pt-3 border-t-2 border-black/10">
                      <summary className="font-space text-[11px] font-bold uppercase text-black/60 cursor-pointer">
                        Payment Attempts ({payment.attempts.length})
                      </summary>
                      <div className="mt-2 space-y-1.5">
                        {payment.attempts.map((attempt) => (
                          <div
                            key={attempt.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#f4f4f5] px-3 py-2"
                          >
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-space font-bold">
                                #{attempt.attemptNumber}
                              </span>
                              <span className="font-space text-[11px]">
                                {attempt.cashfreeOrderId}
                              </span>
                              <StatusBadge status={attempt.status} />
                            </div>
                            <span className="font-space text-[11px] text-black/60">
                              {formatDate(attempt.createdAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Retry Phone Modal */}
      {retryTarget && (
        <div
          className="fixed inset-0 z-[300] bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="retry-modal-title"
        >
          <form
            onSubmit={(e) => void submitRetry(e)}
            className="bg-white text-black border-4 border-black p-7 max-w-md w-full shadow-[8px_8px_0_#CCFF00] space-y-5"
          >
            <div>
              <span className="inline-block bg-volt border-2 border-black px-2.5 py-0.5 font-space text-[10px] font-bold uppercase mb-3">
                Retry Order
              </span>
              <h3
                id="retry-modal-title"
                className="font-ranchers text-3xl uppercase leading-none"
              >
                {retryTarget.plan?.name || 'Complete Payment'} ·{' '}
                {formatPrice(retryTarget.amount, retryTarget.currency)}
              </h3>
            </div>

            <label className="block font-space text-[11px] font-bold uppercase">
              Mobile Number (Required by Cashfree)
              <input
                type="tel"
                inputMode="numeric"
                required
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="mt-1.5 w-full bg-[#f4f4f5] border-4 border-black px-3 py-2.5 font-sans text-sm"
              />
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRetryTarget(null)}
                className="flex-1 bg-[#f4f4f5] text-black font-space text-xs font-bold uppercase py-3 border-4 border-black cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-black text-white font-space text-xs font-bold uppercase py-3 border-4 border-black shadow-[4px_4px_0_#CCFF00] cursor-pointer"
              >
                Continue →
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
