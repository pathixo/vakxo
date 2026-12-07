'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/AuthProvider';
import BillingTab from '@/components/dashboard/BillingTab';
import OverviewTab from '@/components/dashboard/OverviewTab';
import SettingsTab from '@/components/dashboard/SettingsTab';
import BrutalNotice from '@/components/ui/BrutalNotice';
import { apiFetch } from '@/lib/api';
import type { Payment, Subscription } from '@/types/api';

type DashboardTab = 'overview' | 'billing' | 'settings';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, setUser, logout } = useAuth();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [activeSubs, setActiveSubs] = useState<Subscription[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [notice, setNotice] = useState<{
    kind: 'ok' | 'warn' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login');
    }
  }, [authLoading, user, router]);

  const loadBilling = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [allSubs, active, allPayments] = await Promise.all([
        apiFetch<Subscription[]>('/api/v1/subscriptions/me'),
        apiFetch<Subscription[]>('/api/v1/subscriptions/me/active'),
        apiFetch<Payment[]>('/api/v1/payments/me'),
      ]);
      setSubs(allSubs);
      setActiveSubs(active);
      setPayments(allPayments);
    } catch (err) {
      setNotice({
        kind: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to load billing data',
      });
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      apiFetch<Subscription[]>('/api/v1/subscriptions/me'),
      apiFetch<Subscription[]>('/api/v1/subscriptions/me/active'),
      apiFetch<Payment[]>('/api/v1/payments/me'),
    ])
      .then(([allSubs, activeList, allPayments]) => {
        if (!active) return;
        setSubs(allSubs);
        setActiveSubs(activeList);
        setPayments(allPayments);
      })
      .catch((err) => {
        if (active) {
          setNotice({
            kind: 'error',
            message:
              err instanceof Error ? err.message : 'Failed to load billing data',
          });
        }
      })
      .finally(() => {
        if (active) setDataLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (authLoading || !user) {
    return (
      <main className="min-h-[calc(100svh-72px)] bg-dark flex items-center justify-center px-5">
        <p className="font-space text-xs uppercase tracking-[0.15em] text-volt">
          Loading workspace…
        </p>
      </main>
    );
  }

  const navItems: Array<{ id: DashboardTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'billing', label: 'Billing & Plans' },
    { id: 'settings', label: 'Account' },
  ];

  return (
    <main className="min-h-[calc(100svh-72px)] bg-dark text-white px-5 sm:px-8 lg:px-12 py-10">
      <div className="max-w-screen-xl mx-auto">
        {/* Top Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b-4 border-white/15 mb-8">
          <div>
            <span className="font-space text-[10px] font-bold uppercase tracking-[0.15em] text-volt block mb-2">
              {'// Vakxo Workspace'}
            </span>
            <h1 className="font-ranchers text-[clamp(36px,5vw,56px)] leading-[0.9] uppercase">
              {user.name || user.email}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/pricing"
              className="bg-volt text-black font-space text-xs font-bold uppercase px-4 py-2.5 border-4 border-black shadow-s4 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
            >
              Plans →
            </Link>
            <button
              type="button"
              onClick={() => void loadBilling()}
              className="bg-white text-black font-space text-xs font-bold uppercase px-4 py-2.5 border-4 border-black cursor-pointer"
            >
              Refresh
            </button>
          </div>
        </div>

        {notice && (
          <div className="mb-6">
            <BrutalNotice
              kind={notice.kind}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          </div>
        )}

        {/* Workspace Shell: Sidebar + Active Tab */}
        <div className="grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-8 items-start">
          <aside className="bg-white text-black border-4 border-black p-3 shadow-[6px_6px_0_#CCFF00] flex lg:flex-col gap-2 overflow-x-auto">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`text-left font-space text-xs font-bold uppercase tracking-[0.08em] px-4 py-3 border-2 transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-black text-volt border-black'
                      : 'bg-transparent text-black border-transparent hover:bg-black/5'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </aside>

          <section className="min-w-0">
            {tab === 'overview' && (
              <OverviewTab
                user={user}
                activeSubs={activeSubs}
                payments={payments}
                onGoBilling={() => setTab('billing')}
              />
            )}
            {tab === 'billing' && (
              <BillingTab
                user={user}
                subs={subs}
                payments={payments}
                loading={dataLoading}
                onRefresh={loadBilling}
                onNotify={setNotice}
              />
            )}
            {tab === 'settings' && (
              <SettingsTab
                user={user}
                onUserUpdated={setUser}
                onLogout={logout}
                onNotify={setNotice}
              />
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
