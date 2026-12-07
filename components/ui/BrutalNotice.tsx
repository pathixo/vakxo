'use client';

import type { ReactNode } from 'react';

export interface BrutalNoticeProps {
  kind: 'ok' | 'warn' | 'error';
  message: string;
  action?: ReactNode;
  onDismiss?: () => void;
}

const STYLES: Record<BrutalNoticeProps['kind'], string> = {
  ok: 'bg-volt text-black',
  warn: 'bg-[#fef3c7] text-[#92400e]',
  error: 'bg-[#fee2e2] text-[#991b1b]',
};

export default function BrutalNotice({
  kind,
  message,
  action,
  onDismiss,
}: BrutalNoticeProps) {
  return (
    <div
      role="status"
      className={`border-4 border-black p-4 font-space text-xs font-bold flex flex-wrap items-center justify-between gap-3 shadow-s4 ${STYLES[kind]}`}
    >
      <span>{message}</span>
      <div className="flex items-center gap-3">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="underline uppercase cursor-pointer"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
