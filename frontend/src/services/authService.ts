import { httpClient } from './api';
import type { LoginRequest, LoginResponse } from '../types/auth';

export const authService = {
  login(credentials: LoginRequest): Promise<LoginResponse> {
    return httpClient.post<LoginResponse>('/auth/login', credentials);
  },
};
