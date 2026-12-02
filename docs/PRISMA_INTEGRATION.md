# Plugando o Prisma no lugar do InMemoryTaskRepository

> Esse guia foi reescrito: a versão instalada é **Prisma 8** ("Prisma Developer Platform"), um produto diferente do Prisma ORM clássico — não tem `schema.prisma` + `@prisma/client`, e sim um **data contract** (`src/prisma/contract.prisma`) com uma API de query própria (`db.orm`). Se você já tinha lido a versão anterior deste doc, ela não se aplica a esse CLI.
>
> **Os exemplos abaixo usam SQLite**, não o Postgres que está de fato instalado no projeto (`@prisma/orm-postgres`, `pg`) — SQLite não precisa de servidor, é só um arquivo, o que deixa o exemplo mais simples de rodar pra estudar. O `contract.prisma`/`prisma.config.ts`/`db.ts` reais do projeto continuam em Postgres; pra seguir este guia à risca com SQLite de verdade, veja a seção final sobre como trocar o target.

Guia de como trocar `InMemoryTaskRepository` por um repositório real com Prisma, sem quebrar nada em `domain` ou `application`. Só a infra muda — é o ponto de toda a inversão de dependência feita em `ITaskRepository`.

## O que já está feito (no projeto real, em Postgres — adaptado aqui pra SQLite)

- `prisma.config.ts` (raiz) — aponta o contrato e o arquivo do banco. No SQLite não existe `orm init` automático (só escafolda `postgres`/`mongodb`); esse arquivo é escrito à mão:
    ```ts
    import 'dotenv/config';
    import { definePrismaConfig } from '@prisma/cli-engine';
    import { defineConfig as ormConfig } from '@prisma/orm-sqlite/config';

    export default definePrismaConfig({
        skills: { agents: ['claude'] },
        orm: ormConfig({
            contract: './src/prisma/contract.prisma',
            db: { path: process.env['DATABASE_PATH'] ?? './src/prisma/task.db' },
        }),
    });
    ```
- `src/prisma/contract.prisma` — o model `Task` é idêntico ao do Postgres, PSL não muda pra esse caso simples:
    ```prisma
    // use prisma-8

    model Task {
        id    String  @id
        title String
        done  Boolean @default(false)
    }
    ```
    `id` é `String @id` sem `@onCreate` — o UUID é gerado pelo `Id` (VO) no domain, não pelo banco. Deixar o banco gerar o id seria ele decidindo uma regra que é do domain. No SQLite, `Boolean` vira uma coluna `integer` guardando `0`/`1` — transparente pra quem lê pelo `db.orm`.
