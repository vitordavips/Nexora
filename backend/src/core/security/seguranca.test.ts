import { describe, expect, it } from 'vitest';
import { hashSenha, verificarSenha } from './senha';
import { assinarAccessToken, gerarRefreshToken, hashToken, verificarAccessToken } from './tokens';

describe('senha', () => {
  it('confere a senha correta e rejeita a errada', async () => {
    const hash = await hashSenha('senha-correta-123');
    expect(hash).not.toContain('senha-correta-123');
    expect(await verificarSenha(hash, 'senha-correta-123')).toBe(true);
    expect(await verificarSenha(hash, 'outra-senha-123')).toBe(false);
  });

  it('retorna false (sem lançar) para hash inválido', async () => {
    expect(await verificarSenha('nao-e-um-hash', 'qualquer')).toBe(false);
  });
});

describe('tokens', () => {
  it('assina e verifica o access token', () => {
    const token = assinarAccessToken({ sub: 7, perfil: 'COORD_RH' });
    expect(verificarAccessToken(token)).toEqual({ sub: 7, perfil: 'COORD_RH' });
  });

  it('rejeita token adulterado ou lixo', () => {
    const token = assinarAccessToken({ sub: 7, perfil: 'DIRETOR' });
    expect(verificarAccessToken(token.slice(0, -2) + 'xx')).toBeNull();
    expect(verificarAccessToken('lixo')).toBeNull();
  });

  it('refresh token é aleatório e só o hash é derivável', () => {
    const a = gerarRefreshToken();
    const b = gerarRefreshToken();
    expect(a.token).not.toBe(b.token);
    expect(a.hash).toBe(hashToken(a.token));
    expect(a.hash).toHaveLength(64);
  });
});
