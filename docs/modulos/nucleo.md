# Módulo: Núcleo

Fase 1 (implementada). Base usada por todos os outros módulos.

## Submódulos
- `auth`: login com e-mail e senha (argon2id), JWT de acesso (15 min) em memória no front, refresh token opaco em cookie httpOnly com rotação, logout, troca de senha.
- `usuarios`: CRUD de usuários, atribuição de perfil, ativar/desativar, redefinição de senha pelo gerente.
- `setores`: setores e centros de custo. Leitura para qualquer usuário autenticado; escrita só no módulo `admin`.
- `core/auditoria`: registro de quem alterou o quê e quando.
- Parâmetros (alçadas de aprovação): **adiado para a Fase 4**, quando as alçadas de Compras forem definidas.

## Entidades
Usuario, Setor, RefreshToken, Auditoria. Perfil é um enum fixo (não tabela).

## Rotas
`POST /api/auth/login|refresh|logout|trocar-senha`, `GET /api/auth/me`, `/api/usuarios` (admin), `/api/setores`, `GET /api/health` e `/api/health/ready`.

## Regras
- RN-N01: perfis fixos: GERENTE_ADM, COORD_RH, COORD_COMPRAS, COORD_AREA, DIRETOR. A matriz perfil x módulo está em `packages/shared/src/nucleo/perfil.ts` (`ACESSO_MODULO`) e vale para o backend e o menu do frontend.
- RN-N02: permissão é checada no backend por rota (`exigirModulo`). O JWT é revalidado contra o banco a cada requisição, então desativar ou trocar o perfil vale na hora.
- RN-N03: usuário nunca é excluído; apenas desativado. Desativar encerra as sessões.
- RN-N04: criação, alteração e desativação gravam Auditoria (usuário, entidade, id, antes/depois, IP, data). Senhas, hashes e tokens nunca entram na auditoria.
- RN-N05: após 5 senhas erradas a conta bloqueia por 15 minutos. Além disso, o login tem limite por IP.
- RN-N06: o gerente não pode desativar a si mesmo nem mudar o próprio perfil.
- RN-N07: senha com no mínimo 10 caracteres, com letra e número.
- RN-N08: reutilizar um refresh token já rotacionado derruba todas as sessões do usuário.
- RN-N09: trocar ou redefinir a senha encerra todas as sessões.

## Pendências
- Confirmar a política de senha (tamanho mínimo, expiração) e o limite de tentativas com a empresa.
- Definir se haverá recuperação de senha por e-mail (hoje só o gerente redefine).
- Consulta e relatório de auditoria (tela) ainda não existem.