- `src/prisma/db.ts` — a diferença real está aqui: a façade é `@prisma/orm-sqlite`, e a conexão é `path` (um arquivo), não `url`:
    ```ts
    import 'dotenv/config';
    import sqlite from '@prisma/orm-sqlite/runtime';
    import { contractFromJson } from '@prisma/orm-sqlite/static';
    import type { Contract } from './contract.d.js';
    import contractJson from './contract.json' with { type: 'json' };

    export const contract = contractFromJson<Contract>(contractJson);

    export const db = sqlite({
        contract,
        path: process.env['DATABASE_PATH'] ?? './src/prisma/task.db',
    });
    ```
    `db` é um client singleton de módulo — não é um provider do Nest por si só, diferente do `PrismaService` clássico (que tinha uma classe pra estender). A [doc oficial do NestJS pra Prisma](https://docs.nestjs.com/data/prisma) (hoje ainda só cobre Prisma 7 — ela mesma avisa que a `latest` do `prisma` no npm aponta pra um pre-release do 8, "a different CLI") usa um provider de classe (`PrismaService`) + um `PrismaModule` que o exporta, injetado por construtor nos services. A gente reproduz essa mesma ideia abaixo, só que envolvendo o `db` (valor simples) num token de DI em vez de estender uma classe — porque não existe mais `PrismaClient` pra estender.

## O que falta: um `DbModule` com token de DI

Igual o `PrismaModule` oficial exporta `PrismaService`, aqui exportamos o `db` por trás de um token — isso é o que permite mockar em teste (`{ provide: DB, useValue: mockDb }`, igual a seção _Testing_ da doc oficial faz com `PrismaService`) e também é onde entra o `onModuleDestroy`/`db.close()` no shutdown, que a doc oficial do Prisma 8 pra Nest ainda não documentou (tem uma issue aberta sobre isso: [prisma/orm#30359](https://github.com/prisma/orm/issues/30359)).

```ts
// src/prisma/db.module.ts
import { Global, Module, OnModuleDestroy } from '@nestjs/common';
import { db } from './db.js';

export const DB = Symbol('DB');

@Global()
@Module({
    providers: [{ provide: DB, useValue: db }],
    exports: [DB],
})
export class DbModule implements OnModuleDestroy {
    async onModuleDestroy(): Promise<void> {
        await db.close();
    }
}
```

`@Global()` porque, igual o `PrismaModule`, a maioria dos módulos vai precisar — importa uma vez em `app.module.ts` (`imports: [DbModule, TaskModule]`) e qualquer outro módulo injeta `DB` sem reimportar.

Em `main.ts`, sem essa linha o `onModuleDestroy` acima nunca roda num `SIGTERM` (só rodaria num `app.close()` manual):

```ts
app.enableShutdownHooks();
```

## O que falta: ligar à `Task`

### 1. Dependências e `.env`

```bash
pnpm add @prisma/orm-sqlite
```

Nenhum servidor pra subir — é só um arquivo. No `.env` (opcional, já tem um default no `db.ts` acima):

```
DATABASE_PATH="./src/prisma/task.db"
```

### 2. Mandar o schema pro banco

Sem `migrate dev` ainda (isso é outro fluxo, com `prisma migration plan`/`db migrate`). Pra só sincronizar o arquivo local com o contrato:

```bash
npx prisma db init
```

Isso cria `src/prisma/task.db` com a tabela `Task` já no formato do contrato.

### 3. Mapper

A ponte entre a linha que o Prisma devolve e a entidade `Task`. Fica em `modules/task/infrastructure/mapper/task.mapper.ts`:

```ts
import { Task } from '../../domain/entity/task.entity.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';

interface TaskRow {
    id: string;
    title: string;
    done: boolean;
}

export class TaskMapper {
    static toPersistence(task: Task) {
        return {
            id: task.id.toValue(),
            title: task.title,
            done: task.done,
        };
    }

    static toDomain(row: TaskRow): Task {
        return Task.restore(Id.from(row.id), {
            title: row.title,
            done: row.done,
        });
    }
}
```

`Task.restore` ainda não existe — só tem `Task.create` (que força `done: false`). Pra reconstruir uma task que já existe no banco, sem reaplicar essa regra de criação, adicione um segundo factory na entidade:

```ts
static restore(id: Id, props: TaskProps): Task {
    return new Task(id, props);
}
```

Esse é o único ponto em que você toca em `task.entity.ts` — só um método novo, nenhum existente muda.

### 4. PrismaTaskRepository

```ts
import { Inject, Injectable } from '@nestjs/common';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';
import { Task } from '../../domain/entity/task.entity.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { DB } from '../../../../prisma/db.module.js';
import { db } from '../../../../prisma/db.js';
import { TaskMapper } from '../mapper/task.mapper.js';

@Injectable()
export class PrismaTaskRepository implements ITaskRepository {
    constructor(@Inject(DB) private readonly db: typeof db) {}

    async findAll(): Promise<Task[]> {
        const rows = await this.db.orm.Task.all();

        return rows.map((row) => TaskMapper.toDomain(row));
    }

    async findById(id: Id): Promise<Task | null> {
        const row = await this.db.orm.Task.where({ id: id.toValue() }).first();

        return row ? TaskMapper.toDomain(row) : null;
    }

    async create(task: Task): Promise<Task> {
        const row = await this.db.orm.Task.create(TaskMapper.toPersistence(task));

        return TaskMapper.toDomain(row);
    }

    async update(task: Task): Promise<Task> {
        const row = await this.db.orm.Task.where({ id: task.id.toValue() }).update(
            TaskMapper.toPersistence(task)
        );

        return TaskMapper.toDomain(row);
    }

    async delete(id: Id): Promise<void> {
        await this.db.orm.Task.where({ id: id.toValue() }).delete();
    }
}
```

`import { db } from '../../../../prisma/db.js'` aqui serve só pra `typeof db` anotar o tipo do construtor — o valor de verdade vem do `@Inject(DB)`, não desse import. `db.orm.Task`, sem prefixo, é porque SQLite não tem schema; no Postgres (o que está instalado de verdade neste projeto) seria `db.orm.public.Task`, porque todo model fora de um bloco `namespace { }` cai no schema `public`.

Em teste, mocka exatamente como a doc oficial mocka `PrismaService`:

```ts
const dbMock = { orm: { Task: { all: vi.fn(), where: vi.fn(), create: vi.fn() } } };

const moduleRef = await Test.createTestingModule({
    providers: [PrismaTaskRepository, { provide: DB, useValue: dbMock }],
}).compile();
```

### 5. Trocar o binding

Única mudança em `task.module.ts`:

```ts
{
    provide: ITaskRepository,
    useClass: PrismaTaskRepository, // antes: InMemoryTaskRepository
},
```

### 6. Checar

```bash
npx tsc --noEmit -p .
```

Teste os mesmos endpoints de antes (`POST /task`, `GET /task`, `PATCH /task/:id`, `DELETE /task/:id`) — comportamento idêntico ao `InMemoryTaskRepository`, só que persistindo de verdade.

## Se quiser trocar o projeto real pra SQLite

Hoje o projeto está em Postgres de verdade (`@prisma/orm-postgres`, `pg`, `prisma.config.ts` e `src/prisma/db.ts` reais apontando pra lá). Pra aplicar este guia literalmente, não só como exemplo:

```bash
pnpm remove @prisma/orm-postgres pg
pnpm add @prisma/orm-sqlite
npx prisma orm init --target @prisma/orm-sqlite --confirm com.node-app
```

O `orm init` detecta o scaffold existente e reescreve `prisma.config.ts` e `src/prisma/db.ts` pro novo target (ele avisa e pede esse `--confirm` porque substitui o `prisma.config.ts` atual). O `contract.prisma` não precisa mudar — o model `Task` é o mesmo nos dois targets.

## Se o contrato mudar depois

Editou `contract.prisma` (novo campo, novo model)? Roda de novo:

```bash
npx prisma contract emit
```

Isso regenera `contract.json`/`contract.d.ts` — nunca edite esses dois à mão.

## Ponto de atenção: eventos e transação

Os use cases fazem `repository.save()` sem evento nenhum associado hoje (o mecanismo de domain events foi removido — ver `docs/TASK_MODULE_STRUCTURE.md`). Se ele for reconstruído no futuro (`docs/MODULE_MAIL.md`/`docs/MODULE_NOTIFICATION.md`), salvar e publicar em dois passos separados só se torna um risco real quando o repository (banco) e o publisher (broker) forem dois sistemas externos independentes — aí entra o padrão **Transactional Outbox**, não antes.
