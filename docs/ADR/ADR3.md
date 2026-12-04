# ADR 003 — Fundação HTTP, validação, testes e build integrado

**Data:** 04/12/2026  
**Status:** Aceito para a fundação local, com validações relatadas pelo desenvolvedor. Revisão documental aguardando commit.

## Contexto

O Seraphim precisa de uma API que possa evoluir para consultas, indicadores e relatórios sem depender de regras operacionais ainda desconhecidas. A Meta 3A prepara infraestrutura local, não uma aplicação pronta para produção. Preservar o monólito modular, as workspaces e a modularização proporcional à complexidade (ADR0), a stack selecionada (ADR1) e o isolamento dos bancos (ADR2).

## Alternativas consideradas

- Express 5 com composição explícita de middlewares versus frameworks mais prescritivos: manter Express por familiaridade, simplicidade e suporte a handlers assíncronos.
- Um endpoint de monitoramento único versus saúde e prontidão separadas: separar disponibilidade HTTP de disponibilidade da persistência.
- Validação manual versus Zod: adotar schema tipado e retorno validado, evitando duplicar regras.
- Vitest/Supertest versus node:test e HTTP real em porta efêmera: manter ferramentas nativas enquanto forem suficientes.
- Bundler dedicado versus tsc e módulos ESM: utilizar tsc na fundação; empacotamento do frontend e distribuição serão definidos depois.

## Decisão e organização

| Arquivo | Responsabilidade |
|---|---|
| `application/start/Main.ts` | Validar ambiente, carregar dependências, iniciar HTTP, tratar sinais e erros de startup |
| `application/start/App.ts` | Compor Express, parser, rotas e middlewares de erro, sem escutar porta |
| `backend/routes/IndexRoutes.ts` | Agregar rotas e sondagens de disponibilidade |
| `backend/config/Erros.ts` | Centralizar erros HTTP e ErroValidacao |
| `backend/validators/helpers/Validar.ts` | Validar entrada com Zod e devolver valor tipado |
| `database/prisma/client/Client.ts` | Singleton Prisma e tipo público Transacao |
| `application/start/build.mjs` | Limpar apenas application/dist e executar tsc |

A application e o backend declaram Express e dependência da workspace database quando a utilizam. Zod fica no backend. Não criar wrappers, controllers, classes de erro genéricas ou contratos compartilhados antecipadamente. Cada nova separação deve ter justificativa concreta.

### Ambiente e ciclo de vida

- Desenvolvimento: `npm run dev`, TS por tsx com watch; Node carrega `.env` da raiz. `predev` compila database. Bind local 127.0.0.1 e PORT padrão 3000. Porta deve ser inteira de 1 a 65535. DATABASE_URL deve identificar PostgreSQL; sem fallback para DATABASE_URL_TEST.
- A ausência de banco disponível não impede o HTTP de iniciar quando a configuração é válida. Não rodar migrations, reset ou seed no startup.
- SIGINT/SIGTERM ou falha HTTP acionam encerramento protegido contra repetição: parar de aceitar conexões, aguardar servidor HTTP e desconectar Prisma. Limite total de 10 s; em falha ou timeout, código 1. Timeout força encerramento. Logs sem URL ou credenciais.
- No Windows, o watch/npm pode dificultar a observação de sinais. A execução direta via Node confirmou SIGINT, encerramento HTTP e desconexão. Um timeout anterior foi observado, sem causa comprovada. EADDRINUSE foi observado na execução compilada e tratou o encerramento corretamente; a causa confirmada foi outro terminal usando a porta.

### Monitoramento

| Endpoint | HTTP | Significado |
|---|---|---|
| GET /api/saude | 200 | HTTP disponível, sem consulta ao banco |
| GET /api/prontidao | 200 ou 503 | Resultado de SELECT 1 pelo Prisma |

