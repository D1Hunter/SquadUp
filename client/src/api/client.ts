import type { AuthResponse, UploadResponse } from '../types';

const ACCESS_TOKEN_KEY = 'squadup_access_token';
const REFRESH_TOKEN_KEY = 'squadup_refresh_token';
const API_BASE = '/api';

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export const tokenStorage = {
  getAccessToken: (): string | null => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken: string, refreshToken: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

type AuthFailureListener = () => void;
const authFailureListeners = new Set<AuthFailureListener>();

export function onAuthFailure(listener: AuthFailureListener): () => void {
  authFailureListeners.add(listener);
  return () => {
    authFailureListeners.delete(listener);
  };
}

function notifyAuthFailure() {
  authFailureListeners.forEach((fn) => fn());
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) {
    tokenStorage.clear();
    notifyAuthFailure();
    return null;
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${refreshToken}`,
          },
        });

        if (!res.ok) {
          tokenStorage.clear();
          notifyAuthFailure();
          return null;
        }

        const data = (await res.json()) as AuthResponse;
        tokenStorage.setTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      } catch {
        tokenStorage.clear();
        notifyAuthFailure();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function parseErrorResponse(res: Response): Promise<ApiError> {
  let message = `Помилка запиту (${res.status})`;
  let details: unknown;

  try {
    const body = await res.json();
    details = body;
    if (Array.isArray(body?.message)) {
      message = body.message.join('. ');
    } else if (typeof body?.message === 'string') {
      message = body.message;
    }
  } catch {
    // response body is not JSON
  }

  return new ApiError(res.status, message, details);
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, headers: customHeaders, skipAuthRefresh = false, ...rest } = options;

  const buildHeaders = (token: string | null): HeadersInit => {
    const h: Record<string, string> = {};
    if (body !== undefined && !(body instanceof FormData)) {
      h['Content-Type'] = 'application/json';
    }
    if (token) {
      h['Authorization'] = `Bearer ${token}`;
    }
    if (customHeaders) {
      Object.assign(h, customHeaders);
    }
    return h;
  };

  const execute = (token: string | null) =>
    fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: buildHeaders(token),
      body:
        body === undefined
          ? undefined
          : body instanceof FormData
            ? body
            : JSON.stringify(body),
    });

  let res = await execute(tokenStorage.getAccessToken());

  if (
    res.status === 401 &&
    !skipAuthRefresh &&
    tokenStorage.getRefreshToken()
  ) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) {
      res = await execute(newAccessToken);
    }
  }

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function uploadImage(
  file: File,
  folder: 'avatars' | 'events' | 'groups' | 'general' = 'events',
): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest<UploadResponse>(`/uploads?folder=${folder}`, {
    method: 'POST',
    body: formData,
  });
}
