import { Component, computed, inject } from '@angular/core';
import { ROTULO_PERFIL } from '@nexora/shared';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-inicio',
  template: `
    <section class="pagina">
      <div class="cabecalho-pagina">
        <h1>Olá, {{ primeiroNome() }}</h1>
      </div>
      <p>
        Você está conectado como <strong>{{ perfil() }}</strong>. Os módulos de RH, Compras e
        Estoque serão liberados nas próximas fases; o menu lateral mostra apenas o que o seu perfil
        pode acessar.
      </p>
    </section>
  `,
})
export class Inicio {
  private readonly auth = inject(AuthService);
  protected readonly primeiroNome = computed(() => this.auth.usuario()?.nome.split(' ')[0] ?? '');
  protected readonly perfil = computed(() => {
    const u = this.auth.usuario();
    return u ? ROTULO_PERFIL[u.perfil] : '';
  });
}
