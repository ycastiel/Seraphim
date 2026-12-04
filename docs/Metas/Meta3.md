# Meta 3 — Backend e regras

**Atualização:** 04/12/2026  
**Estado:** 3A.1–3A.6 validadas pelo desenvolvedor; 3A.7 revisão documental preparada, aguardando conferência e commit. 3B–3D dependem de insumos oficiais.

## 3A — Fundação HTTP

- [x] 3A.1 — Express, inicialização e primeira rota HTTP. HTTP 200 em /api/saude, 404 na raiz e encerramento confirmados. Typecheck integrado confirmado na 3A.6.
- [x] 3A.2 — Ambiente, integração com database, saúde da persistência e encerramento controlado. Validação funcional confirmada pelo desenvolvedor; testes automatizados HTTP e typecheck integrado aprovados na 3A.5–3A.6.
- [x] 3A.3 — Tratamento central de erros e formato de respostas. Resposta de erro confirmada; regressão dos status cobertos confirmada na 3A.5.
- [x] 3A.4 — Validação e contratos da API; quatro testes aprovados e log 500 proposital confirmado.
- [x] 3A.5 — Testes HTTP e integração isolada.
- [x] 3A.6 — Build integrado e execução do artefato gerado.
- [ ] 3A.7 — Revisão, documentação, ADR e commit.

Subetapas não implicam um arquivo por responsabilidade. Reutilizar a estrutura existente. Express 5 está instalado e funcional; versão resolvida exata deve ser conferida no lockfile local. Não instalar dependências opcionais até serem necessárias.

### 3A.1 — Aceite

- `application/start/App.ts` cria a instância Express sem abrir porta; `Main.ts` inicia o processo HTTP e valida a porta; `backend/routes/IndexRoutes.ts` agrega rotas da API.
- `npm run dev` na raiz delega ao workspace application e executa TS em modo watch; o Node carrega o `.env` da raiz, se existente, antes da importação dos módulos. O bind inicial é 127.0.0.1; PORT padrão 3000 (inteiro de 1–65535). Sem exposição externa neste passo.
- `GET /api/saude` retorna HTTP 200, `{"status":"ok","aplicacao":"Seraphim"}`; não consulta o banco e não demonstra prontidão das dependências. Na 3A.1 desconhecidas recebiam 404 padrão do Express; desde a 3A.3, erros sob /api seguem contrato JSON.
- Inicialização, 200, 404 e Ctrl+C confirmados ao longo da 3A; build e typecheck integrados confirmados na 3A.6.
- Sem alterações de schema, migrations, seed, autenticação ou dados operacionais.

### 3A.2 — Aceite e decisões provisórias

- `Main.ts` valida PORT e a estrutura de DATABASE_URL antes de importar o Client público; configuração inválida encerra com código 1, sem exibir a URL. O Node continua carregando o .env da raiz pelo script dev. Sem fallback para DATABASE_URL_TEST. Banco indisponível não impede o HTTP de iniciar.
- `IndexRoutes.ts` mantém `/api/saude` independente da persistência; `/api/prontidao` executa SELECT 1 pelo mesmo Client e responde 200 (`status: ok`, `banco: ok`) ou 503 (`status: indisponivel`, `banco: indisponivel`), sem credenciais ou detalhes internos; ambas as rotas usam Cache-Control: no-store. A sondagem não confirma migrations, tabelas ou regras de negócio.
- `Client.ts` mantém o singleton e Transacao; timeout de conexão do adaptador pg de 3000 ms. Limite da resposta de prontidão de 4000 ms; consultas simultâneas compartilham uma consulta pendente, sem cache de resultado. O limite HTTP não cancela a consulta subjacente; se ela ficar presa, novas sondagens continuam indisponíveis até a consulta terminar ou o processo reiniciar. Rever limites de consultas operacionais quando houver cargas reais.
- SIGINT/SIGTERM: interromper novas conexões HTTP, aguardar requisições em curso, desconectar Prisma uma vez, terminar normalmente; falhas e limite total de 10 s resultam em código 1 (saída forçada apenas como último recurso). Testar diretamente sem watch quando necessário no Windows.
- Declarar @seraphim/database nas dependências de application e backend; construir database antes de executar a aplicação. Não alterar schema, migrations, seed, App.ts ou a configuração TypeScript. Typecheck/build integrado do backend confirmados na 3A.6.
- Validação: desenvolvedor informou que apenas o encerramento não funcionava inicialmente; em execução direta o SIGINT foi recebido, mas uma tentativa atingiu 10 s. Após acrescentar logs ao Main.ts, nova execução confirmou encerramento HTTP, desconexão Prisma e retorno ao terminal. Causa do timeout anterior não comprovada. Testes de saúde/prontidão e configuração inválida aprovados por confirmação na 3A.5; recuperação após reconexão segue sem teste específico. Nenhuma migração ou seed no startup.
- ADR de fundação HTTP consolidado em [ADR3](../ADR/ADR3.md); resultados são confirmações e logs do desenvolvedor.

