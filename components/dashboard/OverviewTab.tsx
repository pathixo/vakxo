'use client';

import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatDate, formatPrice } from '@/lib/cashfree';
import type { Payment, Subscription, User } from '@/types/api';

interface OverviewTabProps {
  user: User;
  activeSubs: Subscription[];
  payments: Payment[];
  onGoBilling: () => void;
}

export default function OverviewTab({
  user,
  activeSubs,
  payments,
  onGoBilling,
}: OverviewTabProps) {
  const primarySub = activeSubs[0] ?? null;
  const completedPayments = payments.filter((p) => p.status === 'completed');
  const totalSpent = completedPayments.reduce((sum, p) => sum + p.amount, 0);
  const pendingCount = payments.filter((p) => p.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Active Membership Hero */}
      <div
        className={`border-4 border-black p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          primarySub
            ? 'bg-volt text-black shadow-sb'
            : 'bg-white text-black shadow-[6px_6px_0_#CCFF00]'
        }`}
      >
        <div>
          <span className="inline-block bg-black text-volt font-space text-[10px] font-bold uppercase tracking-[0.12em] px-3 py-1 mb-3">
            {primarySub ? 'Membership Active' : 'No Active Membership'}
          </span>
          <h2 className="font-ranchers text-3xl sm:text-4xl uppercase leading-none">
            {primarySub
              ? primarySub.plan.name
              : `Ready to unlock Vakxo, ${user.name?.split(' ')[0] || 'Developer'}?`}
          </h2>
          <p className="font-space text-xs text-black/70 mt-2">
            {primarySub
              ? `Valid until ${formatDate(primarySub.expiresAt)} · ${primarySub.plan.durationDays}-day cycle`
              : 'Pick a Local plan to activate your desktop & voice-native workflow.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          {primarySub ? (
            <button
              type="button"
              onClick={onGoBilling}
              className="bg-black text-white font-space text-xs font-bold uppercase tracking-[0.1em] px-5 py-3 border-4 border-black hover:bg-white hover:text-black transition-colors cursor-pointer"
            >
              Manage Billing →
            </button>
          ) : (
            <Link
              href="/pricing"
              className="bg-black text-white font-space text-xs font-bold uppercase tracking-[0.1em] px-5 py-3 border-4 border-black shadow-[4px_4px_0_#CCFF00] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
            >
              View Plans →
            </Link>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white text-black border-4 border-black p-5 shadow-s4">
          <span className="font-space text-[10px] font-bold uppercase text-black/50">
            Active Plans
          </span>
          <div className="font-ranchers text-4xl mt-1">{activeSubs.length}</div>
        </div>
        <div className="bg-white text-black border-4 border-black p-5 shadow-s4">
          <span className="font-space text-[10px] font-bold uppercase text-black/50">
            Completed Orders
          </span>
          <div className="font-ranchers text-4xl mt-1">
            {completedPayments.length}
          </div>
        </div>
        <div className="bg-white text-black border-4 border-black p-5 shadow-s4">
          <span className="font-space text-[10px] font-bold uppercase text-black/50">
            Total Billed
          </span>
          <div className="font-ranchers text-4xl mt-1">
            {formatPrice(totalSpent)}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white text-black border-4 border-black p-6 shadow-sb">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-ranchers text-2xl uppercase leading-none">
              Recent Activity
            </h3>
            {pendingCount > 0 && (
              <p className="font-space text-[11px] text-[#92400e] font-bold mt-1">
                {pendingCount} pending payment{pendingCount > 1 ? 's' : ''}{' '}
                awaiting confirmation
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onGoBilling}
            className="font-space text-[11px] font-bold uppercase underline cursor-pointer"
          >
            View All →
          </button>
        </div>

        {payments.length === 0 ? (
          <p className="text-sm text-black/60">
            No orders yet.{' '}
            <Link href="/pricing" className="underline font-semibold text-black">
              Choose a plan
            </Link>{' '}
            to get started.
          </p>
        ) : (
          <div className="divide-y-2 divide-black/10">
            {payments.slice(0, 4).map((payment) => (
              <div
                key={payment.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-bold text-sm">
                    {payment.plan ? payment.plan.name : payment.planId}
                  </span>
                  <StatusBadge status={payment.status} />
                </div>
                <div className="font-space text-xs text-black/65">
                  {formatPrice(payment.amount, payment.currency)} ·{' '}
                  {formatDate(payment.createdAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
