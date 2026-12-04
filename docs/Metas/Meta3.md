# Meta 3 — Backend e regras

**Atualização:** 04/12/2026  
**Estado:** 3A.1 e 3A.2 validadas funcionalmente; 3A.3 resposta de erro confirmada pelo desenvolvedor; 3A.4 preparada, validação local pendente. 3B–3D dependem de insumos oficiais.

## 3A — Fundação HTTP

- [x] 3A.1 — Express, inicialização e primeira rota HTTP. HTTP 200 em /api/saude, 404 na raiz e encerramento confirmados. Typecheck integrado permanece em 3A.6.
- [x] 3A.2 — Ambiente, integração com database, saúde da persistência e encerramento controlado. Validação funcional confirmada pelo desenvolvedor; testes automatizados HTTP e typecheck integrado permanecem em 3A.5–3A.6.
- [x] 3A.3 — Tratamento central de erros e formato de respostas. Resposta de erro confirmada; regressão completa de status permanece na 3A.5.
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

### 3A.2 — Aceite e decisões provisórias

- `Main.ts` valida PORT e a estrutura de DATABASE_URL antes de importar o Client público; configuração inválida encerra com código 1, sem exibir a URL. O Node continua carregando o .env da raiz pelo script dev. Sem fallback para DATABASE_URL_TEST. Banco indisponível não impede o HTTP de iniciar.
- `IndexRoutes.ts` mantém `/api/saude` independente da persistência; `/api/prontidao` executa SELECT 1 pelo mesmo Client e responde 200 (`status: ok`, `banco: ok`) ou 503 (`status: indisponivel`, `banco: indisponivel`), sem credenciais ou detalhes internos; ambas as rotas usam Cache-Control: no-store. A sondagem não confirma migrations, tabelas ou regras de negócio.
- `Client.ts` mantém o singleton e Transacao; timeout de conexão do adaptador pg de 3000 ms. Limite da resposta de prontidão de 4000 ms; consultas simultâneas compartilham uma consulta pendente, sem cache de resultado. O limite HTTP não cancela a consulta subjacente; se ela ficar presa, novas sondagens continuam indisponíveis até a consulta terminar ou o processo reiniciar. Rever limites de consultas operacionais quando houver cargas reais.
- SIGINT/SIGTERM: interromper novas conexões HTTP, aguardar requisições em curso, desconectar Prisma uma vez, terminar normalmente; falhas e limite total de 10 s resultam em código 1 (saída forçada apenas como último recurso). Testar diretamente sem watch quando necessário no Windows.
- Declarar @seraphim/database nas dependências de application e backend; construir database antes de executar a aplicação. Não alterar schema, migrations, seed, App.ts ou a configuração TypeScript. Typecheck/build integrado do backend ainda faz parte de 3A.6.
- Validação: desenvolvedor informou que apenas o encerramento não funcionava inicialmente; em execução direta o SIGINT foi recebido, mas uma tentativa atingiu 10 s. Após acrescentar logs ao Main.ts, nova execução confirmou encerramento HTTP, desconexão Prisma e retorno ao terminal. Causa do timeout anterior não comprovada. Preservar teste automatizado de saúde/prontidão, recuperação e configuração inválida na etapa de testes; não há logs individuais de todos esses cenários. Nenhuma migração ou seed no startup.
- ADR de fundação HTTP será consolidado na revisão 3A.7, registrando decisões e evidências acumuladas, sem marcar 3A.2 concluída por envio de código.

### 3A.3 — Aceite e decisões provisórias

