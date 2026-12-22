import { useAuthStore } from '../store/authStore';
import { captureApiError, trackApiRequest } from './monitoring';

export const API_CONFIG = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api/v1',
  useMock: process.env.EXPO_PUBLIC_USE_MOCK === 'true',
  timeoutMs: 12000,
};

interface ApiEnvelope<T> {
  data: T | null;
  statusCode: number;
}

interface RefreshResponse {
  token?: string;
  accessToken?: string;
  refreshToken?: string;
}

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const { refreshToken, updateTokens, logout } = useAuthStore.getState();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${API_CONFIG.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) {
        logout();
        return null;
      }
      const raw = (await response.json()) as RefreshResponse | ApiEnvelope<RefreshResponse>;
      const payload =
        typeof raw === 'object' && raw !== null && 'data' in raw && raw.data
          ? raw.data
          : (raw as RefreshResponse);
      const nextAccess = payload?.accessToken ?? payload?.token ?? null;
      if (!nextAccess) {
        logout();
        return null;
      }
      updateTokens(nextAccess, payload.refreshToken ?? refreshToken);
      return nextAccess;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

const NO_REFRESH_ENDPOINTS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/reset-password'];

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  allowRefresh = true
): Promise<T> {
  const token = useAuthStore.getState().token;
  const method = (options.method ?? 'GET').toUpperCase();
  const startTime = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    const durationMs = Date.now() - startTime;
    trackApiRequest(endpoint, method, response.status, durationMs);

    if (
      response.status === 401 &&
      allowRefresh &&
      !NO_REFRESH_ENDPOINTS.some((path) => endpoint.startsWith(path))
    ) {
      const nextToken = await attemptTokenRefresh();
      if (nextToken) {
        return apiRequest<T>(endpoint, options, false);
      }
      useAuthStore.getState().logout();
      throw new ApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 401, 'UNAUTHORIZED');
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const message =
        typeof errBody.message === 'string'
          ? errBody.message
          : Array.isArray(errBody.message)
            ? errBody.message.join(', ')
            : 'Không thể xử lý yêu cầu từ máy chủ.';
      captureApiError(endpoint, method, response.status, message, durationMs);
      throw new ApiError(message, response.status, errBody.code);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const body = (await response.json()) as T | ApiEnvelope<T>;
    if (
      typeof body === 'object' &&
      body !== null &&
      'statusCode' in body &&
      'data' in body
    ) {
      if (body.data === null) {
        return undefined as T;
      }
      return body.data;
    }

    return body as T;
  } catch (error) {
    const durationMs = Date.now() - startTime;
    if (error instanceof ApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      captureApiError(endpoint, method, 408, 'Request timed out', durationMs);
      throw new ApiError(
        `Hết thời gian kết nối tới máy chủ (${API_CONFIG.baseUrl}). Hãy kiểm tra Backend và mạng Wi-Fi.`,
        408,
        'TIMEOUT'
      );
    }
    captureApiError(
      endpoint,
      method,
      0,
      error instanceof Error ? error.message : 'Network error',
      durationMs
    );
    throw new ApiError(
      `Không thể kết nối tới máy chủ (${API_CONFIG.baseUrl}). Hãy kiểm tra Backend đang chạy và cùng mạng Wi-Fi.`,
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timer);
  }
}
