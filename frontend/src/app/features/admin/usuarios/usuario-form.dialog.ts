import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import {
  PERFIS,
  ROTULO_PERFIL,
  emailSchema,
  senhaSchema,
  type SetorDto,
  type UsuarioDto,
} from '@nexora/shared';
import { mensagemZod, validadorZod } from '../../../core/forms/validador-zod';
import { mensagemDeErro } from '../../../core/http/erro';
import { UsuariosService } from './usuarios.service';

export interface UsuarioFormDados {
  usuario: UsuarioDto | null;
  setores: SetorDto[];
}

@Component({
  selector: 'app-usuario-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ dados.usuario ? 'Editar usuário' : 'Novo usuário' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content class="formulario-dialogo">
        <mat-form-field>
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" />
        </mat-form-field>
        <mat-form-field>
          <mat-label>E-mail</mat-label>
          <input matInput type="email" formControlName="email" />
          @if (form.controls.email.touched && form.controls.email.invalid) {
            <mat-error>{{ mensagemZod(form.controls.email) }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Perfil</mat-label>
          <mat-select formControlName="perfil">
            @for (p of perfis; track p) {
              <mat-option [value]="p">{{ rotulo[p] }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Setor</mat-label>
          <mat-select formControlName="setorId">
            <mat-option [value]="null">Nenhum</mat-option>
            @for (s of setoresAtivos; track s.id) {
              <mat-option [value]="s.id">{{ s.codigo }} · {{ s.nome }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        @if (!dados.usuario) {
          <mat-form-field>
            <mat-label>Senha inicial</mat-label>
            <input matInput type="password" formControlName="senha" autocomplete="new-password" />
            @if (form.controls.senha.touched && form.controls.senha.invalid) {
              <mat-error>{{ mensagemZod(form.controls.senha) }}</mat-error>
            }
          </mat-form-field>
        }
        @if (erro()) {
          <p class="erro-form" role="alert">{{ erro() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || salvando()">
          Salvar
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class UsuarioFormDialog {
  protected readonly dados = inject<UsuarioFormDados>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<UsuarioFormDialog, boolean>);
  private readonly service = inject(UsuariosService);

  protected readonly perfis = PERFIS;
  protected readonly rotulo = ROTULO_PERFIL;
  protected readonly mensagemZod = mensagemZod;
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');

  /** Setores ativos, mais o setor atual do usuário mesmo que já esteja inativo. */
  protected readonly setoresAtivos = this.dados.setores.filter(
    (s) => s.ativo || s.id === this.dados.usuario?.setorId,
  );

  protected readonly form = inject(FormBuilder).group({
    nome: [this.dados.usuario?.nome ?? '', [Validators.required, Validators.minLength(2)]],
    email: [this.dados.usuario?.email ?? '', [validadorZod(emailSchema)]],
    perfil: [
      this.dados.usuario?.perfil ?? ('COORD_AREA' as UsuarioDto['perfil']),
      Validators.required,
    ],
    setorId: [this.dados.usuario?.setorId ?? (null as number | null)],
    senha: ['', this.dados.usuario ? [] : [validadorZod(senhaSchema)]],
  });

  protected salvar(): void {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.erro.set('');
    const v = this.form.getRawValue();
    const atual = this.dados.usuario;

    const chamada = atual
      ? this.service.atualizar(atual.id, {
          nome: v.nome!,
          email: v.email!,
          perfil: v.perfil!,
          setorId: v.setorId,
        })
      : this.service.criar({
          nome: v.nome!,
          email: v.email!,
          perfil: v.perfil!,
          setorId: v.setorId,
          senha: v.senha!,
        });

    chamada.subscribe({
      next: () => this.ref.close(true),
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
