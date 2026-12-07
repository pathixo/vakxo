import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, getGoogleLoginUrl } from './api';

describe('api client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds Google login URL from backend origin', () => {
    expect(getGoogleLoginUrl()).toMatch(
      /\/api\/v1\/auth\/google(\?frontendUrl=.*)?$/,
    );
    expect(getGoogleLoginUrl('/pricing')).toMatch(
      /\/api\/v1\/auth\/google\?returnTo=%2Fpricing/,
    );
  });

  it('includes credentials and retries once after 401 refresh', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Expired' }), { status: 401 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ accessToken: 'new' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: 'user-1' }), { status: 200 }),
      );

    const user = await apiFetch<{ id: string }>('/api/v1/auth/me');
    expect(user).toEqual({ id: 'user-1' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[0]?.[1]?.credentials).toBe('include');
    expect(fetchMock.mock.calls[1]?.[0]).toMatch(/\/api\/v1\/auth\/refresh$/);
  });
});
