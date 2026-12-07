import type { PaymentStatus, SubscriptionStatus } from '@/types/api';

const BADGE_CLASSES: Record<string, string> = {
  completed: 'bg-volt text-black',
  active: 'bg-volt text-black',
  failed: 'bg-[#fee2e2] text-[#991b1b]',
  cancelled: 'bg-[#fee2e2] text-[#991b1b]',
  expired: 'bg-[#e4e4e7] text-[#3f3f46]',
  paused: 'bg-[#fef3c7] text-[#92400e]',
  pending: 'bg-[#fef3c7] text-[#92400e]',
};

export default function StatusBadge({
  status,
}: {
  status: PaymentStatus | SubscriptionStatus;
}) {
  return (
    <span
      className={`inline-flex items-center font-space text-[10px] font-bold uppercase tracking-[0.08em] px-2.5 py-0.5 border-2 border-black ${
        BADGE_CLASSES[status] ?? 'bg-[#f4f4f5] text-black'
      }`}
    >
      {status}
    </span>
  );
}
