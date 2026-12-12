import { httpClient } from './api';
import type {
  CreateUsuarioRequest,
  CreateUsuarioResponse,
  DesativarUsuarioResponse,
  UpdateUsuarioRequest,
  UpdateUsuarioResponse,
  UsuarioDetail,
  UsuarioListItem,
} from '../types/usuario';

export const usuarioService = {
  listar(): Promise<UsuarioListItem[]> {
    return httpClient.get<UsuarioListItem[]>('/usuarios');
  },
  buscarPorId(id: number): Promise<UsuarioDetail> {
    return httpClient.get<UsuarioDetail>(`/usuarios/${id}`);
  },
  criar(payload: CreateUsuarioRequest): Promise<CreateUsuarioResponse> {
    return httpClient.post<CreateUsuarioResponse>('/usuarios', payload);
  },
  atualizar(
    id: number,
    payload: UpdateUsuarioRequest
  ): Promise<UpdateUsuarioResponse> {
    return httpClient.put<UpdateUsuarioResponse>(`/usuarios/${id}`, payload);
  },
  desativar(id: number): Promise<DesativarUsuarioResponse> {
    return httpClient.patch<DesativarUsuarioResponse>(`/usuarios/${id}/desativar`);
  },
};
