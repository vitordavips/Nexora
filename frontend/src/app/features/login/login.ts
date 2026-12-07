import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { AuthService } from '../../core/auth/auth.service';
import { mensagemDeErro } from '../../core/http/erro';

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBarModule,
  ],
  template: `
    <main class="centro">
      <mat-card appearance="outlined" class="cartao">
        @if (carregando()) {
          <mat-progress-bar mode="indeterminate" />
        }
        <mat-card-header>
          <mat-card-title>Nexora</mat-card-title>
          <mat-card-subtitle>RH e Compras</mat-card-subtitle>
        </mat-card-header>
        <mat-card-content>
          <form [formGroup]="form" (ngSubmit)="entrar()" class="form">
            <mat-form-field>
              <mat-label>E-mail</mat-label>
              <input matInput type="email" formControlName="email" autocomplete="username" />
            </mat-form-field>
            <mat-form-field>
              <mat-label>Senha</mat-label>
              <input
                matInput
                type="password"
                formControlName="senha"
                autocomplete="current-password"
              />
            </mat-form-field>
            @if (erro()) {
              <p class="erro-form" role="alert">{{ erro() }}</p>
            }
            <button mat-flat-button type="submit" [disabled]="form.invalid || carregando()">
              Entrar
            </button>
          </form>
        </mat-card-content>
      </mat-card>
    </main>
  `,
  styles: `
    .centro {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 16px;
      background: var(--mat-sys-surface-container);
    }
    .cartao {
      width: min(400px, 100%);
      padding: 8px;
    }
    .form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 16px;
    }
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly carregando = signal(false);
  protected readonly erro = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  constructor() {
    // Já tem sessão (cookie de refresh restaurado na inicialização): vai direto ao app.
    if (this.auth.logado()) void this.router.navigate(['/inicio']);
  }

  protected entrar(): void {
    if (this.form.invalid) return;
    this.carregando.set(true);
    this.erro.set('');
    const { email, senha } = this.form.getRawValue();
    this.auth.login(email.trim().toLowerCase(), senha).subscribe({
      next: () => void this.router.navigate(['/inicio']),
      error: (e: unknown) => {
        this.carregando.set(false);
        this.erro.set(mensagemDeErro(e, 'Não foi possível entrar.'));
      },
    });
  }
}
