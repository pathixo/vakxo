'use client';

import Link from 'next/link';
import { useAuth } from './AuthProvider';

export default function NavbarAuth() {
  const { user, loading, logout } = useAuth();

  return (
    <div className="flex items-center gap-2 md:gap-3">
      <Link
        href="/pricing"
        className="font-space text-[10px] md:text-[11px] font-bold uppercase tracking-[0.1em] text-black px-3 py-2 border-2 border-transparent hover:border-black rounded-lg transition-all whitespace-nowrap"
      >
        Pricing
      </Link>

      {loading ? (
        <div
          className="h-[36px] w-[88px] bg-black/10 rounded-lg animate-pulse"
          aria-hidden="true"
        />
      ) : user ? (
        <>
          <Link
            href="/dashboard"
            className="font-space text-[10px] md:text-[11px] font-bold uppercase tracking-[0.1em] bg-volt text-black px-3.5 py-2 border-4 border-black rounded-lg shadow-s4 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all whitespace-nowrap"
          >
            Dashboard
          </Link>
          <button
            type="button"
            onClick={() => void logout()}
            className="hidden sm:inline-flex font-space text-[10px] font-bold uppercase tracking-[0.1em] bg-white text-black px-3 py-2 border-4 border-black rounded-lg hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Log out
          </button>
        </>
      ) : (
        <Link
          href="/login"
          className="font-space text-[10px] md:text-[11px] font-bold uppercase tracking-[0.1em] bg-black text-white px-4 py-2.5 md:px-[20px] md:py-2.5 border-4 border-black rounded-lg shadow-[4px_4px_0_#CCFF00] hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all whitespace-nowrap"
        >
          Sign In ↗
        </Link>
      )}
    </div>
  );
}