Saúde retorna `{"status":"ok","aplicacao":"Seraphim"}`. Prontidão adiciona `banco: ok` ou `banco: indisponivel`, com status correspondente. Cache-Control: no-store nas duas rotas. Conexão pg limitada a 3 s; espera de prontidão a 4 s. Sondagens simultâneas compartilham uma consulta pendente, sem cache de resultados. O prazo da resposta não cancela essa consulta; se ela ficar presa, futuras sondagens podem continuar indisponíveis. Não confundir prontidão com validação de migrations ou integridade das regras.

### Contratos HTTP e validação

Parser JSON, rotas, 404 e tratamento de erros registrados nessa ordem sob `/api`. Desabilitar X-Powered-By, limitar JSON a 100 KB e não aceitar corpos comprimidos nesta fase. A raiz continua com 404 padrão enquanto não existir frontend. Não interpretar esse 404 como falha de servidor.

Contrato de falhas: `{"status":"erro","erro":{"codigo":"...","mensagem":"..."}}`. Validação explícita adiciona `erro.origem` (`corpo`, `consulta`, `parametros`). Mensagens públicas fixas, sem stack, dados da entrada ou SQL. Não modificar contratos de saúde/prontidão. Se headers já enviados, delegar ao Express.

| HTTP | Código |
|---|---|
| 400 | JSON_INVALIDO / ENTRADA_INVALIDA |
| 404 | ROTA_NAO_ENCONTRADA |
| 413 | CORPO_MUITO_GRANDE |
| 415 | CODIFICACAO_NAO_SUPORTADA |
| Outros 4xx reconhecidos | REQUISICAO_INVALIDA |
| 500 | ERRO_INTERNO |

`validarEntrada(schema, entrada, origem)` utiliza safeParse síncrono e retorna `z.output<T>`; não muta req.body, req.query ou req.params. Erro Zod interno não encapsulado permanece falha 500. Incluir validações assíncronas, detalhes por campo e erros de domínio quando houver necessidade concreta. O limite de JSON não estabelece o futuro contrato de upload de planilhas.

### Testes e build

`npm run test:database` prepara o banco isolado e executa oito testes. `npm run test:backend` gera/compila database e application e executa 14 testes HTTP/validação em JS compilado pelo node:test. Http.test usa DATABASE_URL_TEST com proteção de destino, verifica identidade e só lê o banco. Prontidao.test usa URL fictícia local e subprocessos para testar falhas sem parar o PostgreSQL real. Validacao.test utiliza fixture HTTP isolado, sem endpoints artificiais no runtime. Log genérico 500 nesse teste é proposital.

`tsconfig.application.json` unifica compilação e typecheck de application, backend, shared e testes. A configuração da database permanece independente, compartilhando a base central. O build gera Prisma e compila database antes de limpar application/dist e compilar o HTTP com tsc. Não modifica dados. `npm start` executa `application/dist/application/start/Main.js` sem tsx. Artefato depende de manifests ESM, node_modules e database/dist; não é distribuição autônoma. Testes emitidos no dist não são importados pelo startup.

## Evidências e consequências

Em 04/12/2026 o desenvolvedor confirmou 8 testes de database e 14 de backend aprovados (22 no total), build, typecheck e execução compilada, com saúde/prontidão HTTP 200. O log de SIGINT direto e o de EADDRINUSE confirmam a execução do mecanismo de encerramento nesses cenários. Não houve execução independente do ambiente completo nesta revisão; versões exatas e árvore Git atual devem ser conferidas localmente.

Benefícios: API verificável, falhas previsíveis, integração desacoplada de regras futuras, menor custo de dependências e reprodução. Limites: cobertura de casos, não percentual de linhas; recuperação de prontidão após reconexão, cancelamento de consultas pendentes, shutdown automatizado e instalação limpa ainda não validados por testes específicos. Sem autenticação, autorização, TLS, deploy, frontend funcional ou modelo operacional. Revisar segurança, limites e observabilidade antes de exposição externa; somente dados fictícios e preparação autorizada.

Referências internas: [ADR0](ADR0.md), [ADR1](ADR1.md), [ADR2](ADR2.md), [Meta3](../Metas/Meta3.md), [HANDOFF](../HANDOFF.md).
