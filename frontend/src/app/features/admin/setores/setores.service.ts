import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { SetorAtualizarInput, SetorCriarInput, SetorDto } from '@nexora/shared';
import type { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SetoresService {
  private readonly http = inject(HttpClient);

  listar(): Observable<SetorDto[]> {
    return this.http.get<SetorDto[]>('/api/setores');
  }

  criar(dados: SetorCriarInput): Observable<SetorDto> {
    return this.http.post<SetorDto>('/api/setores', dados);
  }

  atualizar(id: number, dados: SetorAtualizarInput): Observable<SetorDto> {
    return this.http.patch<SetorDto>(`/api/setores/${id}`, dados);
  }
}
