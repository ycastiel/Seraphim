# Meta 2 — Database e integração

**Atualização:** 03/12/2026  
**Estado:** em andamento.

## Objetivo
Configurar persistência relacional, validar integridade e integrar a base oficial quando disponível. Ver [ADR2](../ADR/ADR2.md).

## Meta 2A — Fundação do banco
- [x] 2A.1 — Escolher tecnologias: PostgreSQL, Prisma 7, TypeScript e ESM.
- [x] 2A.2 — Instalar e verificar dependências.
- [ ] 2A.3 — Configurar Prisma, TypeScript, ambiente e exports. Configurações centralizadas em application/config; aguardando validação.
- [ ] 2A.4 — Primeiro schema físico de Usuario e Sessao preparado; revisar e validar.
- [ ] 2A.5 — Gerar, revisar e aplicar `init_entidades_estruturais`.
- [ ] 2A.6 — Seeds fictícias.
- [ ] 2A.7 — Testes de conexão, build e integridade.
- [ ] 2A.8 — Documentação, handoff e commit.

## Evidências de 2A.2
`npm ls --depth=0` e `npm ls --depth=0 --workspace @seraphim/database` confirmaram os pacotes. `prisma -v`: CLI e client 7.10.1; `tsc --version`: 5.9.3; `pg_isready -h localhost -p 5432`: accepting connections. Não comprova login, existência do banco específico ou schema válido.

## 2A.3 — Critérios de aceite
- Configuração da CLI carregada pelo caminho explícito e schema validado.
- URL em `.env` não versionado; banco dedicado e credenciais testadas.
- Configuração TypeScript interpretada pelo compilador.
- Geração, typecheck completo e build da workspace serão validados após definir models (2A.4–2A.5), pois Client.ts depende do código gerado.

## 2A.4–2A.5 — Primeira migration
Schema físico inicial: Usuario e Sessao, UUID nativo, timestamps com fuso, FK obrigatória, unicidades e índices. Ver ADR2. As demais entidades estruturais serão acrescentadas posteriormente. SQL da migration gerado e enviado pelo desenvolvedor em 03/12/2026; revisão estática compatível com o schema. Aplicação, geração do client e build ainda não confirmados.

Na raiz, após configurar o banco de desenvolvimento:

```powershell
npm run prisma:validate
npm run prisma:migrate:create -- --name init_entidades_estruturais
```

Revisar o SQL gerado antes de aplicar. Não aceitar reset inesperado. Depois:

```powershell
npm run prisma:migrate
npm run prisma:status
npm run typecheck -w @seraphim/database
npm run build -w @seraphim/database
```

Registrar logs como evidência; conexão e integridade funcional permanecem na etapa 2A.7.

## Etapas seguintes
- [ ] 2B — Consolidação do modelo operacional e migration `init_entidades_operacionais` (bloqueado).
- [ ] 2C — Importação, normalização, tratamento de ausências/duplicidades e rastreabilidade (bloqueado).
- [ ] 2D — Testes de integração e documentação das regras.

A numeração 2A.4–2A.8 absorve a antiga etapa estrutural 2B do handoff 0.1. Aguardam-se fonte oficial e regras de IA. Não utilizar dados reais.

## Checkpoint — centralização dos scripts (03/12/2026)

- [x] SQL da migration estrutural gerado e revisado estaticamente.
- [ ] Aplicar migration, conferir status, gerar client, executar typecheck e build.
- [ ] Validar scripts delegados da raiz e hooks npm no ambiente local (`ignore-scripts=false`).
- [ ] Implementar e validar `database/prisma/seeds/seedDemo.ts` na Meta 2A.6.
- [ ] Testar reset/seed apenas em banco local descartável, após a seed estar pronta.

A workspace database concentra os comandos; a raiz delega via npm workspaces. `prisma:migrate` executa migrate dev e geração; `prisma:migrate:prod` executa deploy e geração; `prisma:validate` valida e formata; `prisma:migrate:create` gera apenas o SQL. `prisma:reset` verifica ambiente e existência de seed antes de resetar, reaplica o histórico existente pelo próprio reset, gera client e executa seed demo. Não cria migrations novas durante reset. A proteção local pressupõe banco `seraphim_dev`, schema `public` e não substitui a conferência manual do destino. Não usar em produção. A seed ainda não existe; reset e seed demo ficam bloqueados até sua implementação.
