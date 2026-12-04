# ADR 000 — Arquitetura, organização e versionamento

**Data:** 01/12/2026  
**Status:** Aceito (arquitetura e organização); práticas de integração propostas.

## Contexto
O Seraphim é um protótipo de acompanhamento de produtividade do desarquivamento. O desafio prevê duas semanas, 50–100 registros fictícios e entrega de código, manutenção e demonstração. A arquitetura deve favorecer compreensão, manutenção e testes, sem infraestrutura desproporcional.

## Alternativas
- Monólito sem modularização: implantação simples, mas responsabilidades podem ficar acopladas.
- Microsserviços: autonomia de implantação, mas custo de comunicação, observabilidade e infraestrutura injustificado no cenário atual.
- Monólito modular em monorepo: separação lógica, versionamento coordenado e execução integrada.

## Decisão
Adotar monólito modular em monorepo com npm workspaces. Não confundir workspace com serviço independente. As fronteiras são internas e o frontend comunica-se com a API por HTTP.

| Workspace | Responsabilidade |
|---|---|
| `application` | Inicialização e build integrado |
| `backend` | API, validação, regras de negócio e automações |
| `database` | Schema, migrations, seeds e acesso à persistência |
| `frontend` | Interface, recursos e consultas via API |
| `shared` | Contratos e tipos independentes do servidor |

Dependências: application → backend e database; backend → database e shared (shared quando houver contratos concretos); frontend → shared quando necessário. O build do frontend será coordenado por application. Não importar Prisma no navegador. Um lockfile na raiz; cada workspace declara as dependências que utiliza. Diretórios seguem a organização existente, com módulos por domínio quando necessário.

## Configuração TypeScript
A configuração central reside em `application/config/tsconfig.json`; a raiz apenas a estende. A configuração de compilação da database reside em `application/config/tsconfig.database.json`, com saída em `database/dist`. Scripts das workspaces apontam explicitamente para a configuração correspondente; o build integrado será coordenado pela application. A configuração HTTP `application/config/tsconfig.application.json` já foi introduzida; inclui application/start, backend, shared e testes, com saída em application/dist. A configuração do frontend será introduzida quando necessária. Não manter tsconfig redundante na database. Build e typecheck da database confirmados em 04/12/2026. A configuração específica da database inclui client, seeds e testes; `--noEmit` distingue typecheck de build. O build também emite seeds e testes em `database/dist`; não são pontos de entrada da aplicação. O alias TypeScript interno para `@seraphim/database` aponta ao Client fonte durante a compilação dessa workspace; o export de runtime continua apontando ao dist.

## Modularização proporcional à complexidade (04/12/2026)
Priorizar responsabilidades relacionadas em arquivos existentes e separar quando houver benefício concreto de manutenção, reutilização ou legibilidade. Evitar configurações duplicadas, wrappers e módulos pequenos sem necessidade. Manter proteções e fronteiras reais, inclusive bancos isolados. Uma configuração da CLI Prisma, uma seed demo e uma configuração TypeScript específica da database substituíram os auxiliares anteriores. Esta é uma diretriz de evolução, não uma restrição rígida de tamanho ou número de arquivos.

## Versionamento
Git e GitHub; primeiro commit e push confirmados pelo desenvolvedor. Versionar código, migrations, lockfile e documentação. Não versionar segredos, dados reais, dependências ou artefatos gerados. Proposta: commits semânticos por etapa, branches de trabalho e PRs para mudanças relevantes. Confirmar os nomes das branches no repositório atual (o ZIP inicial apontava para `producao`). Não presumir branch `main`.

## Consequências
Menor custo de instalação e depuração; alterações compartilhadas rastreáveis. Exige disciplina de dependências e fronteiras para evitar acoplamento. Escala inicialmente por simplificação e não por distribuição. Reavaliar separação física apenas diante de necessidade comprovada.

## Evidências e limites
`npm pkg get name --workspaces` confirmou cinco workspaces; primeiro commit/push relatados. Inicialização, build integrado, typecheck e execução JavaScript confirmados pelo desenvolvedor em 04/12/2026. Ver [ADR3](ADR3.md) e [Meta3](../Metas/Meta3.md). O documento norteador e as regras de IA ainda devem ser conciliados com o plano.

## Revisão da fundação HTTP (04/12/2026)
A application coordena a compilação com `start/build.mjs`: gera o Prisma Client, compila a database pelo script npm e então limpa somente application/dist e compila o servidor. O artefato HTTP depende do monorepo e da database compilada; não é bundle autônomo. A configuração HTTP também emite testes, não executados no startup. Manter a separação entre composição (App.ts), ciclo de vida (Main.ts), rotas (IndexRoutes.ts), erros (backend/config/Erros.ts) e helper de validação (backend/validators/helpers/Validar.ts). Não criar novas camadas para antecipar uso hipotético. Ver ADR3. A revisão não comprova instalação limpa, deploy ou segurança de produção.
