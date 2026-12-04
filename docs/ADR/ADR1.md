# ADR 001 — Stack tecnológica

**Data:** 01/12/2026  
**Status:** Aceito para a fundação; stack HTTP validada em 04/12/2026; complementos permanecem planejados.

## Contexto
O protótipo deve processar poucos registros, tratar falhas de qualidade, consultar, comparar, sinalizar diferenças e gerar relatórios. Priorizamos tecnologias compreensíveis, estáveis e adequadas ao prazo.

## Decisão e alternativas
| Tecnologia | Papel | Alternativas e justificativa | Estado |
|---|---|---|---|
| TypeScript 5.9.3 / Node.js 24.18.0 | Linguagem e runtime | JavaScript sem tipos, Python ou Java; uma linguagem tipada compartilhada reduz duplicação e ambientes | Instalado |
| npm 11.16.0 / workspaces | Dependências e organização | pnpm, Yarn, repositórios separados; familiaridade e lockfile único | Verificado |
| Express | API HTTP e middleware | Fastify, NestJS; API simples sem framework mais prescritivo | Express 5 instalado e validado; versão exata não inspecionada |
| PostgreSQL / Prisma 7.10.1 | Persistência relacional e acesso tipado | SQLite, SQL direto, outros ORMs; detalhes no ADR2 | Instalado; conexão, migration, reset e oito testes confirmados |
| React + Vite | Interface e build | Vue, Svelte, HTML renderizado pelo servidor; familiaridade e interação de filtros/gráficos | Planejado |
| Zod 4 | Validação de entradas/contratos | Validação manual, Joi; regras declarativas e integração com TS | Instalado no backend; testes aprovados |
| Recharts | Gráficos | Chart.js, ECharts; composição integrada ao React | Proposto |
| Motion / CSS | Animações acessíveis | CSS sozinho, outras bibliotecas; começar com CSS e adicionar Motion se útil | Proposto |
| node-cron | Agendamento interno, se necessário | Cron do sistema, fila dedicada; menor complexidade inicial | Proposto |
| node:test + tsx (database) / Node JS compilado (HTTP) | Testes unitários e integração | Vitest, Supertest, Jest; não adicionar sem benefício concreto | 8 testes de database + 14 de backend aprovados |
| Git / GitHub | Versionamento | Outros serviços Git; fluxo conhecido | Commit e push relatados |

## Integração entre as tecnologias
React consulta Express via HTTP. O backend valida entradas, aplica regras e utiliza a workspace database. Prisma Client usa o adaptador PostgreSQL e o driver pg. Relatórios e alertas reutilizam os mesmos serviços de domínio; notificações são complementares. O formato de integração e exportação dependerá dos dados e requisitos oficiais.

## Python e arquitetura poliglota
Python seria adequado para ETL e estatística, mas não há demanda conhecida que justifique um segundo runtime, dependências e testes. TypeScript atende ao escopo atual. Reavaliar caso surja necessidade técnica concreta.

## Consequências e controle
Usar versões fixadas no manifest e lockfile para as dependências já instaladas. Não instalar tecnologias opcionais antecipadamente. Testar compatibilidade real no ambiente. A escolha não implica superioridade universal ou desempenho medido. Segurança, acessibilidade e explicabilidade têm prioridade sobre efeitos visuais.

## Evidência de ambiente
Node 24.18.0, npm 11.16.0, Git 2.52.0, psql 17.7, TypeScript 5.9.3, tsx 4.23.15, Prisma CLI/client/adapter 7.10.1. O servidor responde na porta 5432; a versão do cliente psql não comprova a versão do servidor.

## Revisão 04/12/2026
Argon2id validado nas seeds demonstrativas (dependência de desenvolvimento por enquanto). Express 5 e suas tipagens em application/backend, Zod 4 no backend; versões resolvidas de Express, tipagens, Zod e Argon2 devem ser conferidas nos manifests/lockfile locais, não inferidas. O build usa tsc, sem bundler adicional, e execução compilada pelo Node sem tsx. Manter Vitest e Supertest como alternativas futuras, não requisitos. Ver [ADR3](ADR3.md).
