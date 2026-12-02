# Estrutura do módulo Task

Documenta o estado atual de `src/modules/task`, mais a parte de `src/shared` que ele usa. Serve como referência pra quem for criar um módulo novo depois, mas o conteúdo aqui é o real, não um template genérico.

## Regra de dependência

- `domain` não importa nada do Nest, de HTTP nem de banco. Só pode importar de `src/shared/domain`.
- `src/shared/domain` não depende de nenhum módulo.
- `application` importa só o `domain`.
- `infrastructure` importa `domain` e `application`, além de libs de framework (`@nestjs/*`).

## Fluxo de uma requisição (`POST /task`)

```
TaskController (infra)
  → CreateTaskUseCase (application)
    → Task.create() (domain) — valida
    → ITaskRepository.create() (porta do domain, implementada por InMemoryTaskRepository na infra)
  → controller devolve task.toJson()
```

Se qualquer exceção for lançada (de domínio ou não), o `AllExceptionsFilter` (infra, global) intercepta e converte pra uma resposta HTTP.

## DTO até onde vai

O DTO vai só até o use case. Ele não entra no domínio.

- `controller` (infrastructure) recebe o DTO e passa pra frente.
- `use-case` (application) recebe o DTO e usa ele pra montar ou atualizar a entidade.
- Para aqui. Daqui pra frente é só entidade, props simples ou primitivos.
- `entity` (domain) não importa DTO.
- `repository` (domain + infrastructure) não recebe DTO.

Se o DTO chegar na entidade ou no repositório, o domínio passa a depender da camada de aplicação. A regra é o contrário: `application` depende de `domain`.

## Estrutura de arquivos

```
src/
├── shared/
│   ├── domain/
│   │   ├── exception/
│   │   │   ├── domain.exception.ts
│   │   │   ├── invalid.exception.ts
│   │   │   └── missing-argument.exception.ts
│   │   └── value-object/
│   │       ├── id.vo.ts
│   │       └── date.vo.ts
│   └── infrastructure/
│       └── filter/
│           └── all-exceptions.filter.ts
└── modules/
    └── task/
        ├── task.module.ts
        ├── domain/
        │   ├── entity/
        │   │   └── task.entity.ts
        │   └── repository/
        │       └── task.repository.interface.ts
        ├── application/
        │   ├── dto/
        │   │   ├── create-task.dto.ts
        │   │   └── update-task.dto.ts
        │   └── use-case/
        │       ├── create-task.use-case.ts
        │       ├── get-all-tasks.use-case.ts
        │       ├── get-task-by-id.use-case.ts
        │       ├── update-task.use-case.ts
        │       └── delete-task.use-case.ts
        └── infrastructure/
            ├── controller/
            │   └── task.controller.ts
            └── repository/
                └── in-memory-task.repository.ts
```

> Não existe mais domain events neste projeto (`AggregateRoot`, `DomainEvent`, `IEventPublisher`, listener) — foram removidos por decisão de simplificação. `docs/MODULE_MAIL.md` e `docs/MODULE_NOTIFICATION.md` explicam como reconstruir esse mecanismo, caso queira retomar.

Não existe `mapper/` ainda — só é necessário quando entrar um banco de fato (ver seção "Prisma ou TypeORM depois").

## Convenções

### Imports ESM

Imports relativos terminam em `.js` (`'./task.entity.js'`), mesmo em arquivo `.ts`, por conta do `moduleResolution: nodenext`.

### Value Object

Um VO tem construtor privado, é imutável (`readonly`) e se valida na criação, lançando uma `DomainException` (nunca um `HttpException` — o domain não conhece HTTP).

- **`Id`** (`shared/domain/value-object/id.vo.ts`): UUID v7, compartilhado entre módulos. `Id.generate()` cria um novo, `Id.from(value)` valida um existente. O campo `value` é lido só por `toValue()`.
- **`DateVO`** (`shared/domain/value-object/date.vo.ts`): a classe não se chama `Date` porque colidiria com o `Date` nativo do JS dentro do próprio arquivo. `DateVO.now()` / `DateVO.from(value)`, com `isBefore`/`isAfter`/`equals`.

### Entidade

`Task` é uma classe de domínio simples, sem herança de nenhuma classe base:

- O construtor é privado e chama `validate()`.
- `Task.create(id, props)` monta a entidade.
- `update(props)` aplica as mudanças e valida de novo (depois de aplicar, nunca antes).
- `toJson()` devolve um objeto plano (`TaskJson`), com `id` como string via `this.id.toValue()`. É o que o controller devolve na resposta HTTP — nunca a entidade crua.

