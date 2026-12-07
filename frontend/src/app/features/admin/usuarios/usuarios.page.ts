import { Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ROTULO_PERFIL, type Perfil, type SetorDto, type UsuarioDto } from '@nexora/shared';
import { AuthService } from '../../../core/auth/auth.service';
import { mensagemDeErro } from '../../../core/http/erro';
import { SetoresService } from '../setores/setores.service';
import { RedefinirSenhaDialog } from './redefinir-senha.dialog';
import { UsuarioFormDialog, type UsuarioFormDados } from './usuario-form.dialog';
import { UsuariosService } from './usuarios.service';

@Component({
  selector: 'app-usuarios-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  template: `
    <section class="pagina">
      <div class="cabecalho-pagina">
        <h1>Usuários</h1>
        <mat-form-field subscriptSizing="dynamic">
          <mat-label>Buscar</mat-label>
          <input matInput (input)="busca.set($any($event.target).value)" />
        </mat-form-field>
        <button mat-flat-button (click)="abrirForm(null)">
          <mat-icon>add</mat-icon> Novo usuário
        </button>
      </div>

      @if (carregando()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (erro()) {
        <p class="erro-form" role="alert">{{ erro() }}</p>
      }

      <table mat-table [dataSource]="filtrados()">
        <ng-container matColumnDef="nome">
          <th mat-header-cell *matHeaderCellDef>Nome</th>
          <td mat-cell *matCellDef="let u">{{ u.nome }}</td>
        </ng-container>
        <ng-container matColumnDef="email">
          <th mat-header-cell *matHeaderCellDef>E-mail</th>
          <td mat-cell *matCellDef="let u">{{ u.email }}</td>
        </ng-container>
        <ng-container matColumnDef="perfil">
          <th mat-header-cell *matHeaderCellDef>Perfil</th>
          <td mat-cell *matCellDef="let u">{{ rotuloDe(u.perfil) }}</td>
        </ng-container>
        <ng-container matColumnDef="setor">
          <th mat-header-cell *matHeaderCellDef>Setor</th>
          <td mat-cell *matCellDef="let u">{{ u.setorNome ?? '—' }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let u">{{ u.ativo ? 'Ativo' : 'Inativo' }}</td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let u" class="acoes">
            <button mat-icon-button title="Editar" aria-label="Editar" (click)="abrirForm(u)">
              <mat-icon>edit</mat-icon>
            </button>
            <button
              mat-icon-button
              title="Redefinir senha"
              aria-label="Redefinir senha"
              (click)="redefinirSenha(u)"
            >
              <mat-icon>lock_reset</mat-icon>
            </button>
            <button
              mat-icon-button
              [title]="u.ativo ? 'Desativar' : 'Reativar'"
              [attr.aria-label]="u.ativo ? 'Desativar' : 'Reativar'"
              [disabled]="u.id === meuId()"
              (click)="alternarAtivo(u)"
            >
              <mat-icon>{{ u.ativo ? 'person_off' : 'person_add' }}</mat-icon>
            </button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let linha; columns: colunas" [class.inativo]="!linha.ativo"></tr>
      </table>
      @if (!carregando() && filtrados().length === 0) {
        <p>Nenhum usuário encontrado.</p>
      }
    </section>
  `,
  styles: `
    table {
      width: 100%;
    }
    .acoes {
      text-align: right;
      white-space: nowrap;
    }
    .inativo td {
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class UsuariosPage {
  private readonly usuarios = inject(UsuariosService);
  private readonly setoresApi = inject(SetoresService);
  private readonly dialogo = inject(MatDialog);
  private readonly aviso = inject(MatSnackBar);
  private readonly auth = inject(AuthService);

  protected readonly colunas = ['nome', 'email', 'perfil', 'setor', 'status', 'acoes'];
  protected readonly rotuloDe = (perfil: Perfil): string => ROTULO_PERFIL[perfil];
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');
  protected readonly busca = signal('');
  protected readonly meuId = computed(() => this.auth.usuario()?.id);

  private readonly lista = signal<UsuarioDto[]>([]);
  private setores: SetorDto[] = [];

  protected readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return termo
      ? this.lista().filter((u) => u.nome.toLowerCase().includes(termo) || u.email.includes(termo))
      : this.lista();
  });

  constructor() {
    this.carregar();
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set('');
    forkJoin({ u: this.usuarios.listar(), s: this.setoresApi.listar() }).subscribe({
      next: ({ u, s }) => {
        this.lista.set(u);
        this.setores = s;
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os usuários.'));
        this.carregando.set(false);
      },
    });
  }

  protected abrirForm(usuario: UsuarioDto | null): void {
    const dados: UsuarioFormDados = { usuario, setores: this.setores };
    this.dialogo
      .open(UsuarioFormDialog, { data: dados })
      .afterClosed()
      .subscribe((salvou) => {
        if (salvou) {
          this.aviso.open('Usuário salvo.', 'OK', { duration: 3000 });
          this.carregar();
        }
      });
  }

  protected redefinirSenha(usuario: UsuarioDto): void {
    this.dialogo
      .open(RedefinirSenhaDialog, { data: usuario })
      .afterClosed()
      .subscribe((ok) => ok && this.aviso.open('Senha redefinida.', 'OK', { duration: 3000 }));
  }

  protected alternarAtivo(usuario: UsuarioDto): void {
    this.usuarios.atualizar(usuario.id, { ativo: !usuario.ativo }).subscribe({
      next: () => this.carregar(),
      error: (e: unknown) => this.aviso.open(mensagemDeErro(e), 'OK', { duration: 5000 }),
    });
  }
}
