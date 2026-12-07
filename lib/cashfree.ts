export interface CashfreeInstance {
  checkout(options: {
    paymentSessionId: string;
    redirectTarget: '_modal' | '_self' | '_blank';
  }): Promise<{ error?: { message?: string } } | undefined>;
  subscriptionsCheckout(options: {
    subsSessionId: string;
    redirectTarget: '_self' | '_blank';
  }): Promise<unknown>;
}

declare global {
  interface Window {
    Cashfree?: (options: { mode: 'sandbox' | 'production' }) => CashfreeInstance;
  }
}

let cashfreePromise: Promise<NonNullable<Window['Cashfree']>> | null = null;

export function loadCashfree(): Promise<NonNullable<Window['Cashfree']>> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Cashfree SDK can only load in the browser'));
  }
  if (window.Cashfree) return Promise.resolve(window.Cashfree);
  if (!cashfreePromise) {
    cashfreePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
      script.async = true;
      script.onload = () => {
        if (window.Cashfree) {
          resolve(window.Cashfree);
        } else {
          cashfreePromise = null;
          reject(new Error('Cashfree SDK did not initialize'));
        }
      };
      script.onerror = () => {
        cashfreePromise = null;
        reject(new Error('Failed to load Cashfree checkout SDK'));
      };
      document.head.appendChild(script);
    });
  }
  return cashfreePromise;
}

export function formatPrice(amountPaise: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountPaise / 100);
  } catch {
    return `₹${(amountPaise / 100).toFixed(2)}`;
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}
