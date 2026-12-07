# Módulo: Estoque de componentes

Fase 3.

## Submódulos
- `movimentacoes`: entrada, saída e ajuste.
- `saldos`: saldo por item, local e lote; ponto de reposição.
- `inventario`: contagem e ajuste.

## Entidades
LocalArmazenagem, Lote, Movimentacao, Saldo, Inventario, InventarioItem.

## Regras
- RN-E01: saldo é derivado das movimentações; ajuste manual exige motivo e gera auditoria.
- RN-E02: saída não pode deixar o saldo negativo.
- RN-E03: item abaixo do ponto de reposição gera alerta e pode sugerir uma requisição.
- RN-E04: entrada vinda de Recebimento referencia o pedido e a nota fiscal.
- RN-E05: movimentação não é editada nem excluída; correção é uma nova movimentação de estorno.

## Pendências
- Rastreabilidade: lote, validade, sensibilidade à umidade (SMD), rolo/reel ou só quantidade.
- Unidades de medida e conversões.
- Quantos locais de armazenagem existem.
