import { useAuthStore } from '../store/authStore';

export const API_CONFIG = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8000/api/v1',
  useMock: (process.env.EXPO_PUBLIC_USE_MOCK ?? 'true') === 'true',
  timeoutMs: 12000,
};

interface ApiEnvelope<T> {
  data: T | null;
  statusCode: number;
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

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = useAuthStore.getState().token;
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

    if (response.status === 401) {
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
      throw new ApiError(
        message,
        response.status,
        errBody.code
      );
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
  } finally {
    clearTimeout(timer);
  }
}
