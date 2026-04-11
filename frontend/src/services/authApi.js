import { readStoredSession } from '../auth/session';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:4000';

const request = async (path, options = {}) => {
  const session = readStoredSession();
  const token = options.token ?? session?.token;
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    throw new Error(payload?.error ?? `Request failed with status ${response.status}`);
  }

  return payload;
};

export const authApi = {
  checkUsername(username) {
    return request('/auth/username/check', {
      method: 'POST',
      body: JSON.stringify({ username }),
    });
  },

  requestOtp({ mode, target }) {
    return request('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify({ mode, channel: 'email', target }),
    });
  },

  verifyOtp({ mode, username, target, otp }) {
    return request('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mode, username, channel: 'email', target, otp }),
    });
  },

  getSession(token) {
    return request('/auth/session', { token });
  },

  getProfile(token) {
    return request('/profile/me', { token });
  },
};

export { API_BASE_URL, request };
