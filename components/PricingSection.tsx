'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOptionalAuth } from '@/components/AuthProvider';
import BrutalNotice from '@/components/ui/BrutalNotice';
import { apiFetch } from '@/lib/api';
import { formatPrice, loadCashfree } from '@/lib/cashfree';
import type {
  CreateOrderResponse,
  CreateSubscriptionResponse,
  Plan,
  VerifyPaymentResponse,
} from '@/types/api';

const LS_PHONE = 'vakxo.checkout.phone';

interface PendingCheckout {
  plan: Plan;
  mode: 'one-time' | 'recurring';
}

function getPlanMeta(plan: Plan, index: number) {
  const isQuarterly = plan.durationDays >= 85;
  const rot = index % 2 === 0 ? '-rotate-1' : 'rotate-1';
  const sticker = isQuarterly
    ? `Local — ${Math.round(plan.durationDays / 30)} Months`
    : `Local — ${plan.durationDays} Days`;
  const period =
    plan.durationDays === 30
      ? '/ month'
      : plan.durationDays >= 85 && plan.durationDays <= 95
        ? `/ 3 months · ${formatPrice(Math.round(plan.price / 3), plan.currency)}/mo`
        : `/ ${plan.durationDays} days`;
  const features = isQuarterly
    ? [
        'Everything in Local Monthly',
        'Ollama & llama.cpp local models',
        'Discounted multi-month billing',
      ]
    : [
        'Ollama & llama.cpp local models',
        'Configure models to your needs',
        'Full editor, terminal & browser',
      ];
  return { rot, sticker, period, features };
}

