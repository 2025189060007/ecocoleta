export interface Material {
  id: number;
  nome: string;
  descricao: string | null;
  ativo: number;
}

export interface CreateMaterialRequest {
  nome: string;
  descricao?: string | null;
}

export interface CreateMaterialResponse {
  mensagem: string;
  id: number;
}

export interface UpdateMaterialRequest {
  nome: string;
  descricao?: string | null;
}

export interface MaterialMessageResponse {
  mensagem: string;
}
