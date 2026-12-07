import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { UsuarioAtualizarInput, UsuarioCriarInput, UsuarioDto } from '@nexora/shared';
import type { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  listar(): Observable<UsuarioDto[]> {
    return this.http.get<UsuarioDto[]>('/api/usuarios');
  }

  criar(dados: UsuarioCriarInput): Observable<UsuarioDto> {
    return this.http.post<UsuarioDto>('/api/usuarios', dados);
  }

  atualizar(id: number, dados: UsuarioAtualizarInput): Observable<UsuarioDto> {
    return this.http.patch<UsuarioDto>(`/api/usuarios/${id}`, dados);
  }

  redefinirSenha(id: number, novaSenha: string): Observable<void> {
    return this.http.post<void>(`/api/usuarios/${id}/redefinir-senha`, { novaSenha });
  }
}
