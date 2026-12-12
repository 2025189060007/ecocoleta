export interface LoginRequest {
  email: string;
  senha: string;
}

export interface AuthUser {
  id: number;
  nome: string;
  email: string;
  tipo: string;
}

export interface LoginResponse {
  mensagem: string;
  usuario: AuthUser;
  token: string;
}
