import type { PrismaClient } from '@prisma/client';
import type { LoginInput, TrocarSenhaInput, UsuarioSessao } from '@nexora/shared';
import { env } from '../../../core/config';
import { registrarAuditoria } from '../../../core/auditoria/auditoria.service';
import { AppError, naoAutenticado, requisicaoInvalida } from '../../../core/errors';
import { hashSenha, verificarSenha } from '../../../core/security/senha';
import { assinarAccessToken, gerarRefreshToken, hashToken } from '../../../core/security/tokens';

export const MAX_TENTATIVAS = 5;
export const BLOQUEIO_MINUTOS = 15;

export interface Sessao {
  accessToken: string;
  refreshToken: string;
  usuario: UsuarioSessao;
}

const credenciaisInvalidas = () =>
  new AppError(401, 'E-mail ou senha inválidos', 'CREDENCIAIS_INVALIDAS');

// Hash descartável: gasta o mesmo tempo de CPU quando o e-mail não existe.
let hashFalso: Promise<string> | undefined;
const obterHashFalso = () => (hashFalso ??= hashSenha('senha-falsa-para-igualar-tempo'));

const paraSessao = (u: {
  id: number;
  nome: string;
  email: string;
  perfil: UsuarioSessao['perfil'];
  setorId: number | null;
}): UsuarioSessao => ({
  id: u.id,
  nome: u.nome,
  email: u.email,
  perfil: u.perfil,
  setorId: u.setorId,
});

export function criarAuthService(db: PrismaClient, agora: () => Date = () => new Date()) {
  async function emitirSessao(usuario: Parameters<typeof paraSessao>[0]): Promise<Sessao> {
    const refresh = gerarRefreshToken();
    await db.refreshToken.create({
      data: {
        usuarioId: usuario.id,
        tokenHash: refresh.hash,
        expiraEm: new Date(agora().getTime() + env.REFRESH_TTL_DAYS * 86_400_000),
      },
    });
    return {
      accessToken: assinarAccessToken({ sub: usuario.id, perfil: usuario.perfil }),
      refreshToken: refresh.token,
      usuario: paraSessao(usuario),
    };
  }

  async function login(input: LoginInput, ip: string | null): Promise<Sessao> {
    const usuario = await db.usuario.findUnique({ where: { email: input.email } });

    if (!usuario || !usuario.ativo) {
      await verificarSenha(await obterHashFalso(), input.senha);
      throw credenciaisInvalidas();
    }

    if (usuario.bloqueadoAte && usuario.bloqueadoAte > agora()) {
      throw new AppError(
        423,
        'Conta temporariamente bloqueada por tentativas inválidas. Tente novamente mais tarde.',
        'CONTA_BLOQUEADA',
      );
    }

    const confere = await verificarSenha(usuario.senhaHash, input.senha);
    if (!confere) {
      const atualizado = await db.usuario.update({
        where: { id: usuario.id },
        data: { tentativasFalhas: { increment: 1 } },
        select: { tentativasFalhas: true },
      });
      const bloquear = atualizado.tentativasFalhas >= MAX_TENTATIVAS;
      if (bloquear) {
        await db.usuario.update({
          where: { id: usuario.id },
          data: {
            tentativasFalhas: 0,
            bloqueadoAte: new Date(agora().getTime() + BLOQUEIO_MINUTOS * 60_000),
          },
        });
      }
      await registrarAuditoria(db, {
        usuarioId: usuario.id,
        entidade: 'Usuario',
        entidadeId: usuario.id,
        acao: bloquear ? 'LOGIN_BLOQUEIO' : 'LOGIN_FALHA',
        ip,
      });
      throw credenciaisInvalidas();
    }

    if (usuario.tentativasFalhas > 0 || usuario.bloqueadoAte) {
      await db.usuario.update({
        where: { id: usuario.id },
        data: { tentativasFalhas: 0, bloqueadoAte: null },
      });
    }

    const sessao = await emitirSessao(usuario);
    await registrarAuditoria(db, {
      usuarioId: usuario.id,
      entidade: 'Usuario',
      entidadeId: usuario.id,
      acao: 'LOGIN',
      ip,
    });
    return sessao;
  }

  /** Rotaciona o refresh token. Reuso de token já revogado derruba todas as sessões do usuário. */
  async function renovar(tokenCru: string | undefined, ip: string | null): Promise<Sessao> {
    if (!tokenCru) throw naoAutenticado();

    const registro = await db.refreshToken.findUnique({
      where: { tokenHash: hashToken(tokenCru) },
      include: { usuario: true },
    });
    if (!registro) throw naoAutenticado();

    if (registro.revogadoEm) {
      await db.refreshToken.updateMany({
        where: { usuarioId: registro.usuarioId, revogadoEm: null },
        data: { revogadoEm: agora() },
      });
      await registrarAuditoria(db, {
        usuarioId: registro.usuarioId,
        entidade: 'Usuario',
        entidadeId: registro.usuarioId,
        acao: 'REFRESH_REUSO',
        ip,
      });
      throw naoAutenticado('Sessão inválida ou expirada');
    }

    if (registro.expiraEm <= agora() || !registro.usuario.ativo) {
      throw naoAutenticado('Sessão inválida ou expirada');
    }

    const revogado = await db.refreshToken.updateMany({
      where: { id: registro.id, revogadoEm: null },
      data: { revogadoEm: agora() },
    });
    if (revogado.count === 0) throw naoAutenticado('Sessão inválida ou expirada');

    return emitirSessao(registro.usuario);
  }

  async function sair(tokenCru: string | undefined, ip: string | null): Promise<void> {
    if (!tokenCru) return;
    const registro = await db.refreshToken.findUnique({
      where: { tokenHash: hashToken(tokenCru) },
    });
    if (!registro) return;
    await db.refreshToken.updateMany({
      where: { id: registro.id, revogadoEm: null },
      data: { revogadoEm: agora() },
    });
    await registrarAuditoria(db, {
      usuarioId: registro.usuarioId,
      entidade: 'Usuario',
      entidadeId: registro.usuarioId,
      acao: 'LOGOUT',
      ip,
    });
  }

  /** Troca a senha e encerra todas as sessões; o usuário precisa entrar de novo. */
  async function trocarSenha(
    usuarioId: number,
    input: TrocarSenhaInput,
    ip: string | null,
  ): Promise<void> {
    const usuario = await db.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario) throw naoAutenticado();

    if (!(await verificarSenha(usuario.senhaHash, input.senhaAtual))) {
      throw requisicaoInvalida('Senha atual incorreta', 'SENHA_ATUAL_INCORRETA');
    }
    if (input.senhaAtual === input.novaSenha) {
      throw requisicaoInvalida('A nova senha deve ser diferente da atual', 'SENHA_REPETIDA');
    }

    const senhaHash = await hashSenha(input.novaSenha);
    await db.$transaction(async (tx) => {
      await tx.usuario.update({ where: { id: usuarioId }, data: { senhaHash } });
      await tx.refreshToken.updateMany({
        where: { usuarioId, revogadoEm: null },
        data: { revogadoEm: agora() },
      });
      await registrarAuditoria(tx, {
        usuarioId,
        entidade: 'Usuario',
        entidadeId: usuarioId,
        acao: 'TROCAR_SENHA',
        ip,
      });
    });
  }

  return { login, renovar, sair, trocarSenha };
}

export type AuthService = ReturnType<typeof criarAuthService>;
