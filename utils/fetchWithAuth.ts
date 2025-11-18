import { getStoredToken } from './tokenStore';

type AuthRequestInit = RequestInit & {
  authToken?: string | null;
};

export async function fetchWithAuth(input: RequestInfo | URL, init: AuthRequestInit = {}) {
  const { authToken, headers: initialHeaders, ...rest } = init;
  const token = authToken ?? getStoredToken();
  const headers = new Headers(initialHeaders || {});

  if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(input, {
    ...rest,
    headers,
  });
}