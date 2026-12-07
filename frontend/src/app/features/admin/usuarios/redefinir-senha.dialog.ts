import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { senhaSchema, type UsuarioDto } from '@nexora/shared';
import { mensagemZod, validadorZod } from '../../../core/forms/validador-zod';
import { mensagemDeErro } from '../../../core/http/erro';
import { UsuariosService } from './usuarios.service';

@Component({
  selector: 'app-redefinir-senha-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  template: `
    <h2 mat-dialog-title>Redefinir senha</h2>
    <form [formGroup]="form" (ngSubmit)="salvar()">
      <mat-dialog-content class="formulario-dialogo">
        <p>
          Nova senha para <strong>{{ usuario.nome }}</strong>. As sessões abertas dele serão
          encerradas e a conta será destravada.
        </p>
        <mat-form-field>
          <mat-label>Nova senha</mat-label>
          <input matInput type="password" formControlName="novaSenha" autocomplete="new-password" />
          @if (form.controls.novaSenha.touched && form.controls.novaSenha.invalid) {
            <mat-error>{{ mensagemZod(form.controls.novaSenha) }}</mat-error>
          }
        </mat-form-field>
        @if (erro()) {
          <p class="erro-form" role="alert">{{ erro() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="form.invalid || salvando()">
          Redefinir
        </button>
      </mat-dialog-actions>
    </form>
  `,
})
export class RedefinirSenhaDialog {
  protected readonly usuario = inject<UsuarioDto>(MAT_DIALOG_DATA);
  private readonly ref = inject(MatDialogRef<RedefinirSenhaDialog, boolean>);
  private readonly service = inject(UsuariosService);

  protected readonly mensagemZod = mensagemZod;
  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    novaSenha: ['', validadorZod(senhaSchema)],
  });

  protected salvar(): void {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.erro.set('');
    this.service.redefinirSenha(this.usuario.id, this.form.getRawValue().novaSenha).subscribe({
      next: () => this.ref.close(true),
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
