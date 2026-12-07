import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { setorCriarSchema, type SetorDto } from '@nexora/shared';
import { mensagemZod, validadorZod } from '../../../core/forms/validador-zod';
import { mensagemDeErro } from '../../../core/http/erro';
import { SetoresService } from './setores.service';

@Component({
  selector: 'app-setor-form-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ setor ? 'Editar setor' : 'Novo setor' }}</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content class="formulario-dialogo">
        <mat-form-field>
          <mat-label>Código (centro de custo)</mat-label>
          <input matInput formControlName="codigo" />
          @if (form.controls.codigo.touched && form.controls.codigo.invalid) {
            <mat-error>{{ mensagemZod(form.controls.codigo) }}</mat-error>
          }
        </mat-form-field>
        <mat-form-field>
          <mat-label>Nome</mat-label>
          <input matInput formControlName="nome" />
        </mat-form-field>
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
export class SetorFormDialog {
  protected readonly setor = inject<SetorDto | null>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<SetorFormDialog, boolean>);
  private readonly service = inject(SetoresService);

  protected readonly mensagemZod = mensagemZod;
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    // O código identifica o centro de custo e não muda depois de criado.
    codigo: [
      { value: this.setor?.codigo ?? '', disabled: !!this.setor },
      validadorZod(setorCriarSchema.shape.codigo),
    ],
    nome: [this.setor?.nome ?? '', [Validators.required, Validators.minLength(2)]],
  });

  protected salvar(): void {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.erro.set('');
    const v = this.form.getRawValue();
    const chamada = this.setor
      ? this.service.atualizar(this.setor.id, { nome: v.nome })
      : this.service.criar({ codigo: v.codigo.trim().toUpperCase(), nome: v.nome });
    chamada.subscribe({
      next: () => this.ref.close(true),
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
