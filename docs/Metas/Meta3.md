# Meta 3 — Backend e regras

**Atualização:** 04/12/2026  
**Estado:** 3A.1 preparada; validação local pendente. 3B–3D dependem de insumos oficiais.

## 3A — Fundação HTTP

- [ ] 3A.1 — Express, inicialização e primeira rota HTTP. Arquivos preparados; instalar dependências e validar.
- [ ] 3A.2 — Ambiente, integração com database, saúde da persistência e encerramento controlado.
- [ ] 3A.3 — Tratamento central de erros e formato de respostas.
- [ ] 3A.4 — Validação e contratos da API.
- [ ] 3A.5 — Testes HTTP e integração isolada.
- [ ] 3A.6 — Build integrado e execução do artefato gerado.
- [ ] 3A.7 — Revisão, documentação, ADR e commit.

Subetapas não implicam um arquivo por responsabilidade. Reutilizar a estrutura existente. Express 5 é a família proposta, com versão resolvida e fixada pelo npm no ambiente local. Não instalar dependências opcionais até serem necessárias.

### 3A.1 — Aceite

- `application/start/App.ts` cria a instância Express sem abrir porta; `Main.ts` inicia o processo HTTP e valida a porta; `backend/routes/IndexRoutes.ts` agrega rotas da API.
- `npm run dev` na raiz delega ao workspace application e executa TS em modo watch; o Node carrega o `.env` da raiz, se existente, antes da importação dos módulos. O bind inicial é 127.0.0.1; PORT padrão 3000 (inteiro de 1–65535). Sem exposição externa neste passo.
- `GET /api/saude` retorna HTTP 200, `{"status":"ok","aplicacao":"Seraphim"}`; não consulta o banco e não demonstra prontidão das dependências. Desconhecidas recebem o 404 padrão do Express até 3A.3.
- Conferir typecheck, inicialização local, resposta 200, rota inexistente 404 e interrupção via Ctrl+C. Não marcar concluído só por receber o patch. Build integrado ainda não implementado.
- Sem alterações de schema, migrations, seed, autenticação ou dados operacionais.

### Dependências e scripts

Instalar Express 5 e @types/express 5 nos workspaces application e backend. A application deve ter tsx disponível. Preservar scripts e dependências existentes. O comando de desenvolvimento é `node --env-file-if-exists=../.env --import tsx --watch start/Main.ts` na application, delegado pelo script `dev` da raiz. Ambos os workspaces usam ESM. Não há necessidade de criar arquivo de configuração adicional para esta subetapa.

## Etapas operacionais
- [ ] 3B — Consultas e filtros por período/tipo. Bloqueado até definição de dados e regras.
- [ ] 3C — Comparações e indicadores. Bloqueado até definição de denominadores e semântica.
- [ ] 3D — Alertas explicáveis. Bloqueado até regras oficiais.
- [ ] 3E — Autenticação e controles de acesso conforme escopo oficial; não bloquear núcleo se não obrigatório.

Ver [HANDOFF](../HANDOFF.md) e ADRs. Aguardar regras de uso de IA e documento norteador antes de incorporar material à entrega avaliada; somente dados fictícios.
