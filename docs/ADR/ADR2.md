# ADR 002 — Banco de dados, ORM e modelagem relacional

**Data:** 01/12/2026  
**Status:** PostgreSQL e Prisma aceitos; fundação estrutural validada em 04/12/2026, incluindo seed, reset e 8 testes; modelagem operacional pendente.

## Contexto
A apresentação do desafio prevê 50–100 registros fictícios com falhas propositais. Esse volume não exige infraestrutura de banco de dados de alta capacidade. Dados reais e uso em produção estão fora do exercício.

## Alternativas
### SQLite
Instalação simples, excelente portabilidade, persistência em arquivo local e distribuição facilitada. Capacidade plenamente suficiente para o volume previsto.
### PostgreSQL
Arquitetura cliente-servidor, gerenciamento centralizado e suporte a operações e acessos concorrentes. Maior complexidade inicial de implantação e administração.

## Decisão
Escolher PostgreSQL pela possibilidade de escalabilidade e evolução futura, não por uma necessidade de desempenho do protótipo. SQLite permanece uma alternativa tecnicamente adequada e potencialmente vantajosa para demonstração. Não há benchmark que permita afirmar desempenho idêntico ou superior de qualquer opção. A familiaridade com PostgreSQL facilita a implementação, mas não é uma exigência do desafio.

## ORM e alternativas
Prisma ORM 7.10.1, com CLI, client e adaptador na mesma versão. Alternativas: SQL direto com pg (controle explícito, maior trabalho de mapeamento) ou outros ORMs como Drizzle e TypeORM. Prisma foi escolhido por familiaridade, schema declarativo, consultas tipadas, migrations versionadas e integração com TypeScript. Exige geração do client, atenção à versão e revisão do SQL gerado; não elimina a necessidade de compreender SQL ou testar integridade.

## Organização da persistência
- `database/prisma/schema.prisma`: definição do modelo.
- `database/prisma/prisma.config.ts`: configuração explícita da CLI, schema, migrations e URL.
- `database/prisma/generated/`: client gerado (não versionado).
- `database/prisma/client/Client.ts`: instância central do Prisma Client com adaptador pg.
- `database/config/Index.ts`: leitura da URL de runtime e proteção de destinos locais de desenvolvimento/teste.
- `database/prisma/seeds/`: seeds exclusivamente fictícias.

## Primeiro modelo físico estrutural

![DER estrutural — Usuario e Sessao](../Imagens/DER-Estrutural.svg)

O schema inicial define `Usuario` e `Sessao`; a migration inicial foi aplicada segundo confirmação do desenvolvedor em 03/12/2026. Uma conta pode ter zero ou muitas sessões; cada sessão pertence a uma conta. `Usuario` é a conta de acesso, não o colaborador cuja produtividade será analisada.

- UUID nativo do PostgreSQL (`@db.Uuid`); `uuid()` é gerado pelo Prisma, não um default SQL do servidor.
- Email e hash de refresh token únicos; o serviço deverá normalizar emails antes de persistir e buscar. A unicidade padrão não garante equivalência entre maiúsculas e minúsculas.
- Datas em `timestamptz(3)`; `@updatedAt` é mantido pelo Prisma, não um trigger SQL.
- Chave estrangeira obrigatória com exclusão em cascata das sessões quando a conta é excluída. Desativação preferencial para contas; eventual política de retenção/auditoria deve ser reavaliada antes de exclusões físicas. Desativação exige revogação e verificação pelo serviço.
- Índices em `usuarioId` e `expiraEm`. Hashes protegem senhas e tokens; a autenticação, rotação e revogação ainda não foram implementadas. Um hash por sessão não mantém histórico de tokens anteriores.
- Perfis, Importacao, Inconsistencia, Relatorio, Notificacao e Auditoria ficam para migrations incrementais quando seus contratos forem definidos. Não são eliminados do roadmap.

## Modelo operacional
Aguardando dados e documento norteador. Producao, Atividade, Grupo, Colaborador, Processo, Pendencia, Meta e Alerta são candidatas, não tabelas aprovadas. Não definir cardinalidades, deduplicação ou chaves sem conhecer a granularidade.