### 3A.3 — Aceite e decisões provisórias

- `App.ts` compõe parser JSON, rotas, fallback 404 e middleware de erros, todos sob `/api`; as funções de erro ficam em `backend/config/Erros.ts`, por decisão do desenvolvedor. Manter a ordem de registro; raiz e futuras rotas de página não são convertidas em erros JSON. Não criar hierarquias de erros ou helpers prematuros.
- Contrato inicial de falhas: `{"status":"erro","erro":{"codigo":"...","mensagem":"..."}}`, com status HTTP apropriado, Cache-Control: no-store e mensagens públicas fixas em português. Preservar contratos existentes de saúde e prontidão (inclusive 503 de monitoramento). Outros contratos e erros de domínio serão definidos conforme a necessidade.
- JSON limitado a 100 KB, sem descompressão de corpos HTTP nesta fase. Erros conhecidos: 400 JSON_INVALIDO, 404 ROTA_NAO_ENCONTRADA, 413 CORPO_MUITO_GRANDE, 415 CODIFICACAO_NAO_SUPORTADA, demais 4xx reconhecidos REQUISICAO_INVALIDA, e falhas inesperadas 500 ERRO_INTERNO. Não expor stack, corpo, credenciais nem mensagens originais. Log genérico para 500; estratégia de observabilidade será revisada quando houver necessidade. Se os cabeçalhos já foram enviados, delegar ao Express.
- Express 5 encaminha rejeições de handlers assíncronos ao middleware. Nenhuma dependência nova; nenhuma mudança em Main.ts, database ou IndexRoutes.ts. Verificar versão instalada do Express/body-parser e atualizações de segurança antes de exposição externa.
- Resposta de erro confirmada pelo desenvolvedor após mover o tratamento para Erros.ts. A suíte posteriormente aprovada na 3A.5 cobre: saúde/prontidão preservadas, 404 JSON sob /api, 404 original na raiz, 400 JSON inválido, 413 corpo excedente, 415 codificação recusada, 500 sanitizado (rota temporária local removida imediatamente ou teste isolado em 3A.5). Não manter endpoints de diagnóstico que forçam falhas na aplicação.

### 3A.4 — Aceite e decisões provisórias

