export type UsuarioTipo = 'usuario' | 'parceiro' | 'admin' | (string & {});

export interface CreateUsuarioRequest {
  nome: string;
  email: string;
  senha: string;
  telefone?: string | null;
}

export interface CreateUsuarioResponse {
  mensagem: string;
  id: number;
}

export interface UsuarioListItem {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  tipo: UsuarioTipo;
  ativo: number;
  criado_em: string;
}

export type UsuarioDetail = UsuarioListItem;

export interface UpdateUsuarioRequest {
  nome: string;
  email: string;
  telefone?: string | null;
  tipo: UsuarioTipo;
}

export interface UpdateUsuarioResponse {
  mensagem: string;
}

export interface DesativarUsuarioResponse {
  mensagem: string;
}
