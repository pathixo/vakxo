const DEFAULT_API_URL = 'https://vakxo-backend.onrender.com';

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
).replace(/\/$/, '');

const ACCESS_KEY = 'vakxo.access_token';
const REFRESH_KEY = 'vakxo.refresh_token';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

export function getStoredRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function setStoredTokens(
  accessToken: string,
  refreshToken: string,
): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ACCESS_KEY, accessToken);
    window.sessionStorage.setItem(REFRESH_KEY, refreshToken);
  } catch {
    // Ignore storage quota / private-mode restrictions; cookies may still work.
  }
}

export function clearStoredTokens(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ACCESS_KEY);
    window.sessionStorage.removeItem(REFRESH_KEY);
  } catch {
    // Ignore storage errors.
  }
}

let refreshPromise: Promise<boolean> | null = null;

export async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    const storedRefresh = getStoredRefreshToken();
    refreshPromise = fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      ...(storedRefresh
        ? {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: storedRefresh }),
          }
        : {}),
    })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 401) clearStoredTokens();
          return false;
        }
        const data = (await res.json().catch(() => null)) as {
          accessToken?: string;
          refreshToken?: string;
        } | null;
        if (data?.accessToken && data?.refreshToken) {
          setStoredTokens(data.accessToken, data.refreshToken);
        }
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

let exchange: { code: string; promise: Promise<void> } | undefined;

export function exchangeAuthCode(code: string): Promise<void> {
  if (exchange?.code === code) return exchange.promise;
  const promise = exchangeCode(code);
  exchange = { code, promise };
  return promise;
}

async function exchangeCode(code: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/v1/auth/exchange`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(
      res.status,
      (error && typeof error.message === 'string' && error.message) ||
        'Could not complete sign-in exchange',
    );
  }

  const data = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };
  setStoredTokens(data.accessToken, data.refreshToken);
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const buildConfig = (): RequestInit => {
    const token = getStoredAccessToken();
    const headers: Record<string, string> = {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string> | undefined) ?? {}),
    };
    return {
      ...options,
      credentials: 'include',
      headers,
    };
  };

  const attemptedToken = getStoredAccessToken();
  let res = await fetch(`${API_URL}${path}`, buildConfig());

  if (
    res.status === 401 &&
    !path.startsWith('/api/v1/auth/refresh') &&
    !path.startsWith('/api/v1/auth/exchange')
  ) {
    const currentToken = getStoredAccessToken();
    if ((currentToken && currentToken !== attemptedToken) || (await refreshSession())) {
      res = await fetch(`${API_URL}${path}`, buildConfig());
    }
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: res.statusText }));
    throw new ApiError(
      res.status,
      (error && typeof error.message === 'string' && error.message) ||
        `Request failed (${res.status})`,
    );
  }

  return res.json() as Promise<T>;
}

export function getGoogleLoginUrl(returnTo?: string): string {
  const params = new URLSearchParams();
  if (returnTo) params.set('returnTo', returnTo);
  if (typeof window !== 'undefined' && window.location?.origin) {
    params.set('frontendUrl', window.location.origin);
  }
  const qs = params.toString();
  return `${API_URL}/api/v1/auth/google${qs ? `?${qs}` : ''}`;
}

