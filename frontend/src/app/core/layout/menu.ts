import type { Modulo } from '@nexora/shared';

export interface ItemMenu {
  rotulo: string;
  icone: string;
  /** Sem rota = módulo ainda não implementado (aparece desabilitado). */
  rota?: string;
  /** Sem módulo = visível para todos. */
  modulo?: Modulo;
}

export const MENU: readonly ItemMenu[] = [
  { rotulo: 'Início', icone: 'home', rota: '/inicio' },
  { rotulo: 'RH', icone: 'groups', modulo: 'rh' },
  { rotulo: 'Compras', icone: 'shopping_cart', modulo: 'compras' },
  { rotulo: 'Estoque', icone: 'inventory_2', modulo: 'estoque' },
  { rotulo: 'Dashboard', icone: 'insights', modulo: 'dashboard' },
  { rotulo: 'Usuários', icone: 'manage_accounts', rota: '/admin/usuarios', modulo: 'admin' },
  { rotulo: 'Setores', icone: 'apartment', rota: '/admin/setores', modulo: 'admin' },
];