- `App.ts` compõe parser JSON, rotas, fallback 404 e middleware de erros, todos sob `/api`; as funções de erro ficam em `backend/config/Erros.ts`, por decisão do desenvolvedor. Manter a ordem de registro; raiz e futuras rotas de página não são convertidas em erros JSON. Não criar hierarquias de erros ou helpers prematuros.
- Contrato inicial de falhas: `{"status":"erro","erro":{"codigo":"...","mensagem":"..."}}`, com status HTTP apropriado, Cache-Control: no-store e mensagens públicas fixas em português. Preservar contratos existentes de saúde e prontidão (inclusive 503 de monitoramento). Outros contratos e erros de domínio serão definidos conforme a necessidade.
- JSON limitado a 100 KB, sem descompressão de corpos HTTP nesta fase. Erros conhecidos: 400 JSON_INVALIDO, 404 ROTA_NAO_ENCONTRADA, 413 CORPO_MUITO_GRANDE, 415 CODIFICACAO_NAO_SUPORTADA, demais 4xx reconhecidos REQUISICAO_INVALIDA, e falhas inesperadas 500 ERRO_INTERNO. Não expor stack, corpo, credenciais nem mensagens originais. Log genérico para 500; estratégia de observabilidade será revisada quando houver necessidade. Se os cabeçalhos já foram enviados, delegar ao Express.
- Express 5 encaminha rejeições de handlers assíncronos ao middleware. Nenhuma dependência nova; nenhuma mudança em Main.ts, database ou IndexRoutes.ts. Verificar versão instalada do Express/body-parser e atualizações de segurança antes de exposição externa.
- Resposta de erro confirmada pelo desenvolvedor após mover o tratamento para Erros.ts. Não há evidência individual de todos os cenários; verificar na 3A.5: saúde/prontidão preservadas, 404 JSON sob /api, 404 original na raiz, 400 JSON inválido, 413 corpo excedente, 415 codificação recusada, 500 sanitizado (rota temporária local removida imediatamente ou teste isolado em 3A.5). Não manter endpoints de diagnóstico que forçam falhas na aplicação.

### 3A.4 — Aceite e decisões provisórias

- Zod 4 no workspace backend, conforme tecnologia proposta no ADR1; fixar versão resolvida e lockfile com `npm install -E zod@4 -w @seraphim/backend`. Não instalar em application/shared enquanto não houver consumo direto.
- `backend/validators/Validar.ts` exporta `validarEntrada(schema, entrada, origem)`, usando safeParse síncrono e retornando `z.output<T>`. Não mutar req.body, req.query ou req.params. Para refinamentos assíncronos, definir variante apenas quando necessária. Schemas e regras de negócio ainda aguardam uso concreto; usar objetos estritos quando chaves desconhecidas devem ser recusadas e conversões explícitas de query.
- `backend/config/Erros.ts` define ErroValidacao, com origem fechada (`corpo`, `consulta`, `parametros`). HTTP 400 com `status: erro`, `erro.codigo: ENTRADA_INVALIDA`, `erro.mensagem` pública fixa e `erro.origem`. Não divulgar mensagens, paths arbitrários ou valores do Zod; detalhes por campo serão definidos quando existirem formulários reais. Erro Zod interno não encapsulado continua sendo 500. Sem classes genéricas ou contratos em shared prematuros; contratos anteriores preservados. App.ts, Main.ts e IndexRoutes.ts não mudam.
- `backend/tests/Validacao.test.ts` inclui quatro testes (normalização, entradas inválidas, query/params, HTTP isolado). Executar na raiz `node --import tsx --test backend/tests/Validacao.test.ts`. As rotas de teste existem somente no fixture local com porta efêmera; nenhum acesso ao banco ou migration. Registrar evidência após execução; uma linha de log genérico 500 é esperada. Regressão HTTP completa e build/typecheck integrado seguem na 3A.5–3A.6.
- Validação da entrega: sintaxe/transpilação local e integridade do ZIP; acesso ao registro npm indisponível neste ambiente, de modo que instalação, typecheck real e testes com Express/Zod ficam pendentes no ambiente do desenvolvedor.

### Dependências e scripts

Instalar Express 5 e @types/express 5 nos workspaces application e backend. A application deve ter tsx disponível. Preservar scripts e dependências existentes. O comando de desenvolvimento é `node --env-file-if-exists=../.env --import tsx --watch start/Main.ts` na application, delegado pelo script `dev` da raiz. Ambos os workspaces usam ESM. Não há necessidade de criar arquivo de configuração adicional para esta subetapa.

## Etapas operacionais
- [ ] 3B — Consultas e filtros por período/tipo. Bloqueado até definição de dados e regras.
- [ ] 3C — Comparações e indicadores. Bloqueado até definição de denominadores e semântica.
- [ ] 3D — Alertas explicáveis. Bloqueado até regras oficiais.
- [ ] 3E — Autenticação e controles de acesso conforme escopo oficial; não bloquear núcleo se não obrigatório.

Ver [HANDOFF](../HANDOFF.md) e ADRs. Aguardar regras de uso de IA e documento norteador antes de incorporar material à entrega avaliada; somente dados fictícios.
