let authToken: string | null = null;

export const getStoredToken = (): string | null => {
  if (typeof window === 'undefined') {
    return authToken;
  }

  return authToken ?? window.localStorage.getItem('token');
};

export const setStoredToken = (token: string | null) => {
  authToken = token;

  if (typeof window === 'undefined') {
    return;
  }

  if (token) {
    window.localStorage.setItem('token', token);
  } else {
    window.localStorage.removeItem('token');
  }
};

