import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import type { SetorDto } from '@nexora/shared';
import { mensagemDeErro } from '../../../core/http/erro';
import { SetorFormDialog } from './setor-form.dialog';
import { SetoresService } from './setores.service';

@Component({
  selector: 'app-setores-page',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatTableModule],
  template: `
    <section class="pagina">
      <div class="cabecalho-pagina">
        <h1>Setores e centros de custo</h1>
        <button mat-flat-button (click)="abrirForm(null)">
          <mat-icon>add</mat-icon> Novo setor
        </button>
      </div>

      @if (carregando()) {
        <mat-progress-bar mode="indeterminate" />
      }
      @if (erro()) {
        <p class="erro-form" role="alert">{{ erro() }}</p>
      }

      <table mat-table [dataSource]="setores()">
        <ng-container matColumnDef="codigo">
          <th mat-header-cell *matHeaderCellDef>Código</th>
          <td mat-cell *matCellDef="let s">{{ s.codigo }}</td>
        </ng-container>
        <ng-container matColumnDef="nome">
          <th mat-header-cell *matHeaderCellDef>Nome</th>
          <td mat-cell *matCellDef="let s">{{ s.nome }}</td>
        </ng-container>
        <ng-container matColumnDef="status">
          <th mat-header-cell *matHeaderCellDef>Status</th>
          <td mat-cell *matCellDef="let s">{{ s.ativo ? 'Ativo' : 'Inativo' }}</td>
        </ng-container>
        <ng-container matColumnDef="acoes">
          <th mat-header-cell *matHeaderCellDef></th>
          <td mat-cell *matCellDef="let s" class="acoes">
            <button mat-icon-button title="Editar" aria-label="Editar" (click)="abrirForm(s)">
              <mat-icon>edit</mat-icon>
            </button>
            <button
              mat-icon-button
              [title]="s.ativo ? 'Desativar' : 'Reativar'"
              [attr.aria-label]="s.ativo ? 'Desativar' : 'Reativar'"
              (click)="alternarAtivo(s)"
            >
              <mat-icon>{{ s.ativo ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </td>
        </ng-container>
        <tr mat-header-row *matHeaderRowDef="colunas"></tr>
        <tr mat-row *matRowDef="let linha; columns: colunas" [class.inativo]="!linha.ativo"></tr>
      </table>
      @if (!carregando() && setores().length === 0) {
        <p>Nenhum setor cadastrado.</p>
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
export class SetoresPage {
  private readonly service = inject(SetoresService);
  private readonly dialogo = inject(MatDialog);
  private readonly aviso = inject(MatSnackBar);

  protected readonly colunas = ['codigo', 'nome', 'status', 'acoes'];
  protected readonly setores = signal<SetorDto[]>([]);
  protected readonly carregando = signal(true);
  protected readonly erro = signal('');

  constructor() {
    this.carregar();
  }

  private carregar(): void {
    this.carregando.set(true);
    this.erro.set('');
    this.service.listar().subscribe({
      next: (s) => {
        this.setores.set(s);
        this.carregando.set(false);
      },
      error: (e: unknown) => {
        this.erro.set(mensagemDeErro(e, 'Não foi possível carregar os setores.'));
        this.carregando.set(false);
      },
    });
  }

  protected abrirForm(setor: SetorDto | null): void {
    this.dialogo
      .open(SetorFormDialog, { data: setor })
      .afterClosed()
      .subscribe((salvou) => {
        if (salvou) {
          this.aviso.open('Setor salvo.', 'OK', { duration: 3000 });
          this.carregar();
        }
      });
  }

  protected alternarAtivo(setor: SetorDto): void {
    this.service.atualizar(setor.id, { ativo: !setor.ativo }).subscribe({
      next: () => this.carregar(),
      error: (e: unknown) => this.aviso.open(mensagemDeErro(e), 'OK', { duration: 5000 }),
    });
  }
}