## Migrations
1. `init_entidades_estruturais`: somente models estruturais revisados e aprovados.
2. `init_entidades_operacionais`: após análise dos dados e regras oficiais.
3. Incrementais posteriores, conforme necessidade.

Validar schema, gerar migration com `--create-only`, revisar SQL, aplicar, gerar client, conferir status e testar conexão e integridade. Não criar migration vazia. Usar banco dedicado ao desenvolvimento, sem dados reais. As migrations aplicadas serão versionadas; código gerado e credenciais serão ignorados.

## Consequências
Positivas: expansão futura, utilização concorrente, persistência centralizada e acesso tipado. Negativas: necessidade de servidor, credenciais, gestão de conexões e maior complexidade de distribuição. A decisão não autoriza uso em produção.

## Evidências e referências
Instalação alinhada e `pg_isready` confirmados pelos logs de 01/12/2026. Schema, aplicação da migration, geração, status, typecheck e build confirmados pelo desenvolvedor em 03/12/2026; testes funcionais confirmados em 04/12/2026 (8/8).
- https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/introduction
- https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators

## Isolamento dos ambientes e simplificação (04/12/2026)

- `DATABASE_URL`: desenvolvimento local (`Seraphim`); `DATABASE_URL_TEST`: testes locais (`Seraphim_test`). A URL de teste nunca faz fallback para a de desenvolvimento. A proteção de operações demo/teste exige PostgreSQL local, nome de banco previsto, schema public e ambiente não production; não substitui a conferência de destino.
- Um único schema, histórico de migrations, Client e `prisma.config.ts`. Os scripts npm `prisma:migrate:test` e `prisma:status:test` selecionam a URL de testes pelo evento de lifecycle; o teste seleciona a URL antes de importar o Client público e verifica `current_database()` e `current_schema()` antes de semear.
- `migrate deploy` aplica as migrations existentes no banco de testes; não cria migrations novas nem detecta automaticamente drift. A migration aplicada é `20261203145644_init_entidades_estruturais`. Reset de desenvolvimento reaplica o histórico e semeia dados fictícios; não executar com dados a preservar.
- `seedDemo.ts` reúne dados fictícios, hashing, validação administrativa e execução; `config/Index.ts` reúne as proteções de URL. Contas `ativo@seraphim.example` e `inativo@seraphim.example`, sem sessões artificiais, senhas Argon2id (19 MiB, duas iterações, paralelismo 1, salt aleatório). `argon2` permanece dependência de desenvolvimento até uso em runtime. A senha demo permanece fora do Git; reexecuções preservam contas existentes.
- O tipo `Transacao` é inferido a partir do Client centralizado e exportado pela workspace. O TSConfig unificado evita duplicação entre código, seeds e testes; também emite scripts administrativos e testes em dist. A aplicação não deve executá-los no startup.
- `test:database` prepara migrations, gera Client, compila e roda `node:test` via tsx. O reset e os testes regeneram o mesmo Client independentemente, não dois clients diferentes. Escritas temporárias de testes são revertidas. Não testa login ou autorização.

A execução local relatada em 04/12/2026 confirmou reset de `Seraphim`, status atualizado, migrations de `Seraphim_test` sem pendências, seed e oito testes aprovados (977,9175 ms no último log). Commit de código e push confirmados pelo desenvolvedor; hash não inspecionado. Ver [Meta2](../Metas/Meta2.md).

- https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

## Integração com a fundação HTTP (04/12/2026)
Client único reaproveitado por application e backend, adaptador pg com `connectionTimeoutMillis: 3000`. A prontidão HTTP executa SELECT 1, com orçamento de resposta de 4 s, sem impor prazo global de execução às futuras consultas. Sondagem não comprova a existência de tabelas nem aplicação de migrations; não cancela a operação pendente. O startup não aplica migrations ou seeds. Encerramento HTTP precede desconexão do Prisma. Regressão de oito testes novamente aprovada conforme confirmação do desenvolvedor na 3A.5–3A.6; ver [ADR3](ADR3.md). Modelo operacional permanece bloqueado. Nenhuma alteração de schema nesta revisão.
