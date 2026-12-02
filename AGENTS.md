# AGENTS.md

Regras do projeto pra qualquer agente de IA trabalhando neste repositório.

## Arquitetura

NestJS + DDD, organizado por módulo em `src/modules/<nome>/`:

```
domain/            # regra de negócio pura
├── entity/
└── repository/     # abstract class, nunca implementação
application/        # orquestração (use cases), sem regra de negócio
├── dto/
└── use-case/
infrastructure/      # Nest, HTTP, banco, qualquer framework
├── controller/
└── repository/      # implementação concreta do port do domain
```

`src/shared/` segue a mesma divisão (`domain/` e `infrastructure/`) pra código comum a todos os módulos.

**Regra de dependência (nunca violar):**

```
domain        → só shared/domain
application   → domain
infrastructure → domain + application + libs de framework
```

Nunca o inverso. `domain` não importa `@nestjs/*`, Express, banco, nem nada de outro módulo.

Documentação detalhada do módulo Task (referência de como tudo isso se aplica na prática) em `docs/TASK_MODULE_STRUCTURE.md`. Guias de outros módulos (ainda não implementados) em `docs/MODULE_*.md`.

## Convenções

- **Arquivos**: kebab-case (`create-task.use-case.ts`).
- **Imports ESM**: relativos terminam em `.js`, mesmo em arquivo `.ts` (`moduleResolution: nodenext`).
- **Entidade**: construtor privado, chama `validate()` no construtor e de novo no final de qualquer método que mude estado (depois de aplicar a mudança, nunca antes). Criação via factory estático (`Entity.create(id, props)`).
- **Repository**: `abstract class` em `domain/repository` — é o próprio token de injeção do Nest, sem `Symbol`/`@Inject`. Métodos recebem e devolvem a entidade inteira, nunca DTO, nunca `id` + dados soltos.
- **DTO**: fica em `application/dto`, com `class-validator`. Nunca entra no domain nem no repository.
- **Exception de domínio**: estende `DomainException` (`shared/domain/exception/domain.exception.ts`), nunca `Error` puro nem `HttpException` — o domain não conhece HTTP. A tradução pra status HTTP é feita pelo `AllExceptionsFilter` global (`shared/infrastructure/filter`).
- **Controller**: devolve `entity.toJson()`, nunca a entidade crua (vazaria value objects como `Id`).
- **Arrow functions**: sempre corpo de bloco com `return`, nunca retorno implícito.

## O que evitar

- Regra de negócio no controller ou no use case — fica na entidade.
- Controller ou use case chamando `infrastructure` de outro módulo diretamente.
- `domain` importando de `infrastructure`, de `application`, ou de outro módulo.
- Perguntar "como o produto X faz" como referência — usar opções concretas e nomeadas.

## Testes e verificação

Depois de qualquer mudança: `npx tsc --noEmit -p .` precisa passar limpo. Formatar com `npx prettier --write <arquivos tocados>` antes de considerar terminado.