- Zod 4 no workspace backend, conforme tecnologia proposta no ADR1; fixar versão resolvida e lockfile com `npm install -E zod@4 -w @seraphim/backend`. Não instalar em application/shared enquanto não houver consumo direto.
- `backend/validators/helpers/Validar.ts` exporta `validarEntrada(schema, entrada, origem)`, usando safeParse síncrono e retornando `z.output<T>`. Não mutar req.body, req.query ou req.params. Para refinamentos assíncronos, definir variante apenas quando necessária. Schemas e regras de negócio ainda aguardam uso concreto; usar objetos estritos quando chaves desconhecidas devem ser recusadas e conversões explícitas de query.
- `backend/config/Erros.ts` define ErroValidacao, com origem fechada (`corpo`, `consulta`, `parametros`). HTTP 400 com `status: erro`, `erro.codigo: ENTRADA_INVALIDA`, `erro.mensagem` pública fixa e `erro.origem`. Não divulgar mensagens, paths arbitrários ou valores do Zod; detalhes por campo serão definidos quando existirem formulários reais. Erro Zod interno não encapsulado continua sendo 500. Sem classes genéricas ou contratos em shared prematuros; contratos anteriores preservados. App.ts, Main.ts e IndexRoutes.ts não mudam.
- `backend/tests/Validacao.test.ts` inclui quatro testes (normalização, entradas inválidas, query/params, HTTP isolado). Executar na raiz `node --import tsx --test backend/tests/Validacao.test.ts`. As rotas de teste existem somente no fixture local com porta efêmera; nenhum acesso ao banco ou migration. Desenvolvedor confirmou os quatro testes aprovados, incluindo o log genérico 500 proposital. Caminho do helper ajustado localmente, com imports corrigidos. Regressão HTTP e build/typecheck integrado confirmados na 3A.5–3A.6.
- Validação da entrega: sintaxe/transpilação local e integridade do ZIP; acesso ao registro npm indisponível neste ambiente, de modo que instalação e testes com Express/Zod posteriormente confirmados pelo desenvolvedor; typecheck integrado posteriormente confirmado na 3A.6.

### 3A.5 — Regressão HTTP (validada)

- Manter `node:test`, sem Vitest/Supertest. `backend/tests/Validacao.test.ts` conserva os quatro testes aprovados, com import de `../validators/helpers/Validar.js`.
- `backend/tests/Http.test.ts`: sete casos sobre `criarApp` real, com HTTP em porta efêmera, identidade do banco conferida antes de abrir o servidor, consultas somente de leitura, reaproveitando `obterAmbiente("teste")`. Sem fallback para DATABASE_URL e sem seed, reset ou migration nessa suíte. Saúde e prontidão 200, 404 JSON, 404 HTML da raiz, 400 JSON malformado, 413, 415; comparar respostas fixas, headers e ausência de x-powered-by.
- `backend/tests/Prontidao.test.ts`: três casos, processo separado pelo isolamento padrão de arquivos do node:test. URL fictícia local em porta 1 para simular conexão recusada, sem desligar PostgreSQL; saúde 200 e prontidão 503, saúde ainda 200 após falha. Dois subprocessos do Main compilado verificam código de saída 1 para PORT inválida e DATABASE_URL ausente. O cenário presume que a porta local 1 não atende PostgreSQL. Não simula recuperação após reconexão do banco nem cancelamento de consulta pendente; esses cenários seguem como cobertura futura. Encerramento gracioso já validado manualmente, não automatizado nesta rodada.
- `npm run test:backend` (raiz) executa build e as três suítes compiladas, 14 testes (4 + 7 + 3), aprovados conforme confirmação do desenvolvedor. O log 500 simulado é esperado. O banco de testes deve estar configurado e disponível. `npm run test:database` segue independente (8 casos). Sem novos endpoints, sem alteração do código HTTP de produção, schema ou migrations.

### 3A.6 — Build integrado (validada)

