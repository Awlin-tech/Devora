import axios from 'axios';

let inMemoryToken: string | null = null;
let tokenProvider: (() => Promise<string | null>) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function setTokenProvider(provider: (() => Promise<string | null>) | null): void {
  tokenProvider = provider;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

api.interceptors.request.use(async (config) => {
  let token = inMemoryToken;
  if (tokenProvider) {
    try {
      const fresh = await tokenProvider();
      if (fresh) {
        token = fresh;
        inMemoryToken = fresh;
      }
    } catch {
      // Fall back to existing in-memory token if refresh fails transiently
    }
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
