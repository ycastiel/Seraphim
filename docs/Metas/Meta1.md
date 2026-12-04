# Meta 1 — Planejamento e arquitetura

**Atualização:** 03/12/2026  
**Estado:** parcialmente concluída; fundação autorizada em princípio, requisitos oficiais complementares pendentes.

## Objetivo
Compreender o desafio, delimitar o escopo e preparar arquitetura e repositório sem antecipar regras operacionais.

## Requisitos conhecidos
| ID | Requisito | Evidência futura |
|---|---|---|
| RF01 | Consultar produção por período | API, tela, teste |
| RF02 | Filtrar por data e atividade | Filtros e testes |
| RF03 | Comparar períodos ou grupos | Indicadores contextualizados |
| RF04 | Sinalizar diferenças e explicar o motivo | Regra, cálculo e limites |
| RF05 | Tratar dados ausentes e duplicados | Importação rastreável e testes |
| RF06 | Gerar relatório de rotina | Relatório reproduzível |

Fonte: apresentação do desafio, páginas 2–5 e 7. Base fictícia de 50–100 registros; duas semanas; código, manutenção, regras, testes, limitações, demonstração de 15 min e perguntas de 10 min. Nota mínima 70/100. Alertas não decidem desempenho de pessoas. Sem dados reais ou uso em produção.

## Checklist
- [x] 1A — Análise da apresentação, requisitos e critérios de avaliação.
- [x] 1B — Direção arquitetural e identidade visual aprovadas; stack principal e banco selecionados.
- [ ] 1C — Documento norteador, condições de execução e regras de IA. **Bloqueado.**
- [ ] 1D — Análise da base oficial. **Bloqueado.**
- [ ] 1E — Modelagem e regras operacionais. **Bloqueado parcialmente.**
- [ ] 1F — Inicialização completa do repositório. Detalhamento abaixo.

### 1F — Evidências
- [x] Estrutura do monorepo e repositório local criados.
- [x] Manifest raiz e cinco workspaces reconhecidas via `npm pkg get name --workspaces`.
- [x] Primeiro commit e push relatados pelo desenvolvedor.
- [x] Node, npm, Git, psql e TypeScript verificados.
- [x] Configuração base centralizada em application/config; build da database confirmado pelo desenvolvedor em 03/12/2026.
- [ ] Confirmar presença do `seraphim.webp` em `frontend/recursos/imagens/logos/` no repositório atual.
- [ ] Confirmar `.gitignore`, proteção de `.env`, lockfile e handoff versionado no repositório atual.
- [ ] Incorporar e revisar ADR0, ADR1 e ADR2.

## Decisões e dependências
Arquitetura: [ADR0](../ADR/ADR0.md). Stack: [ADR1](../ADR/ADR1.md). Banco e modelo: [ADR2](../ADR/ADR2.md). Continuidade: [HANDOFF](../HANDOFF.md).

## Encerramento
Não encerrar a Meta 1 integralmente enquanto 1C–1E estiverem pendentes. Avançar na Meta 2A em paralelo, sem tratar a modelagem operacional como concluída. Autorização para organização e primeiros códigos relatada; confirmar alcance do uso de IA antes de incorporar material à entrega avaliada.
