'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ApiError, apiFetch } from '@/lib/api';
import { formatDate } from '@/lib/cashfree';
import type { User } from '@/types/api';

interface SettingsTabProps {
  user: User;
  onUserUpdated: (user: User | null) => void;
  onLogout: () => Promise<void>;
  onNotify: (notice: { kind: 'ok' | 'warn' | 'error'; message: string }) => void;
}

export default function SettingsTab({
  user,
  onUserUpdated,
  onLogout,
  onNotify,
}: SettingsTabProps) {
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy('save');
    try {
      const updated = await apiFetch<User>('/api/v1/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name: (name ?? user.name ?? '').trim() || undefined,
          avatar: (avatar ?? user.avatar ?? '').trim() || undefined,
        }),
      });
      onUserUpdated(updated);
      onNotify({ kind: 'ok', message: 'Profile saved.' });
    } catch (err) {
      onNotify({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Profile update failed',
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        'Delete your Vakxo account permanently? This cannot be undone.',
      )
    ) {
      return;
    }
    setBusy('delete');
    try {
      await apiFetch<{ message: string }>('/api/v1/users/me', {
        method: 'DELETE',
      });
      onUserUpdated(null);
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        onNotify({
          kind: 'warn',
          message:
            'Accounts with billing history cannot be deleted automatically. Contact support@vakxo.com.',
        });
      } else {
        onNotify({
          kind: 'error',
          message:
            err instanceof Error ? err.message : 'Could not delete account',
        });
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-white text-black border-4 border-black p-6 sm:p-7 shadow-sb space-y-4"
      >
        <h2 className="font-ranchers text-2xl sm:text-3xl uppercase leading-none">
          Profile
        </h2>
        <div className="font-space text-xs text-black/60">
          {user.email} · Joined {formatDate(user.createdAt)}
        </div>

        <label className="block font-space text-[11px] font-bold uppercase">
          Display Name
          <input
            type="text"
            maxLength={100}
            value={name ?? user.name ?? ''}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full bg-[#f4f4f5] border-4 border-black px-3 py-2.5 font-sans text-sm"
          />
        </label>

        <label className="block font-space text-[11px] font-bold uppercase">
          Avatar URL
          <input
            type="url"
            maxLength={2048}
            value={avatar ?? user.avatar ?? ''}
            onChange={(e) => setAvatar(e.target.value)}
            placeholder="https://..."
            className="mt-1.5 w-full bg-[#f4f4f5] border-4 border-black px-3 py-2.5 font-sans text-sm"
          />
        </label>

        <button
          type="submit"
          disabled={busy === 'save'}
          className="bg-black text-white font-space text-xs font-bold uppercase px-5 py-3 border-4 border-black shadow-[4px_4px_0_#CCFF00] hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all cursor-pointer disabled:opacity-50"
        >
          {busy === 'save' ? 'Saving…' : 'Save Changes'}
        </button>
      </form>

      <div className="bg-white text-black border-4 border-black p-6 sm:p-7 shadow-sb flex flex-col justify-between gap-6">
        <div>
          <h2 className="font-ranchers text-2xl sm:text-3xl uppercase leading-none mb-2">
            Session
          </h2>
          <p className="text-sm text-black/65 mb-4">
            Signed in with Google. Signing out revokes your active session on
            this browser.
          </p>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="bg-[#f4f4f5] text-black font-space text-xs font-bold uppercase px-5 py-2.5 border-4 border-black hover:bg-black hover:text-white transition-colors cursor-pointer"
          >
            Sign Out
          </button>
        </div>

        <div className="pt-5 border-t-4 border-black/10">
          <h3 className="font-space text-[11px] font-bold uppercase text-[#991b1b] mb-2">
            Delete Account
          </h3>
          <p className="text-xs text-black/60 mb-3">
            Permanently remove your account. Accounts with billing records are
            retained for tax &amp; audit compliance.
          </p>
          <button
            type="button"
            disabled={busy === 'delete'}
            onClick={() => void handleDelete()}
            className="bg-[#fee2e2] text-[#991b1b] font-space text-xs font-bold uppercase px-4 py-2.5 border-4 border-black cursor-pointer disabled:opacity-50"
          >
            {busy === 'delete' ? 'Deleting…' : 'Delete Account'}
          </button>
        </div>
      </div>
    </div>
  );
}
