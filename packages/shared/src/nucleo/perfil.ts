import { z } from 'zod';

export const PERFIS = [
  'GERENTE_ADM',
  'COORD_RH',
  'COORD_COMPRAS',
  'COORD_AREA',
  'DIRETOR',
] as const;

export type Perfil = (typeof PERFIS)[number];

export const perfilSchema = z.enum(PERFIS);

export const ROTULO_PERFIL: Record<Perfil, string> = {
  GERENTE_ADM: 'Gerente Administrativo',
  COORD_RH: 'Coordenador de RH',
  COORD_COMPRAS: 'Coordenador de Compras',
  COORD_AREA: 'Coordenador de Área',
  DIRETOR: 'Diretor',
};

export const MODULOS = ['admin', 'rh', 'compras', 'estoque', 'dashboard'] as const;
export type Modulo = (typeof MODULOS)[number];

/**
 * Módulos que cada perfil pode acessar. Fonte única usada pelo RBAC do backend
 * e pelo menu do frontend. O backend é quem decide; o front só esconde o menu.
 */
export const ACESSO_MODULO: Record<Perfil, readonly Modulo[]> = {
  GERENTE_ADM: ['admin', 'rh', 'compras', 'estoque', 'dashboard'],
  COORD_RH: ['rh', 'dashboard'],
  COORD_COMPRAS: ['compras', 'estoque', 'dashboard'],
  COORD_AREA: ['compras'],
  DIRETOR: ['rh', 'compras', 'estoque', 'dashboard'],
};

export function perfilTemModulo(perfil: Perfil, modulo: Modulo): boolean {
  return ACESSO_MODULO[perfil].includes(modulo);
}