export default function PricingSection({
  variant = 'homepage',
}: {
  variant?: 'homepage' | 'page';
}) {
  const auth = useOptionalAuth();
  const user = auth?.user ?? null;

  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<PendingCheckout | null>(
    null,
  );
  const [phone, setPhone] = useState('');
  const [name, setName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'warn' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve(
      typeof window !== 'undefined' ? localStorage.getItem(LS_PHONE) : null,
    ).then((saved) => {
      if (active && saved) setPhone(saved);
    });

    apiFetch<Plan[]>('/api/v1/plans')
      .then((data) => {
        if (active) setPlans(data);
      })
      .catch(() => {
        // Keep empty list; UI shows fallback message without breaking landing page.
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function startPlanAction(plan: Plan, mode: 'one-time' | 'recurring') {
    setFeedback(null);
    setPendingCheckout({ plan, mode });
  }

  async function executeCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingCheckout || !user) return;

    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      setFeedback({
        kind: 'warn',
        message: 'Enter a valid 10-digit Indian mobile number to continue.',
      });
      return;
    }
    localStorage.setItem(LS_PHONE, trimmedPhone);

    const { plan, mode } = pendingCheckout;
    const customerName = (name ?? user.name ?? '').trim() || undefined;

    setPendingCheckout(null);
    setBusyPlanId(plan.id);
    setFeedback(null);

    try {
      if (mode === 'one-time') {
        const order = await apiFetch<CreateOrderResponse>(
          '/api/v1/payments/create-order',
          {
            method: 'POST',
            body: JSON.stringify({
              planId: plan.id,
              phone: trimmedPhone,
              name: customerName,
            }),
          },
        );

        const Cashfree = await loadCashfree();
        let checkoutError: string | null = null;
        try {
          const result = await Cashfree({ mode: order.environment }).checkout({
            paymentSessionId: order.paymentSessionId,
            redirectTarget: '_modal',
          });
          if (result?.error?.message) {
            checkoutError = result.error.message;
          }
        } catch (err) {
          checkoutError =
            err instanceof Error ? err.message : 'Checkout was interrupted';
        }

        const verification = await apiFetch<VerifyPaymentResponse>(
          '/api/v1/payments/verify',
          {
            method: 'POST',
            body: JSON.stringify({ orderId: order.orderId }),
          },
        );

        if (verification.success) {
          setFeedback({
            kind: 'ok',
            message: `Payment verified for ${plan.name}. Your access is now active.`,
          });
        } else {
          setFeedback({
            kind: 'warn',
            message: checkoutError
              ? `${verification.message || 'Payment not completed'} (${checkoutError})`
              : verification.message ||
                'Payment is still pending. You can sync or retry it from your dashboard.',
          });
        }
      } else {
        const sub = await apiFetch<CreateSubscriptionResponse>(
          '/api/v1/subscriptions',
          {
            method: 'POST',
            body: JSON.stringify({
              planId: plan.id,
              phone: trimmedPhone,
              name: customerName,
            }),
          },
        );

        if (!sub.subscriptionSessionId) {
          setFeedback({
            kind: 'warn',
            message:
              'Mandate created without a session ID. Sync it from your dashboard.',
          });
          return;
        }

        const Cashfree = await loadCashfree();
        await Cashfree({ mode: sub.environment }).subscriptionsCheckout({
          subsSessionId: sub.subscriptionSessionId,
          redirectTarget: '_self',
        });
      }
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Checkout failed',
      });
    } finally {
      setBusyPlanId(null);
    }
  }

  return (
    <section
      id="pricing"
      className={`bg-white border-b-[8px] border-black px-5 sm:px-8 py-14 lg:py-20 lg:px-[60px] ${
        variant === 'page' ? 'min-h-[calc(100svh-72px)]' : ''
      }`}
    >
      <div className="max-w-screen-xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 lg:mb-14">
          <div>
            <div className="font-space text-[10px] font-bold uppercase tracking-[0.15em] text-black/40 mb-4">
              {'// Pricing'}
            </div>
            <h2 className="font-ranchers text-[clamp(42px,7vw,96px)] text-black uppercase leading-[0.88] drop-shadow-[4px_4px_0px_rgba(204,255,0,1)]">
              Pick Your
              <br />
              Power
            </h2>
          </div>
          <p className="max-w-[320px] text-[13px] sm:text-[14px] text-black/60 leading-[1.7] md:text-right">
            Run local models on your machine or wait for our managed cloud.
            Prices are verified server-side.
          </p>
        </div>

        {feedback && (
          <div className="mb-8">
            <BrutalNotice
              kind={feedback.kind}
              message={feedback.message}
              action={
                <Link href="/dashboard" className="underline uppercase">
                  Open Dashboard →
                </Link>
              }
              onDismiss={() => setFeedback(null)}
            />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {loading
            ? [0, 1].map((idx) => (
                <div
                  key={idx}
                  className="border-[6px] lg:border-[8px] border-black p-7 lg:p-8 bg-white shadow-sb min-h-[380px] flex flex-col justify-between animate-pulse"
                >
                  <div className="space-y-4">
                    <div className="h-6 w-32 bg-black/10" />
                    <div className="h-10 w-48 bg-black/10" />
                    <div className="h-14 w-28 bg-black/10" />
                  </div>
                  <div className="h-12 w-full bg-black/10" />
                </div>
              ))
            : plans.map((plan, index) => {
                const meta = getPlanMeta(plan, index);
                const isBusy = busyPlanId === plan.id;
                return (
                  <div
                    key={plan.id}
                    className="border-[6px] lg:border-[8px] border-black p-7 lg:p-8 flex flex-col justify-between h-full bg-white text-black shadow-sb"
                  >
                    <div>
                      <span
                        className={`inline-block bg-volt border-4 border-black px-3 py-1.5 font-space text-[9px] font-bold uppercase tracking-[0.12em] text-black shadow-s4 mb-6 ${meta.rot}`}
                      >
                        {meta.sticker}
                      </span>
                      <div className="font-ranchers text-[28px] lg:text-[34px] uppercase leading-[0.95] mb-3">
                        {plan.name}
                      </div>
                      <div className="flex items-baseline gap-2 mb-4 flex-wrap">
                        <span className="font-ranchers text-[44px] lg:text-[52px] leading-none text-black">
                          {formatPrice(plan.price, plan.currency)}
                        </span>
                        <span className="font-space text-[11px] font-bold uppercase tracking-[0.08em] text-black/45">
                          {meta.period}
                        </span>
                      </div>
                      <p className="text-[13px] leading-[1.7] mb-6 text-black/60">
                        {plan.description ||
                          'Full Vakxo access for your development workflow.'}
                      </p>
                      <ul className="space-y-2 border-t-4 pt-4 text-[13px] font-medium border-black/10 text-black/80">
                        {meta.features.map((feat) => (
                          <li key={feat}>✓ {feat}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 flex flex-col sm:flex-row gap-3">
                      {user ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startPlanAction(plan, 'one-time')}
                            className="flex-1 border-4 border-black py-3.5 px-4 bg-black text-white font-space text-[11px] font-bold uppercase tracking-[0.1em] shadow-[4px_4px_0_#CCFF00] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? 'Working…' : 'Buy Once'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startPlanAction(plan, 'recurring')}
                            className="flex-1 border-4 border-black py-3.5 px-4 bg-volt text-black font-space text-[11px] font-bold uppercase tracking-[0.1em] hover:bg-black hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {isBusy ? 'Working…' : 'Subscribe'}
                          </button>
                        </>
                      ) : (
                        <Link
                          href="/login"
                          className="flex-1 text-center border-4 border-black py-3.5 px-4 bg-black text-white font-space text-[11px] font-bold uppercase tracking-[0.1em] shadow-[4px_4px_0_#CCFF00] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                        >
                          Sign In to Get Started →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}

          {/* Vakxo Cloud (Upcoming) */}
          <div className="border-[6px] lg:border-[8px] border-black p-7 lg:p-8 flex flex-col justify-between h-full bg-black text-white shadow-sv">
            <div>
              <span className="inline-block bg-volt border-4 border-black px-3 py-1.5 font-space text-[9px] font-bold uppercase tracking-[0.12em] text-black shadow-s4 mb-6 -rotate-1">
                Cloud + Local
              </span>
              <div className="font-ranchers text-[28px] lg:text-[34px] uppercase leading-[0.95] mb-3">
                Vakxo Cloud
              </div>
              <div className="flex items-baseline gap-2 mb-4">
                <span className="font-ranchers text-[44px] lg:text-[52px] leading-none text-volt">
                  Soon
                </span>
                <span className="font-space text-[11px] font-bold uppercase tracking-[0.08em] text-white/50">
                  Coming soon
                </span>
              </div>
              <p className="text-[13px] leading-[1.7] mb-6 text-white/65">
                Local model usage plus managed Vakxo cloud providers — lighter,
                faster, better.
              </p>
              <ul className="space-y-2 border-t-4 pt-4 text-[13px] font-medium border-white/15 text-white/80">
                <li>✓ Everything in Local plans</li>
                <li>✓ Managed Vakxo cloud providers</li>
                <li>✓ Lighter &amp; faster execution</li>
              </ul>
            </div>

            <button
              type="button"
              disabled
              aria-disabled="true"
              className="mt-8 w-full border-4 py-3.5 font-space text-[11px] font-bold uppercase tracking-[0.12em] cursor-not-allowed bg-white/10 text-white/45 border-white/20"
            >
              Coming soon
            </button>
          </div>
        </div>
      </div>

      {/* Contact confirmation modal for Cashfree */}
      {pendingCheckout && (
        <div
          className="fixed inset-0 z-[300] bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-modal-title"
        >
          <form
            onSubmit={(e) => void executeCheckout(e)}
            className="bg-white text-black border-4 border-black p-7 max-w-md w-full shadow-[8px_8px_0_#CCFF00] space-y-5"
          >
            <div>
              <span className="inline-block bg-volt border-2 border-black px-2.5 py-0.5 font-space text-[10px] font-bold uppercase mb-3">
                {pendingCheckout.mode === 'one-time'
                  ? 'One-Time Checkout'
                  : 'Recurring Mandate'}
              </span>
              <h3
                id="checkout-modal-title"
                className="font-ranchers text-3xl uppercase leading-none"
              >
                {pendingCheckout.plan.name} ·{' '}
                {formatPrice(
                  pendingCheckout.plan.price,
                  pendingCheckout.plan.currency,
                )}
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

            <label className="block font-space text-[11px] font-bold uppercase">
              Full Name (Optional)
              <input
                type="text"
                maxLength={100}
                value={name ?? user?.name ?? ''}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full bg-[#f4f4f5] border-4 border-black px-3 py-2.5 font-sans text-sm"
              />
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingCheckout(null)}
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
    </section>
  );
}
