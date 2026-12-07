# Nexora

Sistema web de **RH e Compras** para uma fábrica de placas de notebook (distrito industrial). Substitui as planilhas atuais e atende gerente administrativo, coordenadores e diretor.

## Estado do projeto

**Fase 1 (fundação) implementada**, ainda sem validação contra MySQL/Docker reais. Inclui login, perfis (RBAC), usuários, setores, auditoria e o layout com menu por perfil. O plano completo e o roadmap estão em [docs/00-escopo.md](docs/00-escopo.md).

## Como rodar (desenvolvimento)

Requisitos: Node 22+, MySQL 8 (ou Docker).

```bash
cp .env.example .env        # preencha as senhas e o JWT_SECRET
npm install
npm run db:migrate          # cria as tabelas
npm run db:seed             # cria o primeiro GERENTE_ADM (SEED_ADMIN_* do .env)
npm run dev:api             # http://localhost:3000/api/health
npm run dev:web             # http://localhost:4200
```

Com Docker: `docker compose up -d --build` e acesse http://localhost:8080 (depois rode o seed, ver [CLAUDE.md](CLAUDE.md)).

## Stack

- **Frontend:** Angular, Angular Material, TypeScript
- **Backend:** Node.js, Express, TypeScript, Zod, Prisma
- **Banco de dados:** MySQL 8
- **Infraestrutura:** Docker Compose, on-premise (rede interna da empresa)

## Módulos

| Módulo | Spec |
|---|---|
| Núcleo (login, usuários, perfis, setores, auditoria) | [docs/modulos/nucleo.md](docs/modulos/nucleo.md) |
| RH (funcionários, recrutamento, folha/benefícios) | [docs/modulos/rh.md](docs/modulos/rh.md) |
| Compras (fornecedores, requisição, cotação, pedido, recebimento) | [docs/modulos/compras.md](docs/modulos/compras.md) |
| Estoque de componentes | [docs/modulos/estoque.md](docs/modulos/estoque.md) |
| Dashboard | [docs/modulos/dashboard.md](docs/modulos/dashboard.md) |

## Princípios

- Regras de negócio e permissões são sempre validadas no **backend**.
- Nenhum dado histórico é excluído fisicamente; registros são desativados.
- Salário e dados pessoais são sensíveis (LGPD): acesso restrito e auditado.
- Folha de pagamento: o sistema **não calcula** encargos; controla dados e exporta para a contabilidade.
- Nenhum segredo é versionado.