`Task` não dispara nenhum domain event hoje — já existiu um mecanismo assim (`AggregateRoot`, `DomainEvent`, `IEventPublisher`, listener), mas foi removido por decisão de simplificação, pra manter `domain` lidando só com regra de negócio e `application` só orquestrando persistência, sem a complexidade extra de publicar/escutar eventos. Ver `docs/MODULE_MAIL.md` ou `docs/MODULE_NOTIFICATION.md` pra como reconstruir isso, se for retomado.

### Exception

`DomainException` (`shared/domain/exception/domain.exception.ts`) é a classe base abstrata. `InvalidException` e `MissingArgumentException` estendem ela. Nenhuma das duas sabe o que é um `HttpException` — quem traduz pra HTTP é o `AllExceptionsFilter`, na infra.

### Repository

`ITaskRepository` (abstract class em `domain/repository`) é o token de injeção do Nest — não precisa de `Symbol` nem `@Inject`. Os métodos trabalham com a entidade inteira (`create(task)`, `update(task)`), nunca com `id` + dados soltos nem com DTO. `create` e `update` são separados mesmo sendo quase iguais no in-memory, porque assim a troca por Prisma/TypeORM é direta (essas libs também separam `create` de `update`).

`InMemoryTaskRepository` guarda em `Map<string, Task>`. A chave é `task.id.toValue()` (string), nunca o objeto `Id` direto — um `Map` compara chave por referência, então dois `Id` com o mesmo UUID seriam entradas diferentes. O retorno é a própria `Task`; nunca um spread (`{ ...task, id }`), porque isso vira um objeto plano sem `toJson()`/`update()`/`validate()`.

### DTO

Fica em `application/dto`, com `class-validator`. `UpdateTaskDto` estende `PartialType(CreateTaskDto)` pra não repetir o `title`.

### Use case

Uma classe `@Injectable()` com um método `execute`. Padrão pra update/delete: recebe o `id` (string), busca a entidade (`findById(Id.from(id))`), lança `NotFoundException` se não achar, aplica a mudança na entidade e só então chama o repository.

### Exception Filter (infra)

`AllExceptionsFilter` (`shared/infrastructure/filter/all-exceptions.filter.ts`), registrado global em `main.ts` via `app.useGlobalFilters(...)`:

- `DomainException` → `400`.
- `HttpException` (ex: `NotFoundException` dos use cases, ou erro do `ValidationPipe`) → mantém o status e o corpo original.
- Qualquer outro erro não tratado → `500`, mensagem genérica.
- Em dev (`NODE_ENV !== 'production'`), adiciona `error` (nome da exception) e `stack` no corpo da resposta. Em produção isso não aparece.

### Arrow functions

Sem retorno implícito; sempre corpo de bloco com `return`.

## Por que a entidade não recebe o id de novo no update

Pode parecer estranho não passar o `id` no `update` da entidade. A explicação é que o `id` já foi fornecido uma vez, no começo, para achar a entidade:

```ts
const task = await this.taskRepository.findById(Id.from(id));
task.update(dto);
return this.taskRepository.update(task);
```

Na primeira linha você fornece o `id` para achar a task. A partir daí a `task` já tem o `id` dentro dela, em `task.id`. Passar o `id` de novo em `task.update(id, dto)` ou em `repository.update(id, task)` seria repetir o mesmo `id` à toa e abrir brecha para passar um `id` diferente do `id` da task sem perceber.

## Prisma ou TypeORM depois

Quando trocar o in-memory por Prisma, só a implementação de `ITaskRepository` muda — a interface e os use cases não mudam. O repositório novo recebe e devolve `Task`, convertendo pra/de um formato de banco com um `TaskMapper` (`infrastructure/mapper/task.mapper.ts`, ainda não existe):

```ts
@Injectable()
export class PrismaTaskRepository implements ITaskRepository {
    constructor(private readonly prisma: PrismaService) {}

    async create(task: Task): Promise<Task> {
        const raw = await this.prisma.task.create({
            data: TaskMapper.toPersistence(task),
        });

        return TaskMapper.toDomain(raw);
    }

    // findAll, findById, update, delete seguem o mesmo princípio
}
```

## Pontos de atenção

- **Regra de negócio ainda simples.** Hoje o único invariante é "título não pode ser vazio". O valor real de DDD aparece com regras mais complexas — isso aqui ainda é majoritariamente didático.
- **Sem teste automatizado do domain.** `Task`, `Id` e `DateVO` não dependem de nada externo, então deveriam ser testáveis sem mock nenhum — isso ainda não foi feito.
- **`validate()` depois de aplicar a mudança.** No `update()`, `validate()` é chamado depois de atribuir os novos valores. Se validasse antes, estaria validando o estado antigo.
