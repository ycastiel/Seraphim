# Meta 2 — Database e integração

**Atualização:** 04/12/2026  
**Estado:** Meta 2A tecnicamente validada; documentação revisada na 3A.7, fechamento aguardando conferência e commit documental. 2B–2D pendentes.

## Objetivo
Configurar persistência relacional, validar integridade e integrar a base oficial quando disponível. Ver [ADR2](../ADR/ADR2.md).

## Meta 2A — Fundação do banco
- [x] 2A.1 — Escolher tecnologias: PostgreSQL, Prisma 7, TypeScript e ESM.
- [x] 2A.2 — Instalar e verificar dependências.
- [x] 2A.3 — Configurar Prisma, TypeScript, ambiente e exports; validação e build confirmados pelo desenvolvedor.
- [x] 2A.4 — Primeiro schema físico de Usuario e Sessao revisado e validado.
- [x] 2A.5 — Gerar, revisar e aplicar `init_entidades_estruturais`; geração, status e build relatados como bem-sucedidos.
- [x] 2A.6 — Seeds fictícias e ambientes isolados.
- [x] 2A.7 — Testes de conexão, build, integridade e reset.
- [ ] 2A.8 — Documentação e handoff atualizados nesta revisão; commit/push de código confirmado, commit documental ainda a confirmar.

## Evidências de 2A.2
`npm ls --depth=0` e `npm ls --depth=0 --workspace @seraphim/database` confirmaram os pacotes. `prisma -v`: CLI e client 7.10.1; `tsc --version`: 5.9.3; `pg_isready -h localhost -p 5432`: accepting connections. Não comprova login, existência do banco específico ou schema válido.

## 2A.3 — Critérios de aceite
- Configuração da CLI carregada pelo caminho explícito e schema validado.
- URL em `.env` não versionado; banco dedicado e credenciais testadas.
- Configuração TypeScript interpretada pelo compilador.
- Geração, typecheck completo e build da workspace serão validados após definir models (2A.4–2A.5), pois Client.ts depende do código gerado.

## 2A.4–2A.5 — Primeira migration
Schema físico inicial: Usuario e Sessao, UUID nativo, timestamps com fuso, FK obrigatória, unicidades e índices. Ver ADR2. As demais entidades estruturais serão acrescentadas posteriormente. SQL da migration gerado e enviado pelo desenvolvedor em 03/12/2026; revisão estática compatível com o schema. Aplicação, geração do client, status, typecheck e build relatados como bem-sucedidos em 03/12/2026.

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

Registrar logs como evidência; conexão e integridade funcional confirmadas em 04/12/2026.

## Etapas seguintes
- [ ] 2B — Consolidação do modelo operacional e migration `init_entidades_operacionais` (bloqueado).
- [ ] 2C — Importação, normalização, tratamento de ausências/duplicidades e rastreabilidade (bloqueado).
- [ ] 2D — Testes de integração e documentação das regras.

A numeração 2A.4–2A.8 absorve a antiga etapa estrutural 2B do handoff 0.1. Aguardam-se fonte oficial e regras de IA. Não utilizar dados reais.

## 2A.6–2A.7 — Seeds, integridade e isolamento

- [x] Instalar Argon2 e configurar senha demo local (12–128 caracteres; mínimo 12 após trim).
- [x] Consolidar configuração Prisma, seed e TSConfig da database.
- [x] Preparar `Seraphim_test` automaticamente com migrations existentes e dados demo.
- [x] Confirmar oito testes de integridade e rollback dos casos de escrita temporária.
- [x] Validar reset descartável do desenvolvimento, status e nova execução da suite.
- [ ] Conferir no repositório `.env.example` com DATABASE_URL, DATABASE_URL_TEST e SERAPHIM_DEMO_SENHA sem valores secretos; conferir artefatos ignorados e commit documental.

A seed cria duas contas fictícias, sem sessões, com Argon2id m=19456 KiB, t=2, p=1; preserva ID, senha, estado e timestamps existentes. A suite usa `node:test` + `tsx`. A configuração única `application/config/tsconfig.database.json` compila e verifica client, seeds e testes, e emite em `database/dist`; `--noEmit` é usado para typecheck. Arquivos auxiliares de ambiente/seed, configuração Prisma de testes e TSConfig separado de scripts foram eliminados pela refatoração. A tipagem de transação é exportada pela workspace. Ver ADR2.

### Evidências de 04/12/2026

| Comando | Resultado relatado pelo desenvolvedor |
|---|---|
| `npm run typecheck:database` / `npm run build:database` | Aprovados na validação anterior |
| `npm run prisma:reset` | Banco `Seraphim`, schema `public`; migration `20261203145644_init_entidades_estruturais` reaplicada, geração, build e seed concluídos |
| `npm run prisma:status` | Uma migration encontrada; schema atualizado |
| `npm run test:database` | `Seraphim_test`, schema `public`; sem migrations pendentes; geração e build concluídos |

Execução com log detalhado após reset: 8 aprovados, 0 falhas, 0 ignorados/cancelados/todo; 977,9175 ms. Casos:

1. Conexão e identidade do banco de testes.
2. Contas fictícias, estados e hashes Argon2id.
3. Idempotência de seed (IDs, hashes e estados).
4. Criação de usuário/sessão, UUID, defaults e relação 1:N.
5. Email duplicado (P2002).
6. Hash de refresh token duplicado (P2002).
7. Sessão órfã (P2003).
8. Exclusão em cascata.

Reset e suite geram o mesmo Client de forma independente. Os logs confirmam destinos distintos. Os resultados não demonstram autenticação, permissões ou regras operacionais. Evidências são os logs enviados pelo desenvolvedor, não execução independente neste ambiente. Commit de código e push confirmados em conversa; hash e árvore atual não inspecionados.

## Próxima ação

Finalizar 2A.8 em conjunto com a revisão documental da 3A.7. Fundação HTTP já validada (ver Meta3); regressão de 8 testes de database novamente aprovada pelo desenvolvedor na 3A.5–3A.6, sem nova duração informada. Aguardar o documento norteador e dados para 2B–2C, sem inventar regras.
