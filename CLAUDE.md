# Nexora: guia para o Claude

Sistema de RH e Compras de uma fábrica de placas de notebook. Idioma de UI, docs e mensagens: português (Brasil).

## Stack
Angular + Angular Material | Node.js + Express + TypeScript + Zod + Prisma | MySQL 8 | Docker Compose (on-premise).

## Estrutura
Monólito modular. Backend em `backend/src/modules/<area>/<submodulo>/`, frontend em `frontend/src/app/features/<area>/`, contratos Zod em `packages/shared/`, schema Prisma em `backend/prisma/schema/<area>.prisma`. Spec de cada módulo em `docs/modulos/<area>.md`.

## Como trabalhar
- Uma sessão por submódulo. Leia só a pasta do submódulo e a spec dele em `docs/modulos/`.
- Submódulo em 3 fatias: (1) dados e API, (2) tela, (3) integração e testes.
- Módulos conversam só pela camada `service`, nunca pelo `repository` de outro módulo.
- Arquivos com menos de 300 linhas. Siga o padrão do primeiro submódulo pronto.

## Regras fixas
- Permissão e regra de negócio validadas no backend; o front só esconde o que o usuário não pode usar.
- Sem exclusão física: use `ativo`/`deletadoEm`.
- Toda alteração relevante grava auditoria.
- Salário e dados pessoais só para RH, gerente adm e diretor.
- Nunca versionar `.env`; manter `.env.example`.

## Comandos
Na raiz (npm workspaces: `backend`, `frontend`, `packages/shared`):
- `npm install`: instala tudo e gera o Prisma Client.
- `npm run dev:api` / `npm run dev:web`: API em :3000, front em :4200 (proxy `/api` para a API).
- `npm run db:migrate` (dev) / `npm run db:seed`: migrations e primeiro GERENTE_ADM (usa `SEED_ADMIN_*` do `.env`).
- `npm run typecheck`, `npm test`, `npm run build`, `npm run format:check`.
- Testes com MySQL real: `RUN_DB_TESTS=1 npm test -w backend` (exige `DATABASE_URL` de banco de teste migrado).
- `docker compose up -d --build`: MySQL + API + web (nginx) em http://localhost:8080.
- Atenção: `.env` fica na raiz; copie de `.env.example`.

## Ordem das fases
0 Especificação, 1 Fundação, 2 RH funcionários, 3 Compras base + estoque, 4 Compras fluxo, 5 RH recrutamento e folha, 6 Dashboard e implantação. Detalhes em `docs/00-escopo.md`.
