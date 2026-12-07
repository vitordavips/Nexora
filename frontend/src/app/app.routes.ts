import { Routes } from '@angular/router';
import { authGuard, moduloGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./core/layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'conta/senha',
        loadComponent: () => import('./features/conta/trocar-senha').then((m) => m.TrocarSenha),
      },
      {
        path: 'admin',
        canActivate: [moduloGuard('admin')],
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
          {
            path: 'usuarios',
            loadComponent: () =>
              import('./features/admin/usuarios/usuarios.page').then((m) => m.UsuariosPage),
          },
          {
            path: 'setores',
            loadComponent: () =>
              import('./features/admin/setores/setores.page').then((m) => m.SetoresPage),
          },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
