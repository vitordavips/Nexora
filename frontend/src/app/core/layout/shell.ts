import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { ROTULO_PERFIL } from '@nexora/shared';
import { AuthService } from '../auth/auth.service';
import { MENU } from './menu';

@Component({
  selector: 'app-shell',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatSidenavModule,
    MatToolbarModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);

  protected readonly perfil = computed(() => {
    const u = this.auth.usuario();
    return u ? ROTULO_PERFIL[u.perfil] : '';
  });

  /** Itens que o perfil do usuário pode ver. */
  protected readonly itens = computed(() =>
    MENU.filter((i) => !i.modulo || this.auth.temModulo(i.modulo)),
  );
}
