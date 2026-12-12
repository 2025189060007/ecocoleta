import axios, { AxiosHeaders, type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { getApiBaseUrl, isApiConfigured } from './config';
import { ApiError, normalizeApiError } from './errors';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryParamValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryParamValue>;

export interface RequestOptions {
  method?: HttpMethod;
  query?: QueryParams;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
}

type AuthHeaderProvider = () => Promise<Record<string, string>> | Record<string, string>;

let authHeaderProvider: AuthHeaderProvider | null = null;

export function setAuthHeaderProvider(provider: AuthHeaderProvider | null): void {
  authHeaderProvider = provider;
}

function sanitizeQueryParams(query?: QueryParams): Record<string, string | number | boolean> | undefined {
  if (!query) {
    return undefined;
  }

  const sanitized: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      sanitized[key] = value;
    }
  }

  return Object.keys(sanitized).length > 0 ? sanitized : undefined;
}

export const axiosInstance: AxiosInstance = axios.create({
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

axiosInstance.interceptors.request.use(async (config) => {
  if (!isApiConfigured()) {
    throw new ApiError({
      code: 'NOT_CONFIGURED',
      message:
        'A URL base da API não está configurada. Defina a variável de ambiente EXPO_PUBLIC_API_URL.',
    });
  }

  config.baseURL = getApiBaseUrl();

  if (authHeaderProvider) {
    const authHeaders = await authHeaderProvider();
    const mergedHeaders = AxiosHeaders.from(config.headers);
    for (const [key, value] of Object.entries(authHeaders)) {
      mergedHeaders.set(key, value);
    }
    config.headers = mergedHeaders;
  }

  return config;
});

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    query,
    body,
    headers,
    timeoutMs,
    signal,
  } = options;

  const config: AxiosRequestConfig = {
    url: path.startsWith('/') ? path : `/${path}`,
    method,
    params: sanitizeQueryParams(query),
    data: method !== 'GET' ? body : undefined,
    headers,
    timeout: timeoutMs,
    signal,
  };

  try {
    const response = await axiosInstance.request<T>(config);
    return response.data;
  } catch (error) {
    throw normalizeApiError(error);
  }
}

export const httpClient = {
  get<T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'GET' });
  },
  post<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'POST', body });
  },
  put<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'PUT', body });
  },
  patch<T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return request<T>(path, { ...options, method: 'PATCH', body });
  },
  delete<T>(path: string, options?: Omit<RequestOptions, 'method'>) {
    return request<T>(path, { ...options, method: 'DELETE' });
  },
};
