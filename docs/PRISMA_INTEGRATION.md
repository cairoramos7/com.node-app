# Plugando o Prisma no lugar do InMemoryTaskRepository

Guia de como trocar `InMemoryTaskRepository` por um repositório real com Prisma, sem quebrar nada em `domain` ou `application`. Esse é o ponto de todo o trabalho de inversão de dependência feito em `ITaskRepository`: só a infra muda.

Nenhum passo aqui toca em `Task`, nos use cases ou em `ITaskRepository`. Se em algum momento você sentir que precisa mudar algo lá, pare e questione — é sinal de que a interface do repository está vazando detalhe de implementação.

## 1. Instalar

```bash
pnpm add @prisma/client
pnpm add -D prisma
npx prisma init
```

O `prisma init` cria `prisma/schema.prisma` e um `.env` com `DATABASE_URL`. Se o `.env` já existir no projeto, ele só acrescenta a variável.

## 2. Schema

Em `prisma/schema.prisma`, o model precisa refletir o que já existe em `TaskProps`/`TaskJson` (`domain/entity/task.entity.ts`):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql" // ou "sqlite" pra rodar local sem subir banco
  url      = env("DATABASE_URL")
}

model Task {
  id    String  @id
  title String
  done  Boolean @default(false)
}
```

`id` é `String`, não `@default(uuid())` — o `Id` (VO) já gera o UUID v7 no domain, antes de chegar no banco. Deixar o Prisma gerar o id seria o banco decidindo uma regra que é do domain.

Depois: `npx prisma migrate dev --name init`.

## 3. PrismaService

Um serviço fino que só gerencia a conexão. Fica em `shared/infrastructure/prisma/prisma.service.ts`, porque não é específico do módulo Task:

```ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    async onModuleInit(): Promise<void> {
        await this.$connect();
    }

    async onModuleDestroy(): Promise<void> {
        await this.$disconnect();
    }
}
```

Registra no `SharedModule` (`shared/shared.module.ts`), do mesmo jeito que o `IEventPublisher` — é infra compartilhada, não é do módulo Task:

```ts
providers: [
    PrismaService,
    { provide: IEventPublisher, useClass: NestEventPublisher },
],
exports: [PrismaService, IEventPublisher],
```

## 4. Mapper

A ponte entre o formato do banco (`raw`, gerado pelo Prisma) e a entidade `Task`. Fica em `modules/task/infrastructure/mapper/task.mapper.ts` — é detalhe de infra, não entra em `domain`:

```ts
import { Task as PrismaTask } from '@prisma/client';
import { Task } from '../../domain/entity/task.entity.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';

export class TaskMapper {
    static toPersistence(task: Task) {
        return {
            id: task.id.toValue(),
            title: task.title,
            done: task.done,
        };
    }

    static toDomain(raw: PrismaTask): Task {
        return Task.restore(Id.from(raw.id), {
            title: raw.title,
            done: raw.done,
        });
    }
}
```

`Task.restore` ainda não existe — só tem `Task.create` (que força `done: false` e dispara `TaskCreatedEvent`). Pra reconstruir uma task que já existe no banco, sem disparar evento de criação de novo, você vai precisar de um segundo factory method na entidade, algo como:

```ts
static restore(id: Id, props: TaskProps): Task {
    return new Task(id, props);
}
```

Esse é o único ponto em que você vai tocar em `task.entity.ts` — e é só adicionar um método, não mudar os que já existem.

## 5. PrismaTaskRepository

Implementa `ITaskRepository`, igual o `InMemoryTaskRepository` faz hoje, mas delegando pro Prisma e convertendo com o mapper:

```ts
import { Injectable } from '@nestjs/common';
import { ITaskRepository } from '../../domain/repository/task.repository.interface.js';
import { Task } from '../../domain/entity/task.entity.js';
import { Id } from '../../../../shared/domain/value-object/id.vo.js';
import { PrismaService } from '../../../../shared/infrastructure/prisma/prisma.service.js';
import { TaskMapper } from '../mapper/task.mapper.js';

@Injectable()
export class PrismaTaskRepository implements ITaskRepository {
    constructor(private readonly prisma: PrismaService) {}

    async findAll(): Promise<Task[]> {
        const rows = await this.prisma.task.findMany();

        return rows.map((row) => TaskMapper.toDomain(row));
    }

    async findById(id: Id): Promise<Task | null> {
        const row = await this.prisma.task.findUnique({ where: { id: id.toValue() } });

        return row ? TaskMapper.toDomain(row) : null;
    }

    async create(task: Task): Promise<Task> {
        const row = await this.prisma.task.create({ data: TaskMapper.toPersistence(task) });

        return TaskMapper.toDomain(row);
    }

    async update(task: Task): Promise<Task> {
        const row = await this.prisma.task.update({
            where: { id: task.id.toValue() },
            data: TaskMapper.toPersistence(task),
        });

        return TaskMapper.toDomain(row);
    }

    async delete(id: Id): Promise<void> {
        await this.prisma.task.delete({ where: { id: id.toValue() } });
    }
}
```

## 6. Trocar o binding

A única mudança em `task.module.ts` é essa — nada mais no módulo muda:

```ts
{
    provide: ITaskRepository,
    useClass: PrismaTaskRepository, // antes: InMemoryTaskRepository
},
```

## 7. Checar

```bash
npx tsc --noEmit -p .
npx prisma studio   # opcional, pra ver os dados direto
```

Teste os mesmos endpoints de antes (`POST /task`, `GET /task`, `PATCH /task/:id`, `DELETE /task/:id`) — o comportamento observável tem que ser idêntico ao do `InMemoryTaskRepository`, só que persistindo de verdade.

## Ponto de atenção: eventos e transação

Os use cases fazem `repository.save()` e só depois `eventPublisher.publish()`, fora de uma transação única (ver `docs/TASK_MODULE_STRUCTURE.md`, seção "Pontos de atenção"). Com `InMemoryTaskRepository` isso nunca foi um problema real porque tudo rodava em memória, no mesmo processo. Com Prisma (banco real) e, especialmente, se um dia trocar `NestEventPublisher` por algo como RabbitMQ (processo externo), essa janela entre salvar e publicar passa a ser um risco de fato — é aí que entra o padrão **Transactional Outbox**, não antes.
