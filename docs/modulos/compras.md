# Módulo: Compras

Fases 3 (base) e 4 (fluxo).

## Submódulos
- `fornecedores` e `itens` (Fase 3): cadastro de fornecedores e catálogo de itens/componentes.
- `requisicoes`, `cotacoes`, `pedidos`, `recebimentos` (Fase 4, nesta ordem).

## Fluxo
Requisição → Aprovação por alçada → Cotação (mapa comparativo) → Pedido de compra → Recebimento → entrada no Estoque.

## Entidades
Fornecedor, Item, ItemFornecedor, Requisicao, RequisicaoItem, Aprovacao, Cotacao, CotacaoItem, PedidoCompra, PedidoItem, Recebimento, RecebimentoItem.

## Regras
- RN-C01: COORD_AREA e COORD_COMPRAS criam requisições; cada um vê as suas, e COORD_COMPRAS vê todas.
- RN-C02: a aprovação segue a alçada por valor total (coordenador, gerente, diretor). Valores definidos em Parâmetros.
- RN-C03: pedido só nasce de requisição aprovada.
- RN-C04: cotação exige ao menos 1 fornecedor; o mapa comparativo destaca o menor preço e registra o motivo se outro for escolhido.
- RN-C05: recebimento confere quantidade e nota fiscal; recebimento parcial mantém o pedido aberto.
- RN-C06: recebimento confirmado gera entrada de estoque automaticamente.
- RN-C07: requisição, pedido e recebimento têm máquina de estados; transição inválida é rejeitada no backend.

## Pendências
- Valores das alçadas.
- Se cotação é obrigatória abaixo de certo valor.
- Campos da nota fiscal a registrar.
