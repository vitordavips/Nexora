# Escopo, perfis e roadmap

## Contexto

Fábrica do distrito industrial que produz placas para notebooks. RH e Compras hoje funcionam em planilhas. O sistema unifica os dois times em uma aplicação web, usada pelo gerente administrativo, coordenadores e diretor.

## Decisões

| Tema | Decisão |
|---|---|
| Stack | Angular, Node.js (Express, TypeScript, Zod, Prisma), MySQL 8 |
| Hospedagem | On-premise, servidor da empresa, rede interna, Docker Compose |
| RH (v1) | Cadastro de funcionários, recrutamento, folha/benefícios |
| Folha | Só controle e exportação para a contabilidade. Sem cálculo de INSS, IRRF, FGTS ou eSocial |
| Compras (v1) | Requisição, aprovação por alçada, cotação, pedido, recebimento e estoque de componentes |
| Dados atuais | Planilhas; é preciso importar |

## Perfis

| Perfil | Acesso |
|---|---|
| Gerente Administrativo | Tudo, incluindo usuários, parâmetros e alçadas |
| Coordenador RH | Módulo RH completo, incluindo salário e folha |
| Coordenador Compras | Módulo Compras e estoque, incluindo cotação e pedido |
| Coordenador de área (solicitante) | Cria requisições e acompanha as suas |
| Diretor | Dashboards de todas as áreas e aprovação acima da alçada |

## Roadmap

| Fase | Entrega |
|---|---|
| 0 Especificação | README, CLAUDE.md, docs; validar pendências abaixo |
| 1 Fundação | Scaffold, Docker Compose com MySQL, Prisma, auth, RBAC, auditoria, layout base, CI |
| 2 RH cadastro | `rh/funcionarios`, cargos, setores, documentos, importação de planilha |
| 3 Compras base + estoque | `fornecedores`, `itens`, `estoque/*`, importação de planilhas |
| 4 Compras fluxo | `requisicoes`, `cotacoes`, `pedidos`, `recebimentos` (nesta ordem) |
| 5 RH restante | `recrutamento`, `folha-beneficios` |
| 6 Final | Dashboard, hardening, backup e restauração, implantação on-premise, treinamento |

## Pendências para confirmar com a empresa

- Valores das alçadas de aprovação (quem aprova até quanto).
- Quantidade de usuários e se haverá acesso de fora da rede interna.
- Se coordenadores de produção também abrem requisições (planejado como sim).
- Rastreabilidade de componentes: lote, validade, sensibilidade à umidade (SMD), controle por rolo/reel ou só por quantidade.
- Formato que a contabilidade espera na exportação da folha.
- Regras de benefícios (vale-transporte, refeição, plano de saúde) e planilhas existentes para importar.
- Se o nome Nexora será mantido.
- Prazo desejado e quem mantém o sistema depois da entrega.
