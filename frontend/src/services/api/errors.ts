import axios from 'axios';

export type ApiErrorCode =
  | 'NOT_CONFIGURED'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'CANCELED'
  | 'HTTP_ERROR'
  | 'PARSE_ERROR';

export interface ApiErrorOptions {
  code: ApiErrorCode;
  message: string;
  status?: number | null;
  details?: unknown;
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number | null;
  readonly details?: unknown;

  constructor({ code, message, status = null, details }: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return new ApiError({
        code: 'CANCELED',
        message: 'A requisição foi cancelada.',
        details: error.message,
      });
    }

    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new ApiError({
        code: 'TIMEOUT',
        message: 'A requisição demorou mais do que o esperado. Tente novamente.',
        details: error.message,
      });
    }

    if (error.response) {
      const { status, data } = error.response;
      let serverMessage: string | null = null;

      if (typeof data === 'object' && data !== null) {
        const record = data as Record<string, unknown>;
        if (typeof record.mensagem === 'string' && record.mensagem.trim()) {
          serverMessage = record.mensagem;
        } else if (typeof record.message === 'string' && record.message.trim()) {
          serverMessage = record.message;
        } else if (typeof record.erro === 'string' && record.erro.trim()) {
          serverMessage = record.erro;
        }
      }

      return new ApiError({
        code: 'HTTP_ERROR',
        status,
        message: serverMessage ?? `Erro na requisição (HTTP ${status}).`,
        details: data,
      });
    }

    return new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      details: error.message,
    });
  }

  if (error instanceof Error) {
    if (error.name === 'AbortError') {
      return new ApiError({
        code: 'TIMEOUT',
        message: 'A requisição demorou mais do que o esperado. Tente novamente.',
      });
    }

    return new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
      details: error.message,
    });
  }

  return new ApiError({
    code: 'NETWORK_ERROR',
    message: 'Ocorreu um erro inesperado na comunicação com a API.',
    details: error,
  });
}