- `application/config/tsconfig.application.json` estende o TSConfig central, inclui application/start, backend e shared, rootDir na raiz do repo e outDir application/dist. Typecheck e build usam o mesmo arquivo. Preservar tsconfig.database.json, exports públicos de database e resolução NodeNext. O import do guard no teste também emite database/config/Index.js no dist da application; não gera outro Prisma Client. Não compilar o config CLI do Prisma nem as seeds da database no dist da application.
- Reutilizar `application/start/build.mjs`: limpar somente application/dist e chamar tsc via Node, sem shell; erro de compilação impede execução da cadeia. O script npm build da application chama prisma:generate e build da database antes de build.mjs. O build não executa migrations, seeds ou reset. Manter dist e generated ignorados no Git.
- Scripts da application: `build`: `npm run prisma:generate -w @seraphim/database && npm run build -w @seraphim/database && node start/build.mjs`; `typecheck`: `tsc -p config/tsconfig.application.json --noEmit` (após build da database); `start`: `node --env-file-if-exists=../.env dist/application/start/Main.js`; `test:http`: `npm run build && node --env-file-if-exists=../.env --test dist/backend/tests/Validacao.test.js dist/backend/tests/Http.test.js dist/backend/tests/Prontidao.test.js`. Preservar predev/dev existentes. Delegar na raiz `build`, `start`, `typecheck:application`, `test:backend` ao workspace application.
- Artefato HTTP em `application/dist/application/start/Main.js`; backend compilado em `application/dist/backend/`; Prisma gerado/compilado na workspace database original. O build inclui testes para checagem de tipos e execução em JS, mas start não os importa. Ainda não é bundle portátil: depende do monorepo, node_modules (dependências atuais compartilhadas na raiz), package.json ESM e database/dist. Frontend/Vite e empacotamento de deploy ficam fora desta rodada. Não criar TSConfig separado para scripts/testes nem instalar dependências novas.
- Aceite local confirmado para `npm run test:database`, `npm run test:backend`, `npm run typecheck:application`, `npm start` após build e health/readiness HTTP 200. A primeira tentativa de start falhou com EADDRINUSE, pois outro terminal ocupava a porta 3000; após liberação, start e os dois endpoints funcionaram. O log da falha confirma encerramento HTTP, desconexão Prisma e código de saída 1. Ctrl+C direto em TypeScript foi validado na 3A.2; não há log separado de Ctrl+C no artefato compilado. Evidências registradas na 3A.7; commit documental da 2A.8 ainda não confirmado.

### Dependências e scripts

Express 5 e @types/express 5 instalados nos workspaces application e backend; Zod 4 instalado no backend. A application deve ter tsx disponível. Preservar scripts e dependências existentes. O comando de desenvolvimento é `node --env-file-if-exists=../.env --import tsx --watch start/Main.ts` na application, delegado pelo script `dev` da raiz. Ambos os workspaces usam ESM. Não há necessidade de criar arquivo de configuração adicional para esta subetapa.

### 3A.7 — Revisão documental (04/12/2026)

| Evidência | Resultado confirmado |
|---|---|
| Database | 8/8 testes; reset isolado já validado na Meta 2A |
| Validação | 4/4 testes, incluindo falha 500 proposital |
| HTTP | 7/7 testes de saúde, prontidão, 404, 400, 413 e 415 |
| Prontidão e startup | 3/3 testes de indisponibilidade e configuração inválida |
| Build e typecheck | Aprovados pelo desenvolvedor |
| Execução compilada | npm start e ambos os endpoints 200 após liberar a porta |
| Encerramento | SIGINT direto confirmado; erro EADDRINUSE com limpeza e saída 1 |

Total: 22 testes aprovados, conforme confirmação do desenvolvedor; logs individuais da última suíte não foram fornecidos. Não é medida de cobertura de linhas nem garantia de ausência de falhas.

- [x] Revisar entregas anteriores e evidências relatadas.
- [x] Atualizar ADR0–2, criar ADR3 para fundação HTTP e atualizar Meta2, Meta3 e HANDOFF 0.11.
- [ ] Conferir alterações locais, manifests, .env.example e .gitignore; integrar e commitar documentação e código HTTP. Confirmar push/hash para fechar 3A.7 e a pendência 2A.8.

Pendências futuras: recuperação após reconexão do PostgreSQL, teste automatizado de shutdown, smoke test de instalação limpa, segurança/privacidade e deploy quando pertinente. Sem autenticação, frontend funcional ou regras operacionais ainda. Não declarar Meta 3 inteira concluída.

## Etapas operacionais
- [ ] 3B — Consultas e filtros por período/tipo. Bloqueado até definição de dados e regras.
- [ ] 3C — Comparações e indicadores. Bloqueado até definição de denominadores e semântica.
- [ ] 3D — Alertas explicáveis. Bloqueado até regras oficiais.
- [ ] 3E — Autenticação e controles de acesso conforme escopo oficial; não bloquear núcleo se não obrigatório.

Ver [HANDOFF](../HANDOFF.md) e ADRs. Aguardar regras de uso de IA e documento norteador antes de incorporar material à entrega avaliada; somente dados fictícios.
