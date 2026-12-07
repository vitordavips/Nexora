# Módulo: RH

Fases 2 e 5.

## Submódulos
- `funcionarios` (Fase 2): cadastro, cargo, setor, turno, contrato, documentos, admissão e desligamento, importação de planilha.
- `recrutamento` (Fase 5): vagas, candidatos, etapas do processo, contratação.
- `folha-beneficios` (Fase 5): benefícios, competência mensal, exportação CSV para a contabilidade.

## Entidades
Funcionario, Cargo, Contrato, DocumentoFuncionario, Vaga, Candidato, EtapaProcesso, Beneficio, BeneficioFuncionario, CompetenciaFolha, LancamentoFolha.

## Regras
- RN-R01: só GERENTE_ADM, COORD_RH e DIRETOR veem salário e dados pessoais sensíveis.
- RN-R02: funcionário desligado fica no histórico, nunca é apagado.
- RN-R03: candidato contratado gera um Funcionario; os dados são copiados uma vez, sem vínculo de edição.
- RN-R04: o sistema não calcula INSS, IRRF, FGTS nem eSocial. A competência mensal guarda salário base, benefícios e descontos informados, e exporta CSV.
- RN-R05: competência fechada não pode ser alterada; correção gera lançamento de ajuste.
- RN-R06: arquivos de documentos ficam fora do repositório (`uploads/` no servidor) e o acesso é auditado.

## Pendências
- Campos obrigatórios do cadastro e planilha de origem para importação.
- Formato do CSV da contabilidade.
- Regras de benefícios (vale-transporte, refeição, plano de saúde).
