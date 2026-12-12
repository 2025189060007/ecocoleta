import { httpClient, type QueryParams } from './api';
import type {
  AlterarStatusPontoRequest,
  CreatePontoResponse,
  ListarPontosParams,
  PontoColeta,
  PontoMessageResponse,
  SavePontoRequest,
} from '../types/ponto';

export const pontoService = {
  listar(params?: ListarPontosParams): Promise<PontoColeta[]> {
    const query: QueryParams = {};

    if (params?.material_id) {
      query.material_id = params.material_id;
    }

    if (params?.materiais !== undefined) {
      if (Array.isArray(params.materiais)) {
        if (params.materiais.length > 0) {
          query.materiais = params.materiais.join(',');
        }
      } else if (params.materiais.trim() !== '') {
        query.materiais = params.materiais.trim();
      }
    }

    if (params?.modo_materiais) {
      query.modo_materiais = params.modo_materiais;
    }

    return httpClient.get<PontoColeta[]>('/pontos', { query });
  },
  buscarPorId(id: number): Promise<PontoColeta> {
    return httpClient.get<PontoColeta>(`/pontos/${id}`);
  },
  criar(payload: SavePontoRequest): Promise<CreatePontoResponse> {
    return httpClient.post<CreatePontoResponse>('/pontos', payload);
  },
  atualizar(id: number, payload: SavePontoRequest): Promise<PontoMessageResponse> {
    return httpClient.put<PontoMessageResponse>(`/pontos/${id}`, payload);
  },
  alterarStatus(
    id: number,
    payload: AlterarStatusPontoRequest
  ): Promise<PontoMessageResponse> {
    return httpClient.patch<PontoMessageResponse>(`/pontos/${id}/status`, payload);
  },
};
