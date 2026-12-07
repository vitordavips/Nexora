import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { senhaSchema } from '@nexora/shared';
import { AuthService } from '../../core/auth/auth.service';
import { mensagemZod, validadorZod } from '../../core/forms/validador-zod';
import { mensagemDeErro } from '../../core/http/erro';

@Component({
  selector: 'app-trocar-senha',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="pagina">
      <div class="cabecalho-pagina"><h1>Trocar senha</h1></div>
      <form [formGroup]="form" (ngSubmit)="salvar()" class="form">
        <mat-form-field>
          <mat-label>Senha atual</mat-label>
          <input
            matInput
            type="password"
            formControlName="senhaAtual"
            autocomplete="current-password"
          />
        </mat-form-field>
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
        <p class="aviso">
          Ao trocar a senha, todas as sessões são encerradas e você entra de novo.
        </p>
        <button mat-flat-button type="submit" [disabled]="form.invalid || salvando()">
          Salvar
        </button>
      </form>
    </section>
  `,
  styles: `
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 420px;
    }
    .aviso {
      color: var(--mat-sys-on-surface-variant);
      margin: 0 0 8px;
    }
  `,
})
export class TrocarSenha {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly aviso = inject(MatSnackBar);

  protected readonly salvando = signal(false);
  protected readonly erro = signal('');
  protected readonly mensagemZod = mensagemZod;

  protected readonly form = inject(FormBuilder).nonNullable.group({
    senhaAtual: ['', Validators.required],
    novaSenha: ['', [Validators.required, validadorZod(senhaSchema)]],
  });

  protected salvar(): void {
    if (this.form.invalid) return;
    this.salvando.set(true);
    this.erro.set('');
    this.http.post<void>('/api/auth/trocar-senha', this.form.getRawValue()).subscribe({
      next: () => {
        this.auth.limpar();
        this.aviso.open('Senha alterada. Entre novamente.', 'OK', { duration: 5000 });
        void this.router.navigate(['/login']);
      },
      error: (e: unknown) => {
        this.salvando.set(false);
        this.erro.set(mensagemDeErro(e));
      },
    });
  }
}
