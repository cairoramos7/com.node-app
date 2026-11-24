# Gerador de módulos

Este documento descreve a proposta de um gerador local de módulos, inspirado no
`artisan make:*` do Laravel. O objetivo não é esconder a arquitetura: é criar uma
base consistente para que cada exercício comece no mesmo formato de **Ports &
Adapters (Hexagonal)**.

> Status: implementado. O gerador cria a estrutura e *stubs* deliberados; casos
> de uso, regras de domínio e adaptadores concretos continuam sendo decisões do
> módulo.

## Objetivo

O gerador deverá criar módulos em `src/modules/<nome>` com a menor quantidade de
pastas e arquivos necessária para o tipo de funcionalidade desejada. Ele não deve
gerar regras de negócio, decidir integrações externas nem alterar o `app.ts`.

## Comando

```bash
pnpm make:module <nome-do-modulo> -- --preset=<preset>
```

Exemplos:

```bash
pnpm make:module currency -- --preset=basic
pnpm make:module currency -- --preset=http
pnpm make:module weather -- --preset=http --no-db
pnpm make:module currency -- --preset=full
pnpm make:module weather -- --preset=full --dry-run
```

`--dry-run` lista os arquivos que seriam criados, sem escrever no disco.

## Presets

| Preset | Quando usar | Conteúdo criado |
| --- | --- | --- |
| `basic` | Regra de negócio ou caso de uso sem adaptadores | `domain`, `application` e `infrastructure` vazia |
| `http` | CRUD ou funcionalidade exposta por HTTP | Entrada HTTP, porta de repositório, adaptador de banco e modelo de persistência |
| `full` | Módulo HTTP com banco e ao menos uma integração externa | `http` + porta/adaptador de serviço externo e documentação do módulo |

Por padrão, `http` inclui banco de dados. Use `--no-db` quando o endpoint não
precisar persistir dados, por exemplo uma consulta de clima ou conversão de moeda:

```bash
pnpm make:module weather -- --preset=http --no-db
```

## Estruturas geradas

### `basic`

```text
src/modules/<module>/
├── application/
│   ├── ports/
│   │   └── inbound/
│   └── use-cases/
├── domain/
└── infrastructure/
```

### `http` (padrão, com banco)

```text
src/modules/<module>/
├── application/
│   ├── ports/
│   │   ├── inbound/
│   │   └── outbound/
│   │       └── <module>-repository.ts
│   └── use-cases/
│       ├── create-<module>.use-case.ts
│       ├── get-<module>-by-id.use-case.ts
│       ├── get-all-<modules>.use-case.ts
│       ├── update-<module>.use-case.ts
│       └── delete-<module>.use-case.ts
├── domain/
│   └── <module>.ts
└── infrastructure/
│   ├── http/
│   │   ├── <module>.routes.ts
│   │   ├── <module>.controller.ts
│   │   └── <module>.schemas.ts
│   └── repository/
│       ├── <module>.model.ts
│       └── mongoose-<module>-repository.adapter.ts
```

### `http --no-db`

```text
src/modules/<module>/
├── application/
│   ├── ports/inbound/
│   └── use-cases/
├── domain/
└── infrastructure/
│   └── http/
│       ├── <module>.routes.ts
│       ├── <module>.controller.ts
│       └── <module>.schemas.ts
```

`http` não faz o caso de uso depender de Mongoose. A interface
`<Module>Repository` fica em `application/ports/outbound`; o adaptador Mongoose a
implementa em `infrastructure/repository`.

### `full`

```text
src/modules/<module>/
├── application/
│   ├── ports/
│   │   ├── inbound/
│   │   └── outbound/
│   │       ├── <module>-repository.ts
│   │       └── <external-service>-provider.ts
│   └── use-cases/                  # same five CRUD use cases as `http`
├── domain/
│   └── <module>.ts
└── infrastructure/
│   ├── http/
│   │   ├── <module>.routes.ts
│   │   ├── <module>.controller.ts
│   │   └── <module>.schemas.ts
│   ├── repository/
│   │   ├── <module>.model.ts
│   │   └── mongoose-<module>-repository.adapter.ts
│   └── integrations/
│       └── <external-service>.adapter.ts
```

Exemplo: `currency` em `full` pode persistir consultas de cotação e usar um
adaptador externo para a Frankfurter. Já `task` normalmente precisa apenas de
`http`.

## Regras arquiteturais codificadas pelo gerador

1. `domain` não importa Express, Mongoose, `fetch`, JWT ou bibliotecas de e-mail.
2. `application` define as portas que precisa e os casos de uso que o módulo
   oferece.
3. `infrastructure/http` contém o adaptador de entrada: traduz HTTP/Express para uma porta
   de entrada da aplicação.
4. `infrastructure/repository` e `infrastructure/integrations` contêm adaptadores de saída, como
   repositórios, clientes de API, e-mail ou token.
5. O adaptador nunca vaza o formato de um fornecedor externo para `application`
   ou `domain`.
6. `src/app.ts` continua como *composition root*: registra dependências e monta
   rotas de cada módulo.

## Exemplo: módulo `currency`

Para integrar uma cotação externa, o módulo pode criar a porta abaixo em
`application/ports/outbound/exchange-rate-provider.ts`:

```ts
export interface ExchangeRateProvider {
    getRate(input: {
        base: string;
        quote: string;
        date?: Date;
    }): Promise<{
        rate: number;
        observedAt: Date;
    }>;
}
```

Depois, um adaptador como
`infrastructure/integrations/frankfurter-exchange-rate.adapter.ts` implementa essa porta.
O caso de uso só conhece `ExchangeRateProvider`, não URL, `fetch` ou o JSON da
API escolhida.

## O que o gerador não deve fazer

- Não criar ou editar automaticamente rotas em `src/app.ts`.
- Não registrar automaticamente dependências no container.
- Não escolher nome de caso de uso, porta de saída ou entidade de domínio.
- Não gerar uma integração concreta com fornecedor externo sem solicitação.
- Não sobrescrever um módulo existente; deve falhar com mensagem clara.

Essas decisões ficam manuais para manter visível a composição da aplicação e
evitar que o gerador transforme convenções arquiteturais em “mágica”.

## Implementação

O script está em `scripts/make-module.ts` e é exposto no `package.json`:

```json
{
  "scripts": {
    "make:module": "ts-node scripts/make-module.ts"
  }
}
```

O adaptador HTTP criado pelo preset `http` já monta as cinco rotas CRUD, mas
responde `501 Not Implemented` enquanto não for conectado a um caso de uso no
*composition root*. Isso mantém a estrutura pronta sem inventar regra de negócio.

Todo módulo recebe a mesma entidade-base com `create`, `restore` e `update`.
Esses métodos são pontos de extensão e não contêm regras fictícias: depois de
criar o módulo, defina os campos e as invariantes que pertencem àquele domínio.
Por exemplo, `Task` pode validar título e autor; uma entidade `Currency` terá
outras regras. O gerador nunca deve escolher essas regras pelo nome do módulo.

O prefixo `make:` é reservado para outros geradores futuros, seguindo a leitura
do Artisan: `make:use-case`, `make:port` e `make:adapter`.
