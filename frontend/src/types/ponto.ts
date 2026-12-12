export type PontoStatus = 'aprovado' | 'pendente' | 'inativo' | (string & {});

export interface PontoMaterial {
  id: number;
  nome: string;
  descricao: string | null;
  observacao: string | null;
}

export interface PontoMaterialInput {
  material_id: number;
  observacao?: string | null;
}

export type ModoFiltroMateriais = 'qualquer' | 'todos';

export interface ListarPontosParams {
  material_id?: number;
  materiais?: number[] | string;
  modo_materiais?: ModoFiltroMateriais;
}

export interface PontoColeta {
  id: number;
  nome: string;
  descricao: string | null;
  responsavel_id: number | null;
  cep: string | null;
  logradouro: string;
  numero: string | null;
  complemento: string | null;
  bairro: string;
  cidade: string;
  estado: string;
  latitude: number | string | null;
  longitude: number | string | null;
  telefone: string | null;
  email: string | null;
  horario_abertura: string | null;
  horario_fechamento: string | null;
  dias_funcionamento: string | null;
  status: PontoStatus;
  criado_em: string;
  atualizado_em: string;
  materiais?: PontoMaterial[];
}

export interface SavePontoRequest {
  nome: string;
  descricao?: string | null;
  cep?: string | null;
  logradouro: string;
  numero?: string | null;
  complemento?: string | null;
  bairro: string;
  cidade: string;
  estado: string;
  latitude?: number | null;
  longitude?: number | null;
  telefone?: string | null;
  email?: string | null;
  horario_abertura?: string | null;
  horario_fechamento?: string | null;
  dias_funcionamento?: string | null;
  materiais: Array<number | PontoMaterialInput>;
}

export interface CreatePontoResponse {
  mensagem: string;
  id: number;
}

export interface PontoMessageResponse {
  mensagem: string;
}

export interface AlterarStatusPontoRequest {
  status: 'pendente' | 'aprovado' | 'inativo';
}
