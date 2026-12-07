# Módulo: Dashboard

Fase 6. Só leitura; consulta os outros módulos pela camada `service`.

## Visão por perfil
- DIRETOR e GERENTE_ADM: todos os indicadores.
- COORD_RH: indicadores de RH.
- COORD_COMPRAS: indicadores de Compras e Estoque.

## Indicadores
- RH: headcount por setor, vagas abertas, admissões e desligamentos no período, custo de benefícios.
- Compras: requisições pendentes de aprovação, gasto por período e por fornecedor, prazo médio de entrega.
- Estoque: itens abaixo do ponto de reposição, movimentação por período.

## Regras
- RN-D01: indicador de salário e custo de folha só para quem tem permissão em RH.
- RN-D02: definição de cada indicador fica registrada aqui antes de ser implementada.
