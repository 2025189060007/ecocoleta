import { httpClient } from './api';
import type {
  CreateMaterialRequest,
  CreateMaterialResponse,
  Material,
  MaterialMessageResponse,
  UpdateMaterialRequest,
} from '../types/material';

export const materialService = {
  listar(): Promise<Material[]> {
    return httpClient.get<Material[]>('/materiais');
  },
  buscarPorId(id: number): Promise<Material> {
    return httpClient.get<Material>(`/materiais/${id}`);
  },
  criar(payload: CreateMaterialRequest): Promise<CreateMaterialResponse> {
    return httpClient.post<CreateMaterialResponse>('/materiais', payload);
  },
  atualizar(
    id: number,
    payload: UpdateMaterialRequest
  ): Promise<MaterialMessageResponse> {
    return httpClient.put<MaterialMessageResponse>(`/materiais/${id}`, payload);
  },
  desativar(id: number): Promise<MaterialMessageResponse> {
    return httpClient.patch<MaterialMessageResponse>(`/materiais/${id}/desativar`);
  },
};
